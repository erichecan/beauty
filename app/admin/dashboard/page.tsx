import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { StatsCard } from "@/components/admin/StatsCard";
import { RevenueChart } from "@/components/admin/RevenueChart";
import { Calendar, DollarSign, Users, TrendingUp, Clock, CheckCircle } from "lucide-react";
import { startOfDay, endOfDay, startOfMonth, endOfMonth, subMonths, subDays, format } from "date-fns";
import Link from "next/link";

async function getDashboardData() {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const lastMonthStart = startOfMonth(subMonths(now, 1));
  const lastMonthEnd = endOfMonth(subMonths(now, 1));

  const [
    todayAppointments,
    monthAppointments,
    lastMonthAppointments,
    totalCustomers,
    newCustomersThisMonth,
    newCustomersLastMonth,
    stores,
    upcomingToday,
    last30DaysAppointments,
  ] = await Promise.all([
    prisma.appointment.count({
      where: { startTime: { gte: todayStart, lte: todayEnd }, status: { notIn: ["CANCELLED"] } },
    }),
    prisma.appointment.findMany({
      where: { startTime: { gte: monthStart, lte: monthEnd }, status: "COMPLETED" },
      select: { totalPrice: true },
    }),
    prisma.appointment.findMany({
      where: { startTime: { gte: lastMonthStart, lte: lastMonthEnd }, status: "COMPLETED" },
      select: { totalPrice: true },
    }),
    prisma.customer.count(),
    prisma.customer.count({ where: { createdAt: { gte: monthStart } } }),
    prisma.customer.count({ where: { createdAt: { gte: lastMonthStart, lte: lastMonthEnd } } }),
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
    // Revenue per day for last 30 days
    prisma.appointment.findMany({
      where: {
        startTime: { gte: subDays(now, 30), lte: todayEnd },
        status: "COMPLETED",
      },
      select: { startTime: true, totalPrice: true },
    }),
  ]);

  const monthRevenue = monthAppointments.reduce((sum, a) => sum + Number(a.totalPrice), 0);
  const lastMonthRevenue = lastMonthAppointments.reduce((sum, a) => sum + Number(a.totalPrice), 0);

  const avgTicket = monthAppointments.length > 0 ? monthRevenue / monthAppointments.length : 0;
  const lastAvgTicket = lastMonthAppointments.length > 0 ? lastMonthRevenue / lastMonthAppointments.length : 0;

  // Aggregate daily revenue for chart
  const dailyMap: Record<string, number> = {};
  for (let i = 29; i >= 0; i--) {
    const d = format(subDays(now, i), "MM/dd");
    dailyMap[d] = 0;
  }
  for (const appt of last30DaysAppointments) {
    const key = format(new Date(appt.startTime), "MM/dd");
    if (key in dailyMap) {
      dailyMap[key] += Number(appt.totalPrice);
    }
  }
  const chartData = Object.entries(dailyMap).map(([date, revenue]) => ({ date, revenue }));

  // Trend calculations
  const revenueTrend = lastMonthRevenue > 0
    ? `${((monthRevenue - lastMonthRevenue) / lastMonthRevenue * 100).toFixed(0)}% vs last month`
    : undefined;
  const appointmentTrend = lastMonthAppointments.length > 0
    ? `${((monthAppointments.length - lastMonthAppointments.length) / lastMonthAppointments.length * 100).toFixed(0)}% vs last month`
    : undefined;
  const customerTrend = lastMonthRevenue > 0
    ? `${((newCustomersThisMonth - newCustomersLastMonth) / Math.max(newCustomersLastMonth, 1) * 100).toFixed(0)}% vs last month`
    : undefined;
  const ticketTrend = lastAvgTicket > 0
    ? `${((avgTicket - lastAvgTicket) / lastAvgTicket * 100).toFixed(0)}% vs last month`
    : undefined;

  return {
    todayAppointments,
    monthRevenue,
    monthAppointmentCount: monthAppointments.length,
    totalCustomers,
    newCustomersThisMonth,
    avgTicket,
    stores,
    upcomingToday,
    chartData,
    revenueTrend: revenueTrend ? { value: revenueTrend, positive: monthRevenue >= lastMonthRevenue } : undefined,
    appointmentTrend: appointmentTrend ? { value: appointmentTrend, positive: monthAppointments.length >= lastMonthAppointments.length } : undefined,
    customerTrend: customerTrend ? { value: customerTrend, positive: newCustomersThisMonth >= newCustomersLastMonth } : undefined,
    ticketTrend: ticketTrend ? { value: ticketTrend, positive: avgTicket >= lastAvgTicket } : undefined,
  };
}

export default async function DashboardPage() {
  const data = await getDashboardData();

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-neutral-900">Dashboard</h1>
        <p className="text-neutral-500 mt-1">
          {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
        </p>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatsCard
          title="Monthly Revenue"
          value={formatCurrency(data.monthRevenue)}
          icon={DollarSign}
          color="emerald"
          trend={data.revenueTrend}
          sub="completed visits"
        />
        <StatsCard
          title="Appointments"
          value={data.monthAppointmentCount}
          icon={Calendar}
          color="rose"
          trend={data.appointmentTrend}
          sub="this month"
        />
        <StatsCard
          title="New Customers"
          value={data.newCustomersThisMonth}
          icon={Users}
          color="blue"
          trend={data.customerTrend}
          sub={`${data.totalCustomers} total`}
        />
        <StatsCard
          title="Avg. Ticket"
          value={formatCurrency(data.avgTicket)}
          icon={TrendingUp}
          color="amber"
          trend={data.ticketTrend}
          sub="per visit"
        />
      </div>

      {/* Revenue Chart */}
      <div className="mb-8">
        <RevenueChart data={data.chartData} />
      </div>

      {/* Upcoming appointments */}
      <div className="bg-white rounded-2xl border border-neutral-200">
        <div className="p-5 border-b border-neutral-100 flex items-center justify-between">
          <h2 className="font-semibold text-neutral-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-neutral-400" />
            Upcoming Today ({data.todayAppointments} total)
          </h2>
          <Link href="/admin/appointments" className="text-sm text-rose-500 hover:underline">
            View all →
          </Link>
        </div>

        {data.upcomingToday.length === 0 ? (
          <div className="p-8 text-center text-neutral-400">
            <CheckCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>No more appointments today</p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {data.upcomingToday.map((appt) => {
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
        {data.stores.map((store) => (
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
