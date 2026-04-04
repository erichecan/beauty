import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { tags } = await req.json();

  if (!Array.isArray(tags)) {
    return NextResponse.json({ error: "tags must be an array" }, { status: 400 });
  }

  const customer = await prisma.customer.update({
    where: { id },
    data: { tags },
    select: { id: true, tags: true },
  });

  return NextResponse.json(customer);
}
