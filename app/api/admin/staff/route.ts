import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const storeId = searchParams.get("storeId");

  const where: any = { isActive: true };
  if (storeId) where.storeId = storeId;

  const staff = await prisma.staff.findMany({
    where,
    select: {
      id: true,
      name: true,
      avatarUrl: true,
      role: true,
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(staff);
}
