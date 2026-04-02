import { NextRequest, NextResponse } from "next/server";
import { createDepositCheckoutSession } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  appointmentId: z.string(),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const appointment = await prisma.appointment.findUnique({
    where: { id: parsed.data.appointmentId },
    include: {
      customer: { select: { email: true } },
      store: { select: { name: true } },
      services: { include: { service: { select: { name: true } } } },
    },
  });

  if (!appointment) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const session = await createDepositCheckoutSession({
    appointmentId: appointment.id,
    customerEmail: appointment.customer.email,
    storeName: appointment.store.name,
    services: appointment.services.map((s) => s.service.name),
    successUrl: `${baseUrl}/booking/success?appointmentId=${appointment.id}`,
    cancelUrl: `${baseUrl}/booking/cancel?appointmentId=${appointment.id}`,
  });

  return NextResponse.json({ url: session.url });
}
