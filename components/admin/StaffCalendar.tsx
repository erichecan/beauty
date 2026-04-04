"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { format, addDays, subDays, isToday, startOfWeek, addWeeks, subWeeks } from "date-fns";
import { ChevronLeft, ChevronRight, X, User, Filter, ZoomIn, ZoomOut, Check } from "lucide-react";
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
  startTime: string;
  endTime: string;
  status: string;
  totalPrice: string;
  services: string[];
};

type Store = { id: string; name: string };

type ViewMode = "day" | "3day" | "week";
type ColorMode = "staff" | "status";

interface StaffCalendarProps {
  stores: Store[];
  defaultStoreId?: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const STAFF_COLORS = [
  { bg: "bg-teal-50",    text: "text-teal-700",   border: "border-teal-200",   solid: "bg-teal-400" },
  { bg: "bg-blue-50",    text: "text-blue-700",   border: "border-blue-200",   solid: "bg-blue-400" },
  { bg: "bg-pink-50",    text: "text-pink-700",   border: "border-pink-200",   solid: "bg-pink-400" },
  { bg: "bg-amber-50",   text: "text-amber-700",  border: "border-amber-200",  solid: "bg-amber-400" },
  { bg: "bg-purple-50",  text: "text-purple-700", border: "border-purple-200", solid: "bg-purple-400" },
  { bg: "bg-green-50",   text: "text-green-700",  border: "border-green-200",  solid: "bg-green-400" },
  { bg: "bg-orange-50",  text: "text-orange-700", border: "border-orange-200", solid: "bg-orange-400" },
  { bg: "bg-rose-50",    text: "text-rose-700",   border: "border-rose-200",   solid: "bg-rose-400" },
];

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Booked", CONFIRMED: "Confirmed", CHECKED_IN: "Arrived",
  COMPLETED: "Completed", CANCELLED: "Cancelled", NO_SHOW: "No-show",
};

// Fresha: completed=grey, no-show=red, others by color mode
const STATUS_BADGE: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  CONFIRMED: "bg-emerald-100 text-emerald-700",
  CHECKED_IN: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-neutral-100 text-neutral-500",
  CANCELLED: "bg-red-100 text-red-600",
  NO_SHOW: "bg-red-100 text-red-600",
};

