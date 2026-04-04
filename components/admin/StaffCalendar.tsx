"use client";

import { useState, useEffect, useRef } from "react";
import { format, addDays, subDays, isToday, parseISO } from "date-fns";
import { ChevronLeft, ChevronRight, X, Check, User } from "lucide-react";
import { formatCurrency, formatDuration } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

type StaffMember = {
  id: string;
  name: string;
  avatarUrl: string | null;
  role: string;
};

type AppointmentBlock = {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string | null;
  staffId: string | null;
  staffName: string | null;
  startTime: string; // ISO
  endTime: string;   // ISO
  status: string;
  totalPrice: string;
  services: string[];
};

type Store = { id: string; name: string };

interface StaffCalendarProps {
  stores: Store[];
  defaultStoreId?: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

// Fresha-like color palette — one per staff slot
const STAFF_COLORS = [
  { bg: "bg-teal-100",   text: "text-teal-800",   border: "border-teal-300",   solid: "bg-teal-400" },
  { bg: "bg-blue-100",   text: "text-blue-800",   border: "border-blue-300",   solid: "bg-blue-400" },
  { bg: "bg-pink-100",   text: "text-pink-800",   border: "border-pink-300",   solid: "bg-pink-400" },
  { bg: "bg-amber-100",  text: "text-amber-800",  border: "border-amber-300",  solid: "bg-amber-400" },
  { bg: "bg-purple-100", text: "text-purple-800", border: "border-purple-300", solid: "bg-purple-400" },
  { bg: "bg-green-100",  text: "text-green-800",  border: "border-green-300",  solid: "bg-green-400" },
  { bg: "bg-orange-100", text: "text-orange-800", border: "border-orange-300", solid: "bg-orange-400" },
  { bg: "bg-rose-100",   text: "text-rose-800",   border: "border-rose-300",   solid: "bg-rose-400" },
];

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending", CONFIRMED: "Confirmed", CHECKED_IN: "Checked In",
  COMPLETED: "Completed", CANCELLED: "Cancelled", NO_SHOW: "No Show",
};
const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  CONFIRMED: "bg-emerald-100 text-emerald-700",
  CHECKED_IN: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-neutral-100 text-neutral-600",
  CANCELLED: "bg-red-100 text-red-600",
  NO_SHOW: "bg-red-50 text-red-400",
};

// Calendar grid: 8am – 8pm, each slot = 30 min → 24 slots × 60px = 1440px
const HOUR_START = 8;   // 8am
const HOUR_END = 20;    // 8pm
const SLOT_HEIGHT = 60; // px per 30 min
const TIME_COL_WIDTH = 64; // px

function timeToSlotOffset(isoTime: string, storeTimezone: string): number {
  const d = new Date(isoTime);
  // Get local time in store timezone
  const localStr = d.toLocaleString("en-US", { timeZone: storeTimezone, hour: "2-digit", minute: "2-digit", hour12: false });
  const [h, m] = localStr.split(":").map(Number);
  return ((h * 60 + m) - HOUR_START * 60) / 30 * SLOT_HEIGHT;
}

