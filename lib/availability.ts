import { prisma } from "@/lib/prisma";
import { addMinutes, format, parseISO, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { toZonedTime, fromZonedTime } from "date-fns-tz";

export interface AvailableSlot {
  time: string; // "09:00"
  staffOptions: {
    staffId: string;
    staffName: string;
    avatarUrl: string | null;
  }[];
}

/**
 * Calculate available booking slots for a given store + date + total service duration.
 */
export async function getAvailableSlots(params: {
  storeId: string;
  date: string; // "2024-03-15"
  totalMinutes: number;
  preferredStaffId?: string;
}): Promise<AvailableSlot[]> {
  const { storeId, date, totalMinutes, preferredStaffId } = params;

  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { workingHours: true, timezone: true },
  });
  if (!store) return [];

  const hours = store.workingHours as Record<
    string,
    { open: string; close: string; isOpen: boolean }
  >;
  const dayName = format(parseISO(date), "EEE").toLowerCase(); // "mon", "tue"...
  const dayHours = hours[dayName];
  if (!dayHours?.isOpen) return [];

  const tz = store.timezone;
  const [openH, openM] = dayHours.open.split(":").map(Number);
  const [closeH, closeM] = dayHours.close.split(":").map(Number);

  // Build all 30-min slots within working hours
  const slots: string[] = [];
  let current = openH * 60 + openM;
  const closeTotal = closeH * 60 + closeM - totalMinutes;
  while (current <= closeTotal) {
    slots.push(`${String(Math.floor(current / 60)).padStart(2, "0")}:${String(current % 60).padStart(2, "0")}`);
    current += 30;
  }

  // Get all active staff for this store
  const allStaff = await prisma.staff.findMany({
    where: { storeId, isActive: true },
    include: { schedules: true },
  });

  const dayOfWeek = parseISO(date).getDay();

  // Staff available this day
  const availableStaff = allStaff.filter((s) => {
    if (preferredStaffId && s.id !== preferredStaffId) return false;
    const schedule = s.schedules.find((sc) => sc.dayOfWeek === dayOfWeek);
    return schedule && !schedule.isOff;
  });

  if (availableStaff.length === 0) return [];

  // Get existing appointments for the day
  const dayStart = fromZonedTime(`${date}T00:00:00`, tz);
  const dayEnd = fromZonedTime(`${date}T23:59:59`, tz);

  const existingAppointments = await prisma.appointment.findMany({
    where: {
      storeId,
      status: { notIn: ["CANCELLED", "NO_SHOW"] },
      startTime: { gte: dayStart, lte: dayEnd },
    },
    select: { staffId: true, workstationId: true, startTime: true, endTime: true },
  });

  const result: AvailableSlot[] = [];

  for (const slot of slots) {
    const [sh, sm] = slot.split(":").map(Number);
    const slotStart = fromZonedTime(`${date}T${slot}:00`, tz);
    const slotEnd = addMinutes(slotStart, totalMinutes);

    const freeStaff = availableStaff.filter((staff) => {
      const schedule = staff.schedules.find((sc) => sc.dayOfWeek === dayOfWeek)!;
      const [staffStartH, staffStartM] = schedule.startTime.split(":").map(Number);
      const [staffEndH, staffEndM] = schedule.endTime.split(":").map(Number);
      const staffStartMins = staffStartH * 60 + staffStartM;
      const staffEndMins = staffEndH * 60 + staffEndM;
      const slotStartMins = sh * 60 + sm;
      const slotEndMins = slotStartMins + totalMinutes;

      // Check within working hours
      if (slotStartMins < staffStartMins || slotEndMins > staffEndMins) return false;

      // Check no conflicting appointment for this staff
      const conflict = existingAppointments.some(
        (appt) =>
          appt.staffId === staff.id &&
          slotStart < appt.endTime &&
          slotEnd > appt.startTime
      );
      return !conflict;
    });

    if (freeStaff.length > 0) {
      result.push({
        time: slot,
        staffOptions: freeStaff.map((s) => ({
          staffId: s.id,
          staffName: s.name,
          avatarUrl: s.avatarUrl,
        })),
      });
    }
  }

  return result;
}
