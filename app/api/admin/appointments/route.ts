import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const storeId = searchParams.get("storeId");
  const date = searchParams.get("date");

  const where: any = {};
  if (storeId) where.storeId = storeId;
  if (date) {
    where.startTime = {
      gte: new Date(`${date}T00:00:00`),
      lte: new Date(`${date}T23:59:59`),
    };
  }

  const appointments = await prisma.appointment.findMany({
    where,
    include: {
      customer: { select: { id: true, name: true, phone: true } },
      staff: { select: { id: true, name: true } },
      services: {
        include: {
          service: { select: { name: true } },
        },
      },
    },
    orderBy: { startTime: "asc" },
  });

  // Transform to the shape StaffCalendar expects
  const result = appointments.map((appt) => ({
    id: appt.id,
    customerId: appt.customer.id,
    customerName: appt.customer.name,
    customerPhone: appt.customer.phone,
    staffId: appt.staffId,
    staffName: appt.staff?.name ?? null,
    startTime: appt.startTime.toISOString(),
    endTime: appt.endTime.toISOString(),
    status: appt.status,
    totalPrice: appt.totalPrice.toString(),
    services: appt.services.map((s) => s.service.name),
  }));

  return NextResponse.json(result);
}
