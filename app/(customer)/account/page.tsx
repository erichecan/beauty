import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { formatCurrency, getMemberLevelLabel } from "@/lib/utils";
import { format } from "date-fns";
import { Calendar, Star, Award, User } from "lucide-react";
import Link from "next/link";

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  CONFIRMED: "bg-emerald-100 text-emerald-700",
  CHECKED_IN: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-neutral-100 text-neutral-500",
  CANCELLED: "bg-red-100 text-red-600",
  NO_SHOW: "bg-red-50 text-red-400",
};

const LEVEL_STYLES: Record<string, string> = {
  REGULAR: "bg-neutral-100 text-neutral-600",
  SILVER: "bg-neutral-200 text-neutral-700",
  GOLD: "bg-amber-100 text-amber-700",
  DIAMOND: "bg-purple-100 text-purple-700",
};

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const user = session.user as any;
  const customer = await prisma.customer.findUnique({
    where: { id: user.id },
  });

  if (!customer) {
    redirect("/login");
  }

  const appointments = await prisma.appointment.findMany({
    where: { customerId: customer.id },
    orderBy: { startTime: "desc" },
    take: 20,
    include: {
      store: { select: { name: true } },
      staff: { select: { name: true } },
      services: { include: { service: { select: { name: true } } } },
    },
  });

  const upcoming = appointments.filter(
    (a) => new Date(a.startTime) >= new Date() && !["CANCELLED", "NO_SHOW"].includes(a.status)
  );
  const past = appointments.filter(
    (a) => new Date(a.startTime) < new Date() || ["CANCELLED", "NO_SHOW", "COMPLETED"].includes(a.status)
  );

  return (
    <div className="max-w-3xl mx-auto px-6 pt-24 pb-20">
      {/* Profile header */}
      <div className="bg-white rounded-3xl border border-neutral-100 p-6 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-rose-50 flex items-center justify-center">
            <User className="w-6 h-6 text-rose-400" />
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-neutral-900">{customer.name}</h1>
            <p className="text-sm text-neutral-400">{customer.email}</p>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${LEVEL_STYLES[customer.memberLevel]}`}>
            {getMemberLevelLabel(customer.memberLevel)}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-6 pt-5 border-t border-neutral-50">
          <div className="text-center">
            <p className="text-xs text-neutral-400 mb-1">Points</p>
            <p className="text-lg font-bold text-neutral-900 flex items-center justify-center gap-1">
              <Star className="w-4 h-4 text-amber-400" />
              {customer.pointBalance}
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-neutral-400 mb-1">Total Spent</p>
            <p className="text-lg font-bold text-neutral-900">{formatCurrency(customer.totalSpent)}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-neutral-400 mb-1">Visits</p>
            <p className="text-lg font-bold text-neutral-900">{appointments.filter((a) => a.status === "COMPLETED").length}</p>
          </div>
        </div>
      </div>

      {/* Upcoming appointments */}
      {upcoming.length > 0 && (
        <div className="mb-6">
          <h2 className="text-sm font-semibold text-neutral-900 mb-3 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-rose-400" />
            Upcoming Appointments
          </h2>
          <div className="space-y-3">
            {upcoming.map((appt) => (
              <div key={appt.id} className="bg-white rounded-2xl border border-neutral-100 p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium text-neutral-900 text-sm">
                      {format(new Date(appt.startTime), "EEE, MMM d 'at' h:mm a")}
                    </p>
                    <p className="text-xs text-neutral-400 mt-1">
                      {appt.store.name} {appt.staff && `· ${appt.staff.name}`}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                      {appt.services.map((s) => s.service.name).join(", ")}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${STATUS_STYLES[appt.status]}`}>
                      {appt.status}
                    </span>
                    <p className="text-sm font-semibold text-neutral-900 mt-1">{formatCurrency(appt.totalPrice)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Past appointments */}
      <div>
        <h2 className="text-sm font-semibold text-neutral-900 mb-3 flex items-center gap-2">
          <Award className="w-4 h-4 text-neutral-400" />
          Past Appointments
        </h2>
        {past.length === 0 ? (
          <div className="bg-white rounded-2xl border border-neutral-100 p-8 text-center">
            <p className="text-neutral-400 text-sm">No past appointments yet</p>
            <Link href="/" className="text-sm text-rose-500 font-medium mt-2 inline-block hover:underline">
              Book your first appointment →
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {past.map((appt) => (
              <div key={appt.id} className="bg-white rounded-xl border border-neutral-100 px-4 py-3 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-neutral-700 truncate">
                    {appt.services.map((s) => s.service.name).join(", ")}
                  </p>
                  <p className="text-xs text-neutral-400">
                    {format(new Date(appt.startTime), "MMM d, yyyy")} · {appt.store.name}
                  </p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium flex-shrink-0 ${STATUS_STYLES[appt.status]}`}>
                  {appt.status}
                </span>
                <p className="text-sm font-medium text-neutral-900 flex-shrink-0">{formatCurrency(appt.totalPrice)}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
