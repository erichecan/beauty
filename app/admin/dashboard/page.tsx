import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { StatsCard } from "@/components/admin/StatsCard";
import { Calendar, DollarSign, Users, TrendingUp, Clock, CheckCircle } from "lucide-react";
import { startOfDay, endOfDay, startOfMonth, endOfMonth } from "date-fns";
import Link from "next/link";

async function getDashboardData() {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  const [
    todayAppointments,
    monthAppointments,
    totalCustomers,
    stores,
    upcomingToday,
  ] = await Promise.all([
    prisma.appointment.count({
      where: { startTime: { gte: todayStart, lte: todayEnd }, status: { notIn: ["CANCELLED"] } },
    }),
    prisma.appointment.findMany({
      where: { startTime: { gte: monthStart, lte: monthEnd }, status: "COMPLETED" },
      select: { totalPrice: true },
    }),
    prisma.customer.count(),
    prisma.store.findMany({ where: { isActive: true }, select: { id: true, name: true } }),
    prisma.appointment.findMany({
      where: {
        startTime: { gte: now, lte: todayEnd },
        status: { in: ["PENDING", "CONFIRMED"] },
      },
      orderBy: { startTime: "asc" },
      take: 8,
      include: {
        customer: { select: { name: true } },
        staff: { select: { name: true } },
        store: { select: { name: true } },
        services: { include: { service: { select: { name: true } } } },
      },
    }),
  ]);

  const monthRevenue = monthAppointments.reduce((sum, a) => sum + Number(a.totalPrice), 0);

  return { todayAppointments, monthRevenue, totalCustomers, stores, upcomingToday };
}

export default async function DashboardPage() {
  const { todayAppointments, monthRevenue, totalCustomers, stores, upcomingToday } = await getDashboardData();

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-neutral-900">Dashboard</h1>
        <p className="text-neutral-500 mt-1">
          {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatsCard
          title="Today's Appointments"
          value={todayAppointments}
          icon={Calendar}
          color="rose"
          sub="all locations"
        />
        <StatsCard
          title="Monthly Revenue"
          value={formatCurrency(monthRevenue)}
          icon={DollarSign}
          color="emerald"
          sub="completed visits"
        />
        <StatsCard
          title="Total Customers"
          value={totalCustomers.toLocaleString()}
          icon={Users}
          color="blue"
          sub="registered members"
        />
        <StatsCard
          title="Locations"
          value={stores.length}
          icon={TrendingUp}
          color="amber"
          sub="active stores"
        />
      </div>

      {/* Upcoming appointments */}
      <div className="bg-white rounded-2xl border border-neutral-200">
        <div className="p-5 border-b border-neutral-100 flex items-center justify-between">
          <h2 className="font-semibold text-neutral-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-neutral-400" />
            Upcoming Today
          </h2>
          <Link href="/admin/appointments" className="text-sm text-rose-500 hover:underline">
            View all →
          </Link>
        </div>

        {upcomingToday.length === 0 ? (
          <div className="p-8 text-center text-neutral-400">
            <CheckCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>No more appointments today</p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {upcomingToday.map((appt) => {
              const serviceNames = appt.services.map((s) => s.service.name).join(", ");
              return (
                <div key={appt.id} className="px-5 py-4 flex items-center gap-4">
                  <div className="w-14 text-center">
                    <p className="text-sm font-semibold text-neutral-900">
                      {new Date(appt.startTime).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                    </p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-neutral-900 text-sm truncate">{appt.customer.name}</p>
                    <p className="text-xs text-neutral-500 truncate">{serviceNames}</p>
                  </div>
                  <div className="text-right hidden sm:block">
                    <p className="text-xs text-neutral-500">{appt.staff?.name ?? "Any Technician"}</p>
                    <p className="text-xs text-neutral-400">{appt.store.name}</p>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${
                    appt.status === "CONFIRMED" ? "bg-emerald-100 text-emerald-700" :
                    appt.status === "CHECKED_IN" ? "bg-blue-100 text-blue-700" :
                    "bg-amber-100 text-amber-700"
                  }`}>
                    {appt.status === "CHECKED_IN" ? "Checked In" : appt.status === "CONFIRMED" ? "Confirmed" : "Pending"}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Stores quick links */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stores.map((store) => (
          <Link
            key={store.id}
            href={`/admin/appointments?storeId=${store.id}`}
            className="bg-white rounded-2xl border border-neutral-200 p-4 hover:border-rose-200 hover:shadow-sm transition-all"
          >
            <p className="font-medium text-neutral-900 text-sm">{store.name}</p>
            <p className="text-xs text-rose-500 mt-1">View appointments →</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
