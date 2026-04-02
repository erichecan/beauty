import { NextRequest, NextResponse } from "next/server";
import { getAvailableSlots } from "@/lib/availability";
import { z } from "zod";

const schema = z.object({
  storeId: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  totalMinutes: z.coerce.number().min(15).max(480),
  preferredStaffId: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const parsed = schema.safeParse({
    storeId: searchParams.get("storeId"),
    date: searchParams.get("date"),
    totalMinutes: searchParams.get("totalMinutes"),
    preferredStaffId: searchParams.get("preferredStaffId") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid parameters", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const slots = await getAvailableSlots(parsed.data);
  return NextResponse.json(slots);
}
