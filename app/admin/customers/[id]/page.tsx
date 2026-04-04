import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatCurrency, getMemberLevelLabel, formatDuration } from "@/lib/utils";
import { format } from "date-fns";
import Link from "next/link";
import { ArrowLeft, Star, CreditCard, Calendar, Award } from "lucide-react";
import { CustomerTagBadge } from "@/components/admin/CustomerTagBadge";

const LEVEL_STYLES: Record<string, string> = {
  REGULAR: "bg-neutral-100 text-neutral-600",
  SILVER: "bg-slate-200 text-slate-700",
  GOLD: "bg-amber-100 text-amber-700",
  DIAMOND: "bg-purple-100 text-purple-700",
};

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  CONFIRMED: "bg-emerald-100 text-emerald-700",
  CHECKED_IN: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-neutral-100 text-neutral-500",
  CANCELLED: "bg-red-100 text-red-600",
  NO_SHOW: "bg-red-50 text-red-400",
};

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      appointments: {
        orderBy: { startTime: "desc" },
        take: 20,
        include: {
          store: { select: { name: true } },
          staff: { select: { name: true } },
          services: { include: { service: { select: { name: true } } } },
        },
      },
      pointTransactions: {
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  });

  if (!customer) notFound();

  const completedCount = customer.appointments.filter((a) => a.status === "COMPLETED").length;

  return (
    <div className="p-8 max-w-4xl">
      {/* Back link */}
      <Link href="/admin/customers" className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900 transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" />
        Back to Clients
      </Link>

      {/* Header card */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 mb-6">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-full bg-rose-50 flex items-center justify-center text-xl font-bold text-rose-500 flex-shrink-0">
            {customer.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-xl font-bold text-neutral-900">{customer.name}</h1>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${LEVEL_STYLES[customer.memberLevel]}`}>
                {getMemberLevelLabel(customer.memberLevel)}
              </span>
            </div>
            <p className="text-sm text-neutral-400">{customer.email}{customer.phone ? ` · ${customer.phone}` : ""}</p>
            <p className="text-xs text-neutral-400 mt-0.5">Joined {format(customer.createdAt, "MMMM d, yyyy")}</p>

            {/* Tags — Fresha-style */}
            <div className="mt-4">
              <CustomerTagBadge customerId={customer.id} tags={customer.tags} />
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-neutral-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center">
              <CreditCard className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs text-neutral-400">Total Spent</p>
              <p className="text-sm font-bold text-neutral-900">{formatCurrency(customer.totalSpent)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center">
              <Star className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <p className="text-xs text-neutral-400">Points</p>
              <p className="text-sm font-bold text-neutral-900">{customer.pointBalance.toLocaleString()}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
              <Calendar className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-neutral-400">Visits</p>
              <p className="text-sm font-bold text-neutral-900">{completedCount}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-50 flex items-center justify-center">
              <Award className="w-4 h-4 text-rose-600" />
            </div>
            <div>
              <p className="text-xs text-neutral-400">Wallet</p>
              <p className="text-sm font-bold text-neutral-900">{formatCurrency(customer.walletBalance)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Nail preferences */}
      {(customer.nailShape || customer.nailLength || customer.nailNotes || customer.colorPrefs.length > 0) && (
        <div className="bg-white rounded-2xl border border-neutral-200 p-5 mb-6">
          <h2 className="text-sm font-semibold text-neutral-900 mb-3">Nail Preferences</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {customer.nailShape && (
              <div>
                <p className="text-xs text-neutral-400">Shape</p>
                <p className="text-neutral-700">{customer.nailShape}</p>
              </div>
            )}
            {customer.nailLength && (
              <div>
                <p className="text-xs text-neutral-400">Length</p>
                <p className="text-neutral-700">{customer.nailLength}</p>
              </div>
            )}
            {customer.colorPrefs.length > 0 && (
              <div className="col-span-2">
                <p className="text-xs text-neutral-400 mb-1">Preferred Colors</p>
                <div className="flex flex-wrap gap-1.5">
                  {customer.colorPrefs.map((color) => (
                    <span key={color} className="px-2.5 py-0.5 bg-neutral-100 text-neutral-600 rounded-full text-xs">{color}</span>
                  ))}
                </div>
              </div>
            )}
            {customer.nailNotes && (
              <div className="col-span-2">
                <p className="text-xs text-neutral-400">Notes</p>
                <p className="text-neutral-700">{customer.nailNotes}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Appointment history */}
      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        <div className="p-5 border-b border-neutral-100">
          <h2 className="font-semibold text-neutral-900 text-sm">Appointment History</h2>
        </div>
        {customer.appointments.length === 0 ? (
          <div className="p-8 text-center text-neutral-400 text-sm">No appointments yet</div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {customer.appointments.map((appt) => (
              <div key={appt.id} className="px-5 py-3 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-neutral-900">
                    {appt.services.map((s) => s.service.name).join(", ")}
                  </p>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {format(appt.startTime, "EEE, MMM d, yyyy 'at' h:mm a")} · {appt.store.name}
                    {appt.staff && ` · ${appt.staff.name}`}
                  </p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium flex-shrink-0 ${STATUS_STYLES[appt.status]}`}>
                  {appt.status}
                </span>
                <p className="text-sm font-semibold text-neutral-900 flex-shrink-0">{formatCurrency(appt.totalPrice)}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
