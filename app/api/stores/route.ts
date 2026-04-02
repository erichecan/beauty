import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const stores = await prisma.store.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      slug: true,
      address: true,
      city: true,
      state: true,
      zip: true,
      phone: true,
      email: true,
      description: true,
      imageUrl: true,
      workingHours: true,
      timezone: true,
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(stores);
}
