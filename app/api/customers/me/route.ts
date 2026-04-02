import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";

export async function GET() {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== "customer") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const customer = await prisma.customer.findUnique({
    where: { id: (session.user as any).id },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      nailShape: true,
      nailLength: true,
      colorPrefs: true,
      nailNotes: true,
      allergyNotes: true,
      memberLevel: true,
      totalSpent: true,
      pointBalance: true,
      walletBalance: true,
      referralCode: true,
      createdAt: true,
    },
  });

  if (!customer) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(customer);
}

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().optional(),
  nailShape: z.enum(["SQUARE", "ROUND", "ALMOND", "COFFIN", "STILETTO"]).optional(),
  nailLength: z.enum(["SHORT", "MEDIUM", "LONG"]).optional(),
  colorPrefs: z.array(z.string()).optional(),
  nailNotes: z.string().optional(),
  allergyNotes: z.string().optional(),
});

export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== "customer") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  }

  const updated = await prisma.customer.update({
    where: { id: (session.user as any).id },
    data: parsed.data,
  });

  return NextResponse.json(updated);
}
