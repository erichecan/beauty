import { prisma } from "@/lib/prisma";
import { computeMemberLevel } from "@/lib/utils";

export const POINT_RULES = {
  PURCHASE_PER_DOLLAR: 1,
  CHECKIN: 20,
  FIRST_VISIT: 100,
  BIRTHDAY_MULTIPLIER: 2,
  REFERRAL: 200,
  REVIEW: 30,
  SHARE: 10,
  REDEEM_500_FOR_10: { points: 500, value: 10 },
};

export async function awardPoints(params: {
  customerId: string;
  delta: number;
  reason: string;
  referenceId?: string;
  note?: string;
}) {
  const { customerId, delta, reason, referenceId, note } = params;

  await prisma.$transaction([
    prisma.pointTransaction.create({
      data: { customerId, delta, reason, referenceId, note },
    }),
    prisma.customer.update({
      where: { id: customerId },
      data: { pointBalance: { increment: delta } },
    }),
  ]);
}

export async function redeemPoints(params: {
  customerId: string;
  points: number;
  referenceId?: string;
}): Promise<{ success: boolean; dollarValue: number }> {
  const { customerId, points, referenceId } = params;
  const { REDEEM_500_FOR_10 } = POINT_RULES;

  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    select: { pointBalance: true },
  });

  if (!customer || customer.pointBalance < points) {
    return { success: false, dollarValue: 0 };
  }

  const sets = Math.floor(points / REDEEM_500_FOR_10.points);
  const actualPoints = sets * REDEEM_500_FOR_10.points;
  const dollarValue = sets * REDEEM_500_FOR_10.value;

  await prisma.$transaction([
    prisma.pointTransaction.create({
      data: {
        customerId,
        delta: -actualPoints,
        reason: "REDEEM",
        referenceId,
        note: `Redeemed ${actualPoints} pts for $${dollarValue} credit`,
      },
    }),
    prisma.customer.update({
      where: { id: customerId },
      data: { pointBalance: { decrement: actualPoints } },
    }),
  ]);

  return { success: true, dollarValue };
}

export async function updateMemberLevel(customerId: string) {
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    select: { totalSpent: true },
  });
  if (!customer) return;

  const newLevel = computeMemberLevel(Number(customer.totalSpent));
  await prisma.customer.update({
    where: { id: customerId },
    data: { memberLevel: newLevel as any },
  });
}
