import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";
import { addMinutes } from "date-fns";
import { fromZonedTime } from "date-fns-tz";
import { sendAppointmentConfirmation } from "@/lib/notifications";
import { awardPoints, POINT_RULES } from "@/lib/points";

const addonSchema = z.object({
  addonId: z.string(),
  priceSnapshot: z.number(),
  durationSnapshot: z.number(),
});

const serviceSchema = z.object({
  serviceId: z.string(),
  priceSnapshot: z.number(),
  durationSnapshot: z.number(),
  addons: z.array(addonSchema).default([]),
});

const createSchema = z.object({
  storeId: z.string(),
  staffId: z.string().optional(),
  date: z.string(), // "2024-03-15"
  time: z.string(), // "10:00"
  services: z.array(serviceSchema).min(1),
  notes: z.string().optional(),
  referenceImages: z.array(z.string()).default([]),
  // If not logged in, customer info for auto-register
  customerName: z.string().optional(),
  customerEmail: z.string().email().optional(),
  customerPhone: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  const body = await req.json();

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  }

  const data = parsed.data;

  // Resolve customerId
  let customerId: string;
  if (session?.user) {
    customerId = (session.user as any).id;
  } else {
    if (!data.customerEmail || !data.customerName) {
      return NextResponse.json(
        { error: "Customer info required" },
        { status: 400 }
      );
    }
    // Upsert guest customer
    const customer = await prisma.customer.upsert({
      where: { email: data.customerEmail },
      create: {
        email: data.customerEmail,
        name: data.customerName,
        phone: data.customerPhone,
      },
      update: {
        name: data.customerName,
        phone: data.customerPhone ?? undefined,
      },
    });
    customerId = customer.id;
  }

  // Resolve store timezone
  const store = await prisma.store.findUnique({
    where: { id: data.storeId },
    select: { timezone: true, name: true, address: true, city: true, state: true, phone: true },
  });
  if (!store) {
    return NextResponse.json({ error: "Store not found" }, { status: 404 });
  }

  // Compute start/end times
  const totalMinutes = data.services.reduce(
    (sum, s) =>
      sum +
      s.durationSnapshot +
      s.addons.reduce((a, ad) => a + ad.durationSnapshot, 0),
    0
  );

  const startTime = fromZonedTime(`${data.date}T${data.time}:00`, store.timezone);
  const endTime = addMinutes(startTime, totalMinutes);

  // Check for conflicts
  const conflict = await prisma.appointment.findFirst({
    where: {
      storeId: data.storeId,
      staffId: data.staffId ?? undefined,
      status: { notIn: ["CANCELLED", "NO_SHOW"] },
      AND: [{ startTime: { lt: endTime } }, { endTime: { gt: startTime } }],
    },
  });

  if (conflict) {
    return NextResponse.json(
      { error: "Time slot is no longer available" },
      { status: 409 }
    );
  }

  const totalPrice = data.services.reduce(
    (sum, s) =>
      sum + s.priceSnapshot + s.addons.reduce((a, ad) => a + ad.priceSnapshot, 0),
    0
  );

  // Create appointment
  const appointment = await prisma.appointment.create({
    data: {
      storeId: data.storeId,
      customerId,
      staffId: data.staffId ?? null,
      startTime,
      endTime,
      totalPrice,
      notes: data.notes,
      referenceImages: data.referenceImages,
      services: {
        create: data.services.map((s) => ({
          serviceId: s.serviceId,
          priceSnapshot: s.priceSnapshot,
          durationSnapshot: s.durationSnapshot,
          addons: {
            create: s.addons.map((ad) => ({
              addonId: ad.addonId,
              priceSnapshot: ad.priceSnapshot,
              durationSnapshot: ad.durationSnapshot,
            })),
          },
        })),
      },
    },
    include: {
      customer: true,
      staff: true,
      services: { include: { addons: { include: { addon: true } }, service: true } },
    },
  });

  // Award first-visit points (async, don't block response)
  const visitCount = await prisma.appointment.count({
    where: { customerId, status: "COMPLETED" },
  });

  if (visitCount === 0) {
    awardPoints({
      customerId,
      delta: POINT_RULES.FIRST_VISIT,
      reason: "FIRST_VISIT",
      referenceId: appointment.id,
    }).catch(console.error);
  }

  // Send confirmation notification
  const serviceNames = appointment.services.map((s) => s.service.name);
  sendAppointmentConfirmation({
    customerName: appointment.customer.name,
    customerEmail: appointment.customer.email,
    customerPhone: appointment.customer.phone,
    storeName: store.name,
    storeAddress: `${store.address}, ${store.city}, ${store.state}`,
    storePhone: store.phone,
    staffName: appointment.staff?.name,
    startTime: appointment.startTime,
    timezone: store.timezone,
    services: serviceNames,
    appointmentId: appointment.id,
  }).catch(console.error);

  return NextResponse.json(appointment, { status: 201 });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = session.user as any;
  const { searchParams } = new URL(req.url);

  const where: any = {};

  // Role-based filtering
  if (user.role === "customer") {
    where.customerId = user.id;
  } else if (user.role === "technician") {
    where.staffId = user.id;
  } else if (user.role === "manager") {
    where.storeId = user.storeId;
  }
  // OWNER sees all (no storeId filter unless provided)

  if (searchParams.get("storeId") && user.role !== "customer") {
    where.storeId = searchParams.get("storeId");
  }

  const date = searchParams.get("date");
  if (date) {
    const start = new Date(`${date}T00:00:00Z`);
    const end = new Date(`${date}T23:59:59Z`);
    where.startTime = { gte: start, lte: end };
  }

  const status = searchParams.get("status");
  if (status) where.status = status;

  const appointments = await prisma.appointment.findMany({
    where,
    include: {
      customer: { select: { id: true, name: true, email: true, phone: true } },
      staff: { select: { id: true, name: true, avatarUrl: true } },
      store: { select: { id: true, name: true, timezone: true } },
      services: {
        include: {
          service: { select: { name: true, category: true } },
          addons: { include: { addon: { select: { name: true } } } },
        },
      },
    },
    orderBy: { startTime: "asc" },
  });

  return NextResponse.json(appointments);
}
