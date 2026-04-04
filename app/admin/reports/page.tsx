import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { startOfMonth, endOfMonth, subMonths } from "date-fns";

async function getReportData() {
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const lastMonthStart = startOfMonth(subMonths(now, 1));
  const lastMonthEnd = endOfMonth(subMonths(now, 1));

  const [
    topServices,
    staffPerformance,
    thisMonthCompleted,
    lastMonthCompleted,
    memberLevelCounts,
  ] = await Promise.all([
    // Top services this month
    prisma.appointmentService.groupBy({
      by: ["serviceId"],
      _count: { id: true },
      _sum: { priceSnapshot: true },
      where: {
        appointment: {
          status: "COMPLETED",
          startTime: { gte: monthStart, lte: monthEnd },
        },
      },
      orderBy: { _count: { id: "desc" } },
      take: 10,
    }),
    // Staff performance
    prisma.appointment.groupBy({
      by: ["staffId"],
      _count: { id: true },
      _sum: { totalPrice: true },
      where: {
        status: "COMPLETED",
        startTime: { gte: monthStart, lte: monthEnd },
        staffId: { not: null },
      },
      orderBy: { _sum: { totalPrice: "desc" } },
    }),
    prisma.appointment.count({
      where: { status: "COMPLETED", startTime: { gte: monthStart, lte: monthEnd } },
    }),
    prisma.appointment.count({
      where: { status: "COMPLETED", startTime: { gte: lastMonthStart, lte: lastMonthEnd } },
    }),
    prisma.customer.groupBy({
      by: ["memberLevel"],
      _count: { id: true },
    }),
  ]);

  // Get service names
  const serviceIds = topServices.map((s) => s.serviceId);
  const services = await prisma.service.findMany({
    where: { id: { in: serviceIds } },
    select: { id: true, name: true },
  });
  const serviceMap = Object.fromEntries(services.map((s) => [s.id, s.name]));

  // Get staff names
  const staffIds = staffPerformance.map((s) => s.staffId).filter(Boolean) as string[];
  const staffList = await prisma.staff.findMany({
    where: { id: { in: staffIds } },
    select: { id: true, name: true },
  });
  const staffMap = Object.fromEntries(staffList.map((s) => [s.id, s.name]));

  return {
    topServices: topServices.map((s) => ({
      name: serviceMap[s.serviceId] ?? "Unknown",
      count: s._count.id,
      revenue: Number(s._sum.priceSnapshot ?? 0),
    })),
    staffPerformance: staffPerformance.map((s) => ({
      name: staffMap[s.staffId!] ?? "Unknown",
      appointments: s._count.id,
      revenue: Number(s._sum.totalPrice ?? 0),
    })),
    thisMonthCompleted,
    lastMonthCompleted,
    memberLevels: Object.fromEntries(memberLevelCounts.map((m) => [m.memberLevel, m._count.id])),
  };
}

export default async function ReportsPage() {
  const { topServices, staffPerformance, thisMonthCompleted, lastMonthCompleted, memberLevels } = await getReportData();

  const completedChange = lastMonthCompleted > 0
    ? ((thisMonthCompleted - lastMonthCompleted) / lastMonthCompleted * 100).toFixed(0)
    : "N/A";

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-neutral-900">Reports</h1>
        <p className="text-neutral-500 text-sm mt-1">Monthly performance and analytics</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-2xl border border-neutral-200 p-5">
          <p className="text-sm text-neutral-500">This Month Completed</p>
          <p className="text-2xl font-bold text-neutral-900 mt-2">{thisMonthCompleted}</p>
          <p className={`text-xs mt-1 font-medium ${Number(completedChange) >= 0 ? "text-emerald-600" : "text-red-500"}`}>
            {completedChange !== "N/A" ? `${Number(completedChange) >= 0 ? "+" : ""}${completedChange}% vs last month` : "No prior data"}
          </p>
        </div>
        {(["REGULAR", "SILVER", "GOLD", "DIAMOND"] as const).map((level) => (
          <div key={level} className="bg-white rounded-2xl border border-neutral-200 p-5">
            <p className="text-sm text-neutral-500">{level.charAt(0) + level.slice(1).toLowerCase()} Members</p>
            <p className="text-2xl font-bold text-neutral-900 mt-2">{memberLevels[level] ?? 0}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Services */}
        <div className="bg-white rounded-2xl border border-neutral-200">
          <div className="p-5 border-b border-neutral-100">
            <h2 className="font-semibold text-neutral-900">Top Services This Month</h2>
          </div>
          <div className="divide-y divide-neutral-100">
            {topServices.length === 0 ? (
              <div className="p-8 text-center text-neutral-400 text-sm">No completed appointments this month</div>
            ) : (
              topServices.map((s, i) => (
                <div key={i} className="px-5 py-3 flex items-center gap-4">
                  <span className="w-6 h-6 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center text-xs font-bold">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-neutral-900 truncate">{s.name}</p>
                    <p className="text-xs text-neutral-400">{s.count} bookings</p>
                  </div>
                  <p className="text-sm font-semibold text-neutral-900">{formatCurrency(s.revenue)}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Staff Performance */}
        <div className="bg-white rounded-2xl border border-neutral-200">
          <div className="p-5 border-b border-neutral-100">
            <h2 className="font-semibold text-neutral-900">Staff Performance</h2>
          </div>
          <div className="divide-y divide-neutral-100">
            {staffPerformance.length === 0 ? (
              <div className="p-8 text-center text-neutral-400 text-sm">No data yet</div>
            ) : (
              staffPerformance.map((s, i) => (
                <div key={i} className="px-5 py-3 flex items-center gap-4">
                  <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-xs font-bold">
                    {s.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-neutral-900 truncate">{s.name}</p>
                    <p className="text-xs text-neutral-400">{s.appointments} appointments</p>
                  </div>
                  <p className="text-sm font-semibold text-neutral-900">{formatCurrency(s.revenue)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
