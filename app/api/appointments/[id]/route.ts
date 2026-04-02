import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";

const updateSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "CHECKED_IN", "COMPLETED", "CANCELLED", "NO_SHOW"]).optional(),
  staffId: z.string().nullable().optional(),
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional(),
  staffNotes: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  }

  const user = session.user as any;
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    select: { customerId: true, storeId: true },
  });

  if (!appointment) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Customers can only cancel their own appointments
  if (user.role === "customer") {
    if (appointment.customerId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (parsed.data.status && parsed.data.status !== "CANCELLED") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const updated = await prisma.appointment.update({
    where: { id },
    data: {
      status: parsed.data.status,
      staffId: parsed.data.staffId,
      startTime: parsed.data.startTime ? new Date(parsed.data.startTime) : undefined,
      endTime: parsed.data.endTime ? new Date(parsed.data.endTime) : undefined,
      staffNotes: parsed.data.staffNotes,
    },
    include: {
      customer: true,
      staff: true,
      services: { include: { service: true, addons: { include: { addon: true } } } },
    },
  });

  // Award points on completion
  if (parsed.data.status === "COMPLETED") {
    const totalSpent = Number(updated.totalPrice);
    await prisma.$transaction([
      prisma.pointTransaction.create({
        data: {
          customerId: updated.customerId,
          delta: Math.floor(totalSpent),
          reason: "PURCHASE",
          referenceId: id,
        },
      }),
      prisma.customer.update({
        where: { id: updated.customerId },
        data: {
          pointBalance: { increment: Math.floor(totalSpent) },
          totalSpent: { increment: totalSpent },
        },
      }),
    ]);

    // Award check-in points
    await prisma.$transaction([
      prisma.pointTransaction.create({
        data: {
          customerId: updated.customerId,
          delta: 20,
          reason: "CHECKIN",
          referenceId: id,
        },
      }),
      prisma.customer.update({
        where: { id: updated.customerId },
        data: { pointBalance: { increment: 20 } },
      }),
    ]);

    // Re-evaluate member level
    const customer = await prisma.customer.findUnique({
      where: { id: updated.customerId },
      select: { totalSpent: true },
    });
    if (customer) {
      const spent = Number(customer.totalSpent);
      const level =
        spent >= 1000 ? "DIAMOND" : spent >= 500 ? "GOLD" : spent >= 200 ? "SILVER" : "REGULAR";
      await prisma.customer.update({
        where: { id: updated.customerId },
        data: { memberLevel: level as any },
      });
    }
  }

  return NextResponse.json(updated);
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: {
      customer: true,
      staff: true,
      store: true,
      workstation: true,
      services: {
        include: {
          service: true,
          addons: { include: { addon: true } },
        },
      },
    },
  });

  if (!appointment) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(appointment);
}
