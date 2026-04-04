import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import Link from "next/link";
import { AppointmentActions } from "@/components/admin/AppointmentActions";
import { AppointmentsView } from "@/components/admin/AppointmentsView";

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  CONFIRMED: "bg-emerald-100 text-emerald-700",
  CHECKED_IN: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-neutral-100 text-neutral-500",
  CANCELLED: "bg-red-100 text-red-600",
  NO_SHOW: "bg-red-50 text-red-400",
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending", CONFIRMED: "Confirmed", CHECKED_IN: "Checked In",
  COMPLETED: "Completed", CANCELLED: "Cancelled", NO_SHOW: "No Show",
};

export default async function AppointmentsPage(props: { params: Promise<Record<string, string>>; searchParams?: Promise<Record<string, string>> }) {
  const searchParams = await props.searchParams;
  const storeId = searchParams?.storeId as string | undefined;
  const dateFilter = (searchParams?.date as string | undefined) ?? new Date().toISOString().split("T")[0];
  const statusFilter = searchParams?.status as string | undefined;
  const view = searchParams?.view ?? "calendar";

  const stores = await prisma.store.findMany({ where: { isActive: true }, select: { id: true, name: true } });

  const appointments = await prisma.appointment.findMany({
    where: {
      startTime: {
        gte: new Date(`${dateFilter}T00:00:00`),
        lte: new Date(`${dateFilter}T23:59:59`),
      },
      ...(storeId ? { storeId } : {}),
      ...(statusFilter ? { status: statusFilter as any } : {}),
    },
    orderBy: { startTime: "asc" },
    include: {
      customer: { select: { name: true, phone: true } },
      staff: { select: { name: true } },
      store: { select: { name: true } },
      services: { include: { service: { select: { name: true } } } },
    },
  });

  return (
    <AppointmentsView
      stores={stores}
      defaultStoreId={storeId}
      defaultView={view as "calendar" | "list"}
      listContent={
        <div className="p-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-neutral-900">Appointments</h1>
              <p className="text-neutral-500 text-sm mt-1">{appointments.length} appointment{appointments.length !== 1 ? "s" : ""} on {dateFilter}</p>
            </div>
            <Link
              href="/admin/appointments/new"
              className="bg-rose-500 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-rose-600 transition-colors"
            >
              + New Appointment
            </Link>
          </div>

          {/* Filters */}
          <form className="flex flex-wrap gap-3 mb-6">
            <input type="hidden" name="view" value="list" />
            <input
              type="date"
              name="date"
              defaultValue={dateFilter}
              className="px-3 py-2 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
            />
            <select
              name="storeId"
              defaultValue={storeId ?? ""}
              className="px-3 py-2 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
            >
              <option value="">All Locations</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <select
              name="status"
              defaultValue={statusFilter ?? ""}
              className="px-3 py-2 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
            >
              <option value="">All Statuses</option>
              {Object.entries(STATUS_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
            <button
              type="submit"
              className="px-4 py-2 bg-neutral-900 text-white rounded-xl text-sm font-medium hover:bg-neutral-800 transition-colors"
            >
              Filter
            </button>
          </form>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
            {appointments.length === 0 ? (
              <div className="p-12 text-center text-neutral-400">
                No appointments found for this date.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-neutral-100 bg-neutral-50">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wide">Time</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wide">Customer</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wide">Services</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wide">Technician</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wide">Store</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wide">Total</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wide">Status</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wide">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {appointments.map((appt) => (
                      <tr key={appt.id} className="hover:bg-neutral-50 transition-colors">
                        <td className="px-4 py-3 font-medium text-neutral-900 whitespace-nowrap">
                          {format(appt.startTime, "h:mm a")}
                          <span className="text-xs text-neutral-400 block">–{format(appt.endTime, "h:mm a")}</span>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-neutral-900">{appt.customer.name}</p>
                          {appt.customer.phone && <p className="text-xs text-neutral-400">{appt.customer.phone}</p>}
                        </td>
                        <td className="px-4 py-3 text-neutral-600 max-w-[200px]">
                          <p className="truncate">{appt.services.map((s) => s.service.name).join(", ")}</p>
                        </td>
                        <td className="px-4 py-3 text-neutral-600">{appt.staff?.name ?? <span className="text-neutral-400">Any</span>}</td>
                        <td className="px-4 py-3 text-neutral-500 text-xs">{appt.store.name}</td>
                        <td className="px-4 py-3 font-medium text-neutral-900">{formatCurrency(appt.totalPrice)}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_STYLES[appt.status] ?? ""}`}>
                            {STATUS_LABELS[appt.status] ?? appt.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <AppointmentActions appointmentId={appt.id} currentStatus={appt.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      }
    />
  );
}