function durationToPx(startIso: string, endIso: string): number {
  const mins = (new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000;
  return Math.max(mins / 30 * SLOT_HEIGHT, 40);
}

// ─── Appointment Detail Drawer ────────────────────────────────────────────────

function AppointmentDrawer({
  appt,
  color,
  onClose,
  onStatusChange,
}: {
  appt: AppointmentBlock;
  color: (typeof STAFF_COLORS)[0];
  onClose: () => void;
  onStatusChange: (id: string, status: string) => void;
}) {
  const TRANSITIONS: Record<string, string[]> = {
    PENDING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["CHECKED_IN", "CANCELLED", "NO_SHOW"],
    CHECKED_IN: ["COMPLETED"],
    COMPLETED: [], CANCELLED: [], NO_SHOW: [],
  };
  const next = TRANSITIONS[appt.status] ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end" onClick={onClose}>
      <div
        className="bg-white h-full w-80 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`${color.bg} px-5 py-4 flex items-start justify-between`}>
          <div>
            <p className={`text-sm font-semibold ${color.text}`}>
              {format(new Date(appt.startTime), "h:mm a")} – {format(new Date(appt.endTime), "h:mm a")}
            </p>
            <p className={`text-xs ${color.text} opacity-70 mt-0.5`}>
              {format(new Date(appt.startTime), "EEE, MMM d")}
            </p>
          </div>
          <button onClick={onClose} className={`${color.text} opacity-60 hover:opacity-100`}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Customer */}
          <div>
            <p className="text-xs text-neutral-400 font-medium uppercase tracking-wider mb-1.5">Customer</p>
            <p className="font-semibold text-neutral-900">{appt.customerName}</p>
            {appt.customerPhone && <p className="text-sm text-neutral-500 mt-0.5">{appt.customerPhone}</p>}
          </div>

          {/* Services */}
          <div>
            <p className="text-xs text-neutral-400 font-medium uppercase tracking-wider mb-1.5">Services</p>
            <ul className="space-y-1">
              {appt.services.map((s, i) => (
                <li key={i} className="text-sm text-neutral-700 flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${color.solid}`} />
                  {s}
                </li>
              ))}
            </ul>
          </div>

          {/* Staff */}
          {appt.staffName && (
            <div>
              <p className="text-xs text-neutral-400 font-medium uppercase tracking-wider mb-1.5">Technician</p>
              <p className="text-sm text-neutral-700">{appt.staffName}</p>
            </div>
          )}

          {/* Total */}
          <div>
            <p className="text-xs text-neutral-400 font-medium uppercase tracking-wider mb-1.5">Total</p>
            <p className="text-lg font-bold text-neutral-900">{formatCurrency(appt.totalPrice)}</p>
          </div>

          {/* Status */}
          <div>
            <p className="text-xs text-neutral-400 font-medium uppercase tracking-wider mb-2">Status</p>
            <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[appt.status]}`}>
              {STATUS_LABELS[appt.status]}
            </span>
          </div>
        </div>

        {/* Actions */}
        {next.length > 0 && (
          <div className="p-4 border-t border-neutral-100 space-y-2">
            {next.map((status) => (
              <button
                key={status}
                onClick={() => onStatusChange(appt.id, status)}
                className={`w-full py-2.5 rounded-xl text-sm font-medium transition-all ${
                  status === "COMPLETED" ? "bg-emerald-500 text-white hover:bg-emerald-600" :
                  status === "CHECKED_IN" ? "bg-blue-500 text-white hover:bg-blue-600" :
                  status === "CONFIRMED" ? "bg-neutral-900 text-white hover:bg-neutral-800" :
                  "bg-red-50 text-red-600 hover:bg-red-100"
                }`}
              >
                {STATUS_LABELS[status]}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Calendar Component ──────────────────────────────────────────────────

export function StaffCalendar({ stores, defaultStoreId }: StaffCalendarProps) {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [storeId, setStoreId] = useState(defaultStoreId ?? stores[0]?.id ?? "");
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [appointments, setAppointments] = useState<AppointmentBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AppointmentBlock | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const dateStr = format(selectedDate, "yyyy-MM-dd");

  // Fetch staff for store
  useEffect(() => {
    if (!storeId) return;
    fetch(`/api/admin/staff?storeId=${storeId}`)
      .then((r) => r.json())
      .then(setStaff)
      .catch(() => setStaff([]));
  }, [storeId]);

  // Fetch appointments for date + store
  useEffect(() => {
    if (!storeId) return;
    setLoading(true);
    fetch(`/api/admin/appointments?storeId=${storeId}&date=${dateStr}`)
      .then((r) => r.json())
      .then((data) => {
        setAppointments(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => { setAppointments([]); setLoading(false); });
  }, [storeId, dateStr]);

  // Scroll to 9am on mount
  useEffect(() => {
    if (gridRef.current) {
      gridRef.current.scrollTop = SLOT_HEIGHT * 2; // 8am + 2 slots = 9am
    }
  }, []);

  async function handleStatusChange(id: string, status: string) {
    await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a))
    );
    setSelected((prev) => prev?.id === id ? { ...prev, status } : prev);
  }

  // Map staffId → color index
  const staffColorMap: Record<string, number> = {};
  staff.forEach((s, i) => { staffColorMap[s.id] = i % STAFF_COLORS.length; });

  // Separate "unassigned" appointments
  const unassignedAppts = appointments.filter((a) => !a.staffId);
  const columns: Array<{ staff: StaffMember | null; appts: AppointmentBlock[]; colorIdx: number }> = [
    ...staff.map((s) => ({
      staff: s,
      appts: appointments.filter((a) => a.staffId === s.id),
      colorIdx: staffColorMap[s.id] ?? 0,
    })),
    ...(unassignedAppts.length > 0
      ? [{ staff: null, appts: unassignedAppts, colorIdx: 7 }]
      : []),
  ];

  // Time labels
  const timeLabels: string[] = [];
  for (let h = HOUR_START; h < HOUR_END; h++) {
    timeLabels.push(`${h === 12 ? 12 : h % 12}:00 ${h < 12 ? "am" : "pm"}`);
    timeLabels.push("");
  }
  const totalHeight = (HOUR_END - HOUR_START) * 2 * SLOT_HEIGHT;

  return (
    <div className="flex flex-col h-full bg-white">
      {/* ── Toolbar ─────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-neutral-100 flex-shrink-0">
        <button
          onClick={() => setSelectedDate(new Date())}
          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 hover:bg-neutral-50 transition-colors"
        >
          Today
        </button>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setSelectedDate((d) => subDays(d, 1))}
            className="p-1.5 rounded-lg hover:bg-neutral-100 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-neutral-900 min-w-[160px] text-center">
            {format(selectedDate, "EEEE, MMMM d")}
            {isToday(selectedDate) && (
              <span className="ml-2 text-xs text-rose-500 font-medium">Today</span>
            )}
          </span>
          <button
            onClick={() => setSelectedDate((d) => addDays(d, 1))}
            className="p-1.5 rounded-lg hover:bg-neutral-100 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Store selector */}
        <select
          value={storeId}
          onChange={(e) => setStoreId(e.target.value)}
          className="ml-2 px-3 py-1.5 text-xs rounded-lg border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-rose-400"
        >
          {stores.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-neutral-400">
            {appointments.filter((a) => !["CANCELLED", "NO_SHOW"].includes(a.status)).length} appointments
          </span>
          <button className="flex items-center gap-1.5 bg-rose-500 text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-rose-600 transition-colors">
            + Add
          </button>
        </div>
      </div>

      {/* ── Staff Headers ────────────────────────────────────────── */}
      <div className="flex flex-shrink-0 border-b border-neutral-100 bg-neutral-50/50">
        {/* Time gutter */}
        <div style={{ width: TIME_COL_WIDTH, minWidth: TIME_COL_WIDTH }} />
        {/* Staff columns */}
        <div className="flex flex-1 divide-x divide-neutral-100">
          {columns.length === 0 ? (
            <div className="flex-1 px-4 py-3 text-sm text-neutral-400">No staff assigned</div>
          ) : (
            columns.map(({ staff: s, colorIdx }, i) => (
              <div key={i} className="flex-1 min-w-[140px] flex flex-col items-center py-3 gap-2">
                {s ? (
                  s.avatarUrl ? (
                    <img
                      src={s.avatarUrl}
                      alt={s.name}
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-white shadow"
                    />
                  ) : (
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${STAFF_COLORS[colorIdx].bg} ${STAFF_COLORS[colorIdx].text}`}>
                      {s.name.charAt(0)}
                    </div>
                  )
                ) : (
                  <div className="w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center">
                    <User className="w-5 h-5 text-neutral-400" />
                  </div>
                )}
                <p className="text-xs font-medium text-neutral-700 text-center leading-tight">
                  {s?.name ?? "Unassigned"}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── Calendar Grid ────────────────────────────────────────── */}
      <div ref={gridRef} className="flex-1 overflow-auto">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-neutral-400 text-sm">
            Loading schedule...
          </div>
        ) : (
          <div className="flex">
            {/* Time axis */}
            <div
              style={{ width: TIME_COL_WIDTH, minWidth: TIME_COL_WIDTH, height: totalHeight }}
              className="relative flex-shrink-0 border-r border-neutral-100"
            >
              {timeLabels.map((label, i) => (
                <div
                  key={i}
                  style={{ top: i * SLOT_HEIGHT, height: SLOT_HEIGHT }}
                  className="absolute w-full flex items-start justify-end pr-3 pt-1"
                >
                  {label && (
                    <span className="text-[10px] text-neutral-400 font-medium">{label}</span>
                  )}
                </div>
              ))}
            </div>

            {/* Staff columns */}
            <div className="flex flex-1 divide-x divide-neutral-100">
              {columns.map(({ staff: s, appts, colorIdx }, colIdx) => {
                const color = STAFF_COLORS[colorIdx];
                return (
                  <div
                    key={colIdx}
                    className="flex-1 min-w-[140px] relative"
                    style={{ height: totalHeight }}
                  >
                    {/* Hour grid lines */}
                    {Array.from({ length: (HOUR_END - HOUR_START) * 2 }).map((_, i) => (
                      <div
                        key={i}
                        style={{ top: i * SLOT_HEIGHT, height: SLOT_HEIGHT }}
                        className={`absolute inset-x-0 ${i % 2 === 0 ? "border-t border-neutral-100" : "border-t border-neutral-50"}`}
                      />
                    ))}

                    {/* Appointment blocks */}
                    {appts.map((appt) => {
                      const topPx = timeToSlotOffset(appt.startTime, "America/Los_Angeles");
                      const heightPx = durationToPx(appt.startTime, appt.endTime);
                      const isCancelled = ["CANCELLED", "NO_SHOW"].includes(appt.status);

                      return (
                        <button
                          key={appt.id}
                          onClick={() => setSelected(appt)}
                          style={{ top: topPx, height: heightPx, left: 4, right: 4 }}
                          className={`absolute rounded-lg text-left overflow-hidden transition-all hover:brightness-95 hover:shadow-md ${
                            isCancelled
                              ? "bg-neutral-100 border border-neutral-200 opacity-50"
                              : `${color.bg} border ${color.border}`
                          }`}
                        >
                          <div className={`h-1 ${isCancelled ? "bg-neutral-300" : color.solid}`} />
                          <div className="px-2 py-1.5">
                            <p className={`text-[11px] font-medium leading-tight truncate ${isCancelled ? "text-neutral-500" : color.text}`}>
                              {format(new Date(appt.startTime), "h:mm")} – {format(new Date(appt.endTime), "h:mm")}
                            </p>
                            {heightPx > 50 && (
                              <>
                                <p className={`text-[11px] font-semibold mt-0.5 truncate ${isCancelled ? "text-neutral-600" : color.text}`}>
                                  {appt.customerName}
                                </p>
                                {heightPx > 72 && (
                                  <p className={`text-[10px] truncate opacity-70 ${isCancelled ? "text-neutral-500" : color.text}`}>
                                    {appt.services[0]}
                                  </p>
                                )}
                              </>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── Detail Drawer ────────────────────────────────────────── */}
      {selected && (
        <AppointmentDrawer
          appt={selected}
          color={STAFF_COLORS[staffColorMap[selected.staffId ?? ""] ?? 7]}
          onClose={() => setSelected(null)}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  );
}