const STATUS_BLOCK_COLORS: Record<string, { bg: string; text: string; border: string; solid: string }> = {
  PENDING:    { bg: "bg-amber-50",   text: "text-amber-700",   border: "border-amber-200",   solid: "bg-amber-400" },
  CONFIRMED:  { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", solid: "bg-emerald-400" },
  CHECKED_IN: { bg: "bg-blue-50",    text: "text-blue-700",    border: "border-blue-200",    solid: "bg-blue-400" },
  COMPLETED:  { bg: "bg-neutral-100",text: "text-neutral-500", border: "border-neutral-200", solid: "bg-neutral-300" },
  CANCELLED:  { bg: "bg-neutral-50", text: "text-neutral-400", border: "border-neutral-200", solid: "bg-neutral-200" },
  NO_SHOW:    { bg: "bg-red-50",     text: "text-red-600",     border: "border-red-200",     solid: "bg-red-400" },
};

const HOUR_START = 8;
const HOUR_END = 21;
const TIME_COL_WIDTH = 56;
const ZOOM_LEVELS = [40, 50, 60, 72, 84];

const STATUS_FILTERS = ["PENDING", "CONFIRMED", "CHECKED_IN", "COMPLETED", "CANCELLED", "NO_SHOW"];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeToSlotOffset(isoTime: string, slotHeight: number): number {
  const d = new Date(isoTime);
  const h = d.getHours();
  const m = d.getMinutes();
  return ((h * 60 + m) - HOUR_START * 60) / 30 * slotHeight;
}

function durationToPx(startIso: string, endIso: string, slotHeight: number): number {
  const mins = (new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000;
  return Math.max(mins / 30 * slotHeight, 36);
}

function currentTimeOffset(slotHeight: number): number | null {
  const now = new Date();
  const h = now.getHours();
  const m = now.getMinutes();
  const totalMin = h * 60 + m;
  const start = HOUR_START * 60;
  const end = HOUR_END * 60;
  if (totalMin < start || totalMin > end) return null;
  return (totalMin - start) / 30 * slotHeight;
}

// ─── Appointment Drawer ───────────────────────────────────────────────────────

function AppointmentDrawer({
  appt,
  color,
  onClose,
  onStatusChange,
}: {
  appt: AppointmentBlock;
  color: typeof STAFF_COLORS[0];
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
  const duration = Math.round((new Date(appt.endTime).getTime() - new Date(appt.startTime).getTime()) / 60000);

  return (
    <div className="fixed inset-0 z-50 flex" onClick={onClose}>
      {/* Backdrop */}
      <div className="flex-1 bg-black/20" />
      {/* Drawer */}
      <div
        className="bg-white w-[340px] h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with color bar */}
        <div className={`${color.bg} px-5 py-4 border-b ${color.border}`}>
          <div className="flex items-start justify-between">
            <div>
              <p className={`text-base font-semibold ${color.text}`}>{appt.customerName}</p>
              {appt.customerPhone && <p className={`text-xs ${color.text} opacity-60 mt-0.5`}>{appt.customerPhone}</p>}
            </div>
            <button onClick={onClose} className={`${color.text} opacity-50 hover:opacity-100 p-1`}>
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Time */}
          <div className="px-5 py-4 border-b border-neutral-100">
            <div className="flex items-center gap-3">
              <div className="text-sm">
                <p className="font-semibold text-neutral-900">
                  {format(new Date(appt.startTime), "h:mm a")} – {format(new Date(appt.endTime), "h:mm a")}
                </p>
                <p className="text-xs text-neutral-400 mt-0.5">
                  {format(new Date(appt.startTime), "EEEE, MMMM d, yyyy")} · {formatDuration(duration)}
                </p>
              </div>
            </div>
          </div>

          {/* Status */}
          <div className="px-5 py-3 border-b border-neutral-100 flex items-center justify-between">
            <span className="text-xs text-neutral-400 uppercase tracking-wider font-medium">Status</span>
            <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_BADGE[appt.status]}`}>
              {STATUS_LABELS[appt.status]}
            </span>
          </div>

          {/* Services */}
          <div className="px-5 py-4 border-b border-neutral-100">
            <p className="text-xs text-neutral-400 uppercase tracking-wider font-medium mb-2.5">Services</p>
            <ul className="space-y-1.5">
              {appt.services.map((s, i) => (
                <li key={i} className="text-sm text-neutral-700 flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${color.solid}`} />
                  {s}
                </li>
              ))}
            </ul>
          </div>

          {/* Technician */}
          {appt.staffName && (
            <div className="px-5 py-3 border-b border-neutral-100 flex items-center justify-between">
              <span className="text-xs text-neutral-400 uppercase tracking-wider font-medium">Technician</span>
              <span className="text-sm text-neutral-700 font-medium">{appt.staffName}</span>
            </div>
          )}

          {/* Total */}
          <div className="px-5 py-3 border-b border-neutral-100 flex items-center justify-between">
            <span className="text-xs text-neutral-400 uppercase tracking-wider font-medium">Total</span>
            <span className="text-base font-bold text-neutral-900">{formatCurrency(appt.totalPrice)}</span>
          </div>
        </div>

        {/* Action buttons */}
        {next.length > 0 && (
          <div className="p-4 border-t border-neutral-100 space-y-2 flex-shrink-0">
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
                {status === "CHECKED_IN" ? "Mark Arrived" : STATUS_LABELS[status]}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Staff Toggle Dropdown ────────────────────────────────────────────────────

function StaffToggle({
  staff,
  visibleIds,
  onToggle,
}: {
  staff: StaffMember[];
  visibleIds: Set<string>;
  onToggle: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 hover:bg-neutral-50 transition-colors"
      >
        <User className="w-3.5 h-3.5 text-neutral-400" />
        <span className="text-neutral-600">Team ({visibleIds.size})</span>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute top-full left-0 mt-1 w-52 bg-white rounded-xl border border-neutral-200 shadow-lg z-50 py-1.5 max-h-64 overflow-y-auto">
            <button
              onClick={() => {
                const allVisible = staff.every((s) => visibleIds.has(s.id));
                staff.forEach((s) => {
                  if (allVisible) { if (visibleIds.has(s.id)) onToggle(s.id); }
                  else { if (!visibleIds.has(s.id)) onToggle(s.id); }
                });
              }}
              className="w-full text-left px-3 py-1.5 text-xs font-medium text-neutral-500 hover:bg-neutral-50"
            >
              {staff.every((s) => visibleIds.has(s.id)) ? "Deselect all" : "Select all"}
            </button>
            <div className="border-t border-neutral-100 my-1" />
            {staff.map((s, i) => (
              <button
                key={s.id}
                onClick={() => onToggle(s.id)}
                className="w-full text-left px-3 py-1.5 flex items-center gap-2.5 hover:bg-neutral-50 transition-colors"
              >
                <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                  visibleIds.has(s.id) ? `${STAFF_COLORS[i % STAFF_COLORS.length].solid} border-transparent` : "border-neutral-300"
                }`}>
                  {visibleIds.has(s.id) && <Check className="w-3 h-3 text-white" />}
                </div>
                <span className="text-xs text-neutral-700">{s.name}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Filters Panel ────────────────────────────────────────────────────────────

function FiltersPanel({
  statusFilter,
  onStatusToggle,
  onClose,
}: {
  statusFilter: Set<string>;
  onStatusToggle: (s: string) => void;
  onClose: () => void;
}) {
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute top-full right-0 mt-1 w-56 bg-white rounded-xl border border-neutral-200 shadow-lg z-50 p-3">
        <p className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold mb-2">Appointment Status</p>
        <div className="space-y-1">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              onClick={() => onStatusToggle(s)}
              className="w-full text-left px-2.5 py-1.5 flex items-center gap-2 rounded-lg hover:bg-neutral-50 transition-colors"
            >
              <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center ${
                statusFilter.has(s) ? "bg-neutral-900 border-neutral-900" : "border-neutral-300"
              }`}>
                {statusFilter.has(s) && <Check className="w-2.5 h-2.5 text-white" />}
              </div>
              <span className={`inline-block w-2 h-2 rounded-full ${STATUS_BLOCK_COLORS[s].solid}`} />
              <span className="text-xs text-neutral-600">{STATUS_LABELS[s]}</span>
            </button>
          ))}
        </div>
        <div className="border-t border-neutral-100 mt-2 pt-2">
          <button
            onClick={() => STATUS_FILTERS.forEach((s) => { if (!statusFilter.has(s)) onStatusToggle(s); })}
            className="text-xs text-rose-500 font-medium hover:underline"
          >
            Reset filters
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Main Calendar ────────────────────────────────────────────────────────────

export function StaffCalendar({ stores, defaultStoreId }: StaffCalendarProps) {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [storeId, setStoreId] = useState(defaultStoreId ?? stores[0]?.id ?? "");
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [appointments, setAppointments] = useState<AppointmentBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AppointmentBlock | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("day");
  const [colorMode, setColorMode] = useState<ColorMode>("staff");
  const [zoomIdx, setZoomIdx] = useState(2); // default 60px
  const [visibleStaff, setVisibleStaff] = useState<Set<string>>(new Set());
  const [statusFilter, setStatusFilter] = useState<Set<string>>(new Set(STATUS_FILTERS));
  const [showFilters, setShowFilters] = useState(false);
  const [quickAction, setQuickAction] = useState<{ staffId: string | null; time: string; top: number; left: number } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [currentTimePx, setCurrentTimePx] = useState<number | null>(null);

  const slotHeight = ZOOM_LEVELS[zoomIdx];
  const dateStr = format(selectedDate, "yyyy-MM-dd");

  // Fetch staff
  useEffect(() => {
    if (!storeId) return;
    fetch(`/api/admin/staff?storeId=${storeId}`)
      .then((r) => r.json())
      .then((data: StaffMember[]) => {
        setStaff(data);
        setVisibleStaff(new Set(data.map((s) => s.id)));
      })
      .catch(() => setStaff([]));
  }, [storeId]);

  // Fetch appointments (for day view, fetch single day; for 3day/week, fetch range)
  useEffect(() => {
    if (!storeId) return;
    setLoading(true);

    const days = viewMode === "day" ? 1 : viewMode === "3day" ? 3 : 7;
    const start = viewMode === "week" ? startOfWeek(selectedDate, { weekStartsOn: 1 }) : selectedDate;
    const fetches = Array.from({ length: days }, (_, i) => {
      const d = format(addDays(start, i), "yyyy-MM-dd");
      return fetch(`/api/admin/appointments?storeId=${storeId}&date=${d}`).then((r) => r.json());
    });

    Promise.all(fetches)
      .then((results) => {
        setAppointments(results.flat().filter(Array.isArray(results[0]) ? Boolean : () => true));
        setLoading(false);
      })
      .catch(() => { setAppointments([]); setLoading(false); });
  }, [storeId, dateStr, viewMode]);

  // Current time indicator
  useEffect(() => {
    const update = () => setCurrentTimePx(currentTimeOffset(slotHeight));
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, [slotHeight]);

  // Scroll to ~9am on mount
  useEffect(() => {
    if (gridRef.current) {
      gridRef.current.scrollTop = slotHeight * 2;
    }
  }, []);

  async function handleStatusChange(id: string, status: string) {
    await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    setSelected((prev) => prev?.id === id ? { ...prev, status } : prev);
  }

  function toggleStaff(id: string) {
    setVisibleStaff((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleStatus(s: string) {
    setStatusFilter((prev) => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s); else next.add(s);
      return next;
    });
  }

  // Navigate
  function prev() {
    if (viewMode === "day") setSelectedDate((d) => subDays(d, 1));
    else if (viewMode === "3day") setSelectedDate((d) => subDays(d, 3));
    else setSelectedDate((d) => subWeeks(d, 1));
  }
  function next() {
    if (viewMode === "day") setSelectedDate((d) => addDays(d, 1));
    else if (viewMode === "3day") setSelectedDate((d) => addDays(d, 3));
    else setSelectedDate((d) => addWeeks(d, 1));
  }

  // Map staffId → color index
  const staffColorMap: Record<string, number> = {};
  staff.forEach((s, i) => { staffColorMap[s.id] = i % STAFF_COLORS.length; });

  // Filter appointments
  const filteredAppts = appointments.filter((a) => statusFilter.has(a.status));

  // Build columns for visible staff
  const visibleStaffList = staff.filter((s) => visibleStaff.has(s.id));
  const unassignedAppts = filteredAppts.filter((a) => !a.staffId);
  const columns = [
    ...visibleStaffList.map((s) => ({
      staff: s,
      appts: filteredAppts.filter((a) => a.staffId === s.id),
      colorIdx: staffColorMap[s.id] ?? 0,
    })),
    ...(unassignedAppts.length > 0 ? [{ staff: null as StaffMember | null, appts: unassignedAppts, colorIdx: 7 }] : []),
  ];

  // Time labels
  const timeLabels: string[] = [];
  for (let h = HOUR_START; h < HOUR_END; h++) {
    timeLabels.push(`${h === 12 ? 12 : h % 12}${h < 12 ? "am" : "pm"}`);
    timeLabels.push("");
  }
  const totalHeight = (HOUR_END - HOUR_START) * 2 * slotHeight;

  // Get color for an appointment block
  function getBlockColor(appt: AppointmentBlock, colColorIdx: number) {
    if (appt.status === "COMPLETED") return STATUS_BLOCK_COLORS.COMPLETED;
    if (appt.status === "NO_SHOW") return STATUS_BLOCK_COLORS.NO_SHOW;
    if (appt.status === "CANCELLED") return STATUS_BLOCK_COLORS.CANCELLED;
    if (colorMode === "status") return STATUS_BLOCK_COLORS[appt.status] ?? STATUS_BLOCK_COLORS.PENDING;
    return STAFF_COLORS[colColorIdx];
  }

  const activeFilterCount = STATUS_FILTERS.length - statusFilter.size;

  return (
    <div className="flex flex-col h-full bg-white">
      {/* ── Toolbar ─────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-neutral-100 flex-shrink-0 flex-wrap">
        {/* Navigation */}
        <button
          onClick={() => setSelectedDate(new Date())}
          className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
            isToday(selectedDate) ? "bg-neutral-900 text-white border-neutral-900" : "border-neutral-200 hover:bg-neutral-50"
          }`}
        >
          Today
        </button>
        <div className="flex items-center">
          <button onClick={prev} className="p-1 rounded-lg hover:bg-neutral-100 transition-colors">
            <ChevronLeft className="w-4 h-4 text-neutral-500" />
          </button>
          <span className="text-sm font-semibold text-neutral-900 min-w-[140px] text-center">
            {viewMode === "week"
              ? `${format(startOfWeek(selectedDate, { weekStartsOn: 1 }), "MMM d")} – ${format(addDays(startOfWeek(selectedDate, { weekStartsOn: 1 }), 6), "MMM d")}`
              : format(selectedDate, "EEE, MMM d")}
          </span>
          <button onClick={next} className="p-1 rounded-lg hover:bg-neutral-100 transition-colors">
            <ChevronRight className="w-4 h-4 text-neutral-500" />
          </button>
        </div>

        {/* Divider */}
        <div className="w-px h-5 bg-neutral-200 mx-1" />

        {/* View mode tabs (Fresha: Day / 3 Days / Week) */}
        <div className="flex bg-neutral-100 rounded-lg p-0.5">
          {(["day", "3day", "week"] as ViewMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                viewMode === mode ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-700"
              }`}
            >
              {mode === "day" ? "Day" : mode === "3day" ? "3 Days" : "Week"}
            </button>
          ))}
        </div>

        <div className="w-px h-5 bg-neutral-200 mx-1" />

        {/* Color mode toggle */}
        <div className="flex bg-neutral-100 rounded-lg p-0.5">
          {(["staff", "status"] as ColorMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setColorMode(mode)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                colorMode === mode ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-700"
              }`}
            >
              {mode === "staff" ? "By Team" : "By Status"}
            </button>
          ))}
        </div>

        <div className="w-px h-5 bg-neutral-200 mx-1" />

        {/* Team toggle */}
        <StaffToggle staff={staff} visibleIds={visibleStaff} onToggle={toggleStaff} />

        {/* Store selector */}
        <select
          value={storeId}
          onChange={(e) => setStoreId(e.target.value)}
          className="px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-rose-400"
        >
          {stores.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        <div className="flex-1" />

        {/* Zoom */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setZoomIdx((i) => Math.max(0, i - 1))}
            disabled={zoomIdx === 0}
            className="p-1 rounded hover:bg-neutral-100 disabled:opacity-30 transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5 text-neutral-500" />
          </button>
          <div className="w-12 h-1 bg-neutral-200 rounded-full relative">
            <div
              className="absolute top-0 left-0 h-1 bg-neutral-400 rounded-full transition-all"
              style={{ width: `${((zoomIdx) / (ZOOM_LEVELS.length - 1)) * 100}%` }}
            />
          </div>
          <button
            onClick={() => setZoomIdx((i) => Math.min(ZOOM_LEVELS.length - 1, i + 1))}
            disabled={zoomIdx === ZOOM_LEVELS.length - 1}
            className="p-1 rounded hover:bg-neutral-100 disabled:opacity-30 transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5 text-neutral-500" />
          </button>
        </div>

        {/* Filters */}
        <div className="relative">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border transition-colors ${
              activeFilterCount > 0 ? "border-rose-300 bg-rose-50 text-rose-600" : "border-neutral-200 hover:bg-neutral-50 text-neutral-600"
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            Filters{activeFilterCount > 0 && ` (${activeFilterCount})`}
          </button>
          {showFilters && (
            <FiltersPanel
              statusFilter={statusFilter}
              onStatusToggle={toggleStatus}
              onClose={() => setShowFilters(false)}
            />
          )}
        </div>

        {/* Count + Add */}
        <span className="text-xs text-neutral-400">
          {filteredAppts.filter((a) => !["CANCELLED", "NO_SHOW"].includes(a.status)).length} appts
        </span>
        <button className="flex items-center gap-1 bg-rose-500 text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-rose-600 transition-colors">
          + Add
        </button>
      </div>

      {/* ── Staff Headers ────────────────────────────────────────── */}
      <div className="flex flex-shrink-0 border-b border-neutral-100 bg-neutral-50/50">
        <div style={{ width: TIME_COL_WIDTH, minWidth: TIME_COL_WIDTH }} />
        <div className="flex flex-1 divide-x divide-neutral-100 overflow-x-auto">
          {columns.length === 0 ? (
            <div className="flex-1 px-4 py-3 text-sm text-neutral-400">No staff selected</div>
          ) : (
            columns.map(({ staff: s, colorIdx, appts }, i) => (
              <div key={i} className="flex-1 min-w-[120px] flex flex-col items-center py-2.5 gap-1.5">
                {s ? (
                  s.avatarUrl ? (
                    <img src={s.avatarUrl} alt={s.name} className="w-9 h-9 rounded-full object-cover ring-2 ring-white shadow" />
                  ) : (
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold ${STAFF_COLORS[colorIdx].bg} ${STAFF_COLORS[colorIdx].text}`}>
                      {s.name.charAt(0)}
                    </div>
                  )
                ) : (
                  <div className="w-9 h-9 rounded-full bg-neutral-100 flex items-center justify-center">
                    <User className="w-4 h-4 text-neutral-400" />
                  </div>
                )}
                <p className="text-[11px] font-medium text-neutral-700 text-center leading-tight">{s?.name ?? "Unassigned"}</p>
                <p className="text-[10px] text-neutral-400">{appts.length} appts</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── Calendar Grid ────────────────────────────────────────── */}
      <div ref={gridRef} className="flex-1 overflow-auto">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-neutral-400 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-neutral-300 border-t-rose-400 rounded-full animate-spin" />
              Loading schedule...
            </div>
          </div>
        ) : (
          <div className="flex">
            {/* Time axis */}
            <div style={{ width: TIME_COL_WIDTH, minWidth: TIME_COL_WIDTH, height: totalHeight }} className="relative flex-shrink-0 border-r border-neutral-100">
              {timeLabels.map((label, i) => (
                <div key={i} style={{ top: i * slotHeight, height: slotHeight }} className="absolute w-full flex items-start justify-end pr-2 pt-0.5">
                  {label && <span className="text-[10px] text-neutral-400 font-medium">{label}</span>}
                </div>
              ))}
            </div>

            {/* Staff columns */}
            <div className="flex flex-1 divide-x divide-neutral-100">
              {columns.map(({ staff: s, appts, colorIdx }, colIdx) => (
                <div
                  key={colIdx}
                  className="flex-1 min-w-[120px] relative cursor-pointer"
                  style={{ height: totalHeight }}
                  onClick={(e) => {
                    // Quick action: click empty slot to create appointment
                    const rect = e.currentTarget.getBoundingClientRect();
                    const y = e.clientY - rect.top + (gridRef.current?.scrollTop ?? 0);
                    const slotIdx = Math.floor(y / slotHeight);
                    const totalMin = HOUR_START * 60 + slotIdx * 30;
                    const h = Math.floor(totalMin / 60);
                    const m = totalMin % 60;
                    const timeStr = `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
                    setQuickAction({
                      staffId: s?.id ?? null,
                      time: timeStr,
                      top: e.clientY,
                      left: e.clientX,
                    });
                  }}
                >
                  {/* Grid lines */}
                  {Array.from({ length: (HOUR_END - HOUR_START) * 2 }).map((_, i) => (
                    <div
                      key={i}
                      style={{ top: i * slotHeight, height: slotHeight }}
                      className={`absolute inset-x-0 ${i % 2 === 0 ? "border-t border-neutral-100" : "border-t border-neutral-50/70"}`}
                    />
                  ))}

                  {/* Current time line (Fresha red line) */}
                  {isToday(selectedDate) && currentTimePx !== null && (
                    <div className="absolute inset-x-0 z-10 pointer-events-none" style={{ top: currentTimePx }}>
                      <div className="flex items-center">
                        <div className="w-2 h-2 rounded-full bg-rose-500 -ml-1" />
                        <div className="flex-1 h-[2px] bg-rose-500" />
                      </div>
                    </div>
                  )}

                  {/* Appointment blocks */}
                  {appts.map((appt) => {
                    const topPx = timeToSlotOffset(appt.startTime, slotHeight);
                    const heightPx = durationToPx(appt.startTime, appt.endTime, slotHeight);
                    const color = getBlockColor(appt, colorIdx);
                    const isMuted = ["CANCELLED", "NO_SHOW", "COMPLETED"].includes(appt.status);

                    return (
                      <button
                        key={appt.id}
                        onClick={(e) => { e.stopPropagation(); setSelected(appt); }}
                        style={{ top: topPx, height: heightPx, left: 3, right: 3 }}
                        className={`absolute rounded-lg text-left overflow-hidden transition-all hover:brightness-[0.97] hover:shadow-md ${color.bg} border ${color.border} ${isMuted ? "opacity-60" : ""}`}
                      >
                        <div className={`h-1 ${color.solid}`} />
                        <div className="px-2 py-1">
                          <p className={`text-[10px] font-medium leading-tight truncate ${color.text}`}>
                            {format(new Date(appt.startTime), "h:mm")} – {format(new Date(appt.endTime), "h:mm")}
                          </p>
                          {heightPx > 48 && (
                            <p className={`text-[11px] font-semibold mt-0.5 truncate ${color.text}`}>
                              {appt.customerName}
                            </p>
                          )}
                          {heightPx > 68 && (
                            <p className={`text-[10px] truncate opacity-60 ${color.text}`}>
                              {appt.services[0]}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Quick Action Popup (Fresha: click empty slot) ──────── */}
      {quickAction && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setQuickAction(null)} />
          <div
            className="fixed z-50 bg-white rounded-xl border border-neutral-200 shadow-xl p-1 min-w-[160px]"
            style={{ top: Math.min(quickAction.top, window.innerHeight - 120), left: Math.min(quickAction.left, window.innerWidth - 180) }}
          >
            <p className="px-3 py-1.5 text-[10px] text-neutral-400 font-medium uppercase tracking-wider">
              {quickAction.time} {quickAction.staffId ? `· ${staff.find((s) => s.id === quickAction.staffId)?.name}` : ""}
            </p>
            <button
              onClick={() => { setQuickAction(null); /* TODO: open new appointment form */ }}
              className="w-full text-left px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-50 rounded-lg transition-colors flex items-center gap-2"
            >
              <span className="w-5 h-5 rounded bg-rose-100 flex items-center justify-center text-rose-500 text-xs">+</span>
              New appointment
            </button>
            <button
              onClick={() => setQuickAction(null)}
              className="w-full text-left px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-50 rounded-lg transition-colors flex items-center gap-2"
            >
              <span className="w-5 h-5 rounded bg-neutral-100 flex items-center justify-center text-neutral-500 text-xs">—</span>
              Block time
            </button>
          </div>
        </>
      )}

      {/* ── Detail Drawer ────────────────────────────────────────── */}
      {selected && (
        <AppointmentDrawer
          appt={selected}
          color={getBlockColor(selected, staffColorMap[selected.staffId ?? ""] ?? 7)}
          onClose={() => setSelected(null)}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  );
}
