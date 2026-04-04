"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatCurrency, formatDuration } from "@/lib/utils";
import { Check, ChevronRight, User, Sparkles, Plus, Minus } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type ServiceAddon = { id: string; name: string; durationMin: number; price: string | number };
type Service = {
  id: string; name: string; category: string; description: string | null;
  durationMin: number; price: string | number; memberPrice: string | number | null;
  addons: ServiceAddon[];
};
type Staff = { staffId: string; staffName: string; avatarUrl: string | null };
type TimeSlot = { time: string; staffOptions: Staff[] };
type StoreInfo = { id: string; name: string; slug: string; timezone: string; phone: string };
interface BookingWizardProps { store: StoreInfo; services: Service[] }

type SelectedAddon = { addonId: string; price: number; duration: number };
type SelectedService = { serviceId: string; price: number; duration: number; addons: SelectedAddon[] };
interface BookingState {
  selectedServices: SelectedService[];
  styleNote: string;
  date: string; time: string; staffId: string | null; staffName: string;
  customerName: string; customerEmail: string; customerPhone: string;
}

// ─── Category Config ───────────────────────────────────────────────────────────

const CATEGORIES = [
  { key: "ALL", label: "全部服务" },
  { key: "MANICURE", label: "手部美甲" },
  { key: "PEDICURE", label: "足部护理" },
  { key: "NAIL_ART", label: "美甲艺术" },
  { key: "REMOVAL", label: "卸除修复" },
];

const SERVICE_ICONS: Record<string, string> = {
  MANICURE: "💅", PEDICURE: "🦶", NAIL_ART: "🎨", REMOVAL: "✨", OTHER: "💎",
};

const STEPS = [
  { num: "01", label: "选择服务" },
  { num: "02", label: "选择时间" },
  { num: "03", label: "选择技师" },
  { num: "04", label: "填写信息" },
  { num: "05", label: "预约成功" },
];

// ─── Step Indicator ───────────────────────────────────────────────────────────

function StepBar({ current }: { current: number }) {
  return (
    <div className="flex items-start justify-center gap-0 mb-12">
      {STEPS.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={s.num} className="flex items-start">
            {/* Step node */}
            <div className="flex flex-col items-center gap-2 w-28">
              <div className={`w-3 h-3 rounded-full border-2 transition-all ${
                done ? "bg-rose-500 border-rose-500" :
                active ? "bg-rose-500 border-rose-500 ring-4 ring-rose-100" :
                "bg-white border-neutral-300"
              }`} />
              <span className={`text-xs text-center leading-tight ${
                active ? "text-rose-500 font-medium" : done ? "text-neutral-400" : "text-neutral-300"
              }`}>
                <span className="block">{s.num}</span>
                <span className="block">{s.label}</span>
              </span>
            </div>
            {/* Connector */}
            {i < STEPS.length - 1 && (
              <div className={`w-16 h-px mt-1.5 transition-colors ${done ? "bg-rose-400" : "bg-neutral-200"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Service Card ─────────────────────────────────────────────────────────────

function ServiceCard({
  svc, selected, onToggle, onAddonToggle, selectedAddons,
}: {
  svc: Service;
  selected: boolean;
  onToggle: () => void;
  onAddonToggle: (addon: ServiceAddon) => void;
  selectedAddons: string[];
}) {
  return (
    <div className="flex flex-col">
      <button
        onClick={onToggle}
        className={`relative group text-left bg-white rounded-2xl border transition-all duration-200 overflow-hidden ${
          selected
            ? "border-rose-300 shadow-[0_0_0_3px_rgb(253,164,175,0.3)]"
            : "border-neutral-100 hover:border-neutral-200 hover:shadow-md"
        }`}
      >
        {/* Selected check */}
        {selected && (
          <div className="absolute top-3 right-3 w-5 h-5 bg-rose-500 rounded-full flex items-center justify-center z-10">
            <Check className="w-3 h-3 text-white" strokeWidth={3} />
          </div>
        )}

        {/* Image area */}
        <div className={`h-36 flex items-center justify-center transition-colors ${
          selected ? "bg-rose-50" : "bg-neutral-50 group-hover:bg-neutral-100/70"
        }`}>
          <span className="text-5xl select-none">{SERVICE_ICONS[svc.category] ?? "💎"}</span>
        </div>

        {/* Info */}
        <div className="p-4">
          <p className="text-sm font-medium text-neutral-900 leading-snug">{svc.name}</p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-neutral-400">{formatDuration(svc.durationMin)}</span>
            <span className="text-sm font-semibold text-neutral-900">{formatCurrency(svc.price)}</span>
          </div>
          {svc.memberPrice && (
            <p className="text-xs text-rose-500 mt-1">会员价 {formatCurrency(svc.memberPrice)}</p>
          )}
        </div>
      </button>

      {/* Add-ons */}
      {selected && svc.addons.length > 0 && (
        <div className="mt-2 bg-white rounded-xl border border-neutral-100 p-3 space-y-1.5">
          <p className="text-xs text-neutral-400 font-medium uppercase tracking-wider mb-2">附加工艺</p>
          {svc.addons.map((addon) => {
            const on = selectedAddons.includes(addon.id);
            return (
              <button
                key={addon.id}
                onClick={() => onAddonToggle(addon)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all ${
                  on ? "bg-rose-50 text-rose-700" : "bg-neutral-50 text-neutral-600 hover:bg-neutral-100"
                }`}
              >
                <span className="flex items-center gap-2">
                  {on ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  <Sparkles className="w-3.5 h-3.5 opacity-60" />
                  {addon.name}
                </span>
                <span className="text-xs opacity-70">+{formatCurrency(addon.price)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function BookingWizard({ store, services }: BookingWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const [booking, setBooking] = useState<BookingState>({
    selectedServices: [], styleNote: "",
    date: "", time: "", staffId: null, staffName: "",
    customerName: "", customerEmail: "", customerPhone: "",
  });

  // ── Derived ──────────────────────────────────────────────────────────────
  const totalDuration = booking.selectedServices.reduce(
    (s, sv) => s + sv.duration + sv.addons.reduce((a, ad) => a + ad.duration, 0), 0
  );
  const totalPrice = booking.selectedServices.reduce(
    (s, sv) => s + sv.price + sv.addons.reduce((a, ad) => a + ad.price, 0), 0
  );
  const filteredServices =
    categoryFilter === "ALL" ? services : services.filter((s) => s.category === categoryFilter);
  const selectedSlot = slots.find((s) => s.time === booking.time);

  // ── Handlers ─────────────────────────────────────────────────────────────
  function toggleService(svc: Service) {
    const exists = booking.selectedServices.find((s) => s.serviceId === svc.id);
    setBooking((b) => ({
      ...b,
      selectedServices: exists
        ? b.selectedServices.filter((s) => s.serviceId !== svc.id)
        : [...b.selectedServices, { serviceId: svc.id, price: Number(svc.price), duration: svc.durationMin, addons: [] }],
    }));
  }

  function toggleAddon(serviceId: string, addon: ServiceAddon) {
    setBooking((b) => ({
      ...b,
      selectedServices: b.selectedServices.map((s) => {
        if (s.serviceId !== serviceId) return s;
        const exists = s.addons.find((a) => a.addonId === addon.id);
        return exists
          ? { ...s, addons: s.addons.filter((a) => a.addonId !== addon.id) }
          : { ...s, addons: [...s.addons, { addonId: addon.id, price: Number(addon.price), duration: addon.durationMin }] };
      }),
    }));
  }

  async function fetchSlots(date: string) {
    if (!date || totalDuration === 0) return;
    setSlotsLoading(true);
    try {
      const res = await fetch(`/api/availability?storeId=${store.id}&date=${date}&totalMinutes=${totalDuration}`);
      setSlots(await res.json());
    } catch { setSlots([]); }
    finally { setSlotsLoading(false); }
  }

  async function handleSubmit() {
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeId: store.id,
          staffId: booking.staffId ?? undefined,
          date: booking.date, time: booking.time,
          services: booking.selectedServices.map((s) => ({
            serviceId: s.serviceId, priceSnapshot: s.price, durationSnapshot: s.duration,
            addons: s.addons.map((a) => ({ addonId: a.addonId, priceSnapshot: a.price, durationSnapshot: a.duration })),
          })),
          notes: booking.styleNote || undefined,
          customerName: booking.customerName,
          customerEmail: booking.customerEmail,
          customerPhone: booking.customerPhone || undefined,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error?.[0]?.message ?? "预约失败，请重试");
      const { appointmentId } = await res.json();
      router.push(`/${store.slug}/confirm?id=${appointmentId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "发生错误");
      setLoading(false);
    }
  }

  // ── Can proceed checks ────────────────────────────────────────────────────
  const canNext = [
    booking.selectedServices.length > 0,
    !!(booking.date && booking.time),
    true, // technician optional
    !!(booking.customerName && booking.customerEmail),
  ];

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#F5F5F7]">
      <div className="max-w-5xl mx-auto px-6 py-16">

        {/* Step Bar */}
        <StepBar current={step} />

        {/* ── Step 0: Select Service ─────────────────────────────────────── */}
        {step === 0 && (
          <div>
            {/* Category filter */}
            <div className="bg-white rounded-2xl border border-neutral-100 px-6 py-4 mb-8">
              <div className="flex items-center gap-1">
                <span className="text-xs text-neutral-400 w-16 flex-shrink-0">服务类别</span>
                <div className="flex flex-wrap gap-x-6 gap-y-1">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.key}
                      onClick={() => setCategoryFilter(cat.key)}
                      className={`text-sm py-1 border-b-2 transition-all ${
                        categoryFilter === cat.key
                          ? "text-rose-500 border-rose-500 font-medium"
                          : "text-neutral-500 border-transparent hover:text-neutral-900"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Style note */}
            <div className="bg-white rounded-2xl border border-neutral-100 px-6 py-4 mb-8 flex items-center gap-4">
              <span className="text-xs text-neutral-400 w-16 flex-shrink-0">风格备注</span>
              <input
                className="flex-1 text-sm text-neutral-700 placeholder:text-neutral-300 focus:outline-none bg-transparent"
                placeholder="描述想要的风格、颜色或设计（可选）..."
                value={booking.styleNote}
                onChange={(e) => setBooking((b) => ({ ...b, styleNote: e.target.value }))}
              />
            </div>

            {/* Service grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              {filteredServices.map((svc) => {
                const sel = booking.selectedServices.find((s) => s.serviceId === svc.id);
                return (
                  <ServiceCard
                    key={svc.id}
                    svc={svc}
                    selected={!!sel}
                    onToggle={() => toggleService(svc)}
                    onAddonToggle={(addon) => toggleAddon(svc.id, addon)}
                    selectedAddons={sel?.addons.map((a) => a.addonId) ?? []}
                  />
                );
              })}
            </div>

            {filteredServices.length === 0 && (
              <div className="text-center py-20 text-neutral-300">
                <p className="text-4xl mb-4">💅</p>
                <p className="text-sm">该类别暂无服务</p>
              </div>
            )}
          </div>
        )}

        {/* ── Step 1: Date & Time ────────────────────────────────────────── */}
        {step === 1 && (
          <div className="max-w-lg mx-auto">
            <div className="bg-white rounded-3xl border border-neutral-100 p-8">
              <h2 className="text-xl font-semibold text-neutral-900 mb-1">选择日期</h2>
              <p className="text-sm text-neutral-400 mb-6">
                服务总时长 · <span className="font-medium text-neutral-600">{formatDuration(totalDuration)}</span>
              </p>
              <input
                type="date"
                value={booking.date}
                min={new Date().toISOString().split("T")[0]}
                onChange={(e) => {
                  const d = e.target.value;
                  setBooking((b) => ({ ...b, date: d, time: "", staffId: null }));
                  fetchSlots(d);
                }}
                className="w-full text-sm rounded-xl border border-neutral-200 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-rose-400 mb-8"
              />

              {booking.date && (
                <>
                  <h2 className="text-xl font-semibold text-neutral-900 mb-1">选择时间</h2>
                  <p className="text-sm text-neutral-400 mb-6">{booking.date} 可用时段</p>
                  {slotsLoading ? (
                    <div className="grid grid-cols-4 gap-2">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <div key={i} className="h-11 rounded-xl bg-neutral-100 animate-pulse" />
                      ))}
                    </div>
                  ) : slots.length === 0 ? (
                    <div className="py-12 text-center text-neutral-300">
                      <p className="text-3xl mb-3">🗓️</p>
                      <p className="text-sm">当日暂无空档</p>
                      <p className="text-xs mt-1">请选择其他日期，或致电 {store.phone}</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2">
                      {slots.map((slot) => (
                        <button
                          key={slot.time}
                          onClick={() => setBooking((b) => ({ ...b, time: slot.time, staffId: null }))}
                          className={`py-2.5 rounded-xl text-sm font-medium transition-all ${
                            booking.time === slot.time
                              ? "bg-rose-500 text-white shadow-md shadow-rose-200"
                              : "bg-neutral-50 text-neutral-700 hover:bg-neutral-100 border border-neutral-100"
                          }`}
                        >
                          {slot.time}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* ── Step 2: Technician ────────────────────────────────────────── */}
        {step === 2 && (
          <div className="max-w-lg mx-auto">
            <div className="bg-white rounded-3xl border border-neutral-100 p-8">
              <h2 className="text-xl font-semibold text-neutral-900 mb-1">选择技师</h2>
              <p className="text-sm text-neutral-400 mb-6">
                {booking.date} · {booking.time} 可接单技师
              </p>
              <div className="space-y-2">
                {/* Any */}
                <button
                  onClick={() => setBooking((b) => ({ ...b, staffId: null, staffName: "随机分配" }))}
                  className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all ${
                    booking.staffId === null
                      ? "border-rose-400 bg-rose-50/50"
                      : "border-neutral-100 hover:border-neutral-200"
                  }`}
                >
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-rose-100 to-rose-200 flex items-center justify-center">
                    <User className="w-5 h-5 text-rose-500" />
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-neutral-900 text-sm">随机分配</p>
                    <p className="text-xs text-neutral-400">系统为您安排最优技师</p>
                  </div>
                  {booking.staffId === null && (
                    <div className="ml-auto w-5 h-5 bg-rose-500 rounded-full flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" strokeWidth={3} />
                    </div>
                  )}
                </button>

                {(selectedSlot?.staffOptions ?? []).map((staff) => (
                  <button
                    key={staff.staffId}
                    onClick={() => setBooking((b) => ({ ...b, staffId: staff.staffId, staffName: staff.staffName }))}
                    className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all ${
                      booking.staffId === staff.staffId
                        ? "border-rose-400 bg-rose-50/50"
                        : "border-neutral-100 hover:border-neutral-200"
                    }`}
                  >
                    {staff.avatarUrl ? (
                      <img src={staff.avatarUrl} alt={staff.staffName} className="w-12 h-12 rounded-full object-cover" />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-neutral-100 to-neutral-200 flex items-center justify-center text-lg font-semibold text-neutral-500">
                        {staff.staffName.charAt(0)}
                      </div>
                    )}
                    <p className="font-medium text-neutral-900 text-sm">{staff.staffName}</p>
                    {booking.staffId === staff.staffId && (
                      <div className="ml-auto w-5 h-5 bg-rose-500 rounded-full flex items-center justify-center">
                        <Check className="w-3 h-3 text-white" strokeWidth={3} />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Step 3: Customer Info ─────────────────────────────────────── */}
        {step === 3 && (
          <div className="max-w-lg mx-auto">
            <div className="bg-white rounded-3xl border border-neutral-100 p-8">
              <h2 className="text-xl font-semibold text-neutral-900 mb-1">填写信息</h2>
              <p className="text-sm text-neutral-400 mb-8">确认将发送至您的邮箱</p>
              <div className="space-y-5">
                {[
                  { label: "姓名", key: "customerName", type: "text", placeholder: "请输入您的姓名", required: true },
                  { label: "电子邮件", key: "customerEmail", type: "email", placeholder: "example@email.com", required: true },
                  { label: "手机号码", key: "customerPhone", type: "tel", placeholder: "+1 (555) 000-0000", required: false },
                ].map(({ label, key, type, placeholder, required }) => (
                  <div key={key}>
                    <label className="text-xs text-neutral-400 font-medium tracking-wider uppercase block mb-2">
                      {label} {required && <span className="text-rose-400">*</span>}
                    </label>
                    <input
                      type={type}
                      placeholder={placeholder}
                      value={(booking as any)[key]}
                      onChange={(e) => setBooking((b) => ({ ...b, [key]: e.target.value }))}
                      className="w-full text-sm rounded-xl border border-neutral-200 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-rose-400 placeholder:text-neutral-300"
                    />
                  </div>
                ))}
                <p className="text-xs text-neutral-300 leading-relaxed">
                  提交即代表您同意通过电子邮件和短信接收预约提醒通知。
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── Step 4: Confirm ───────────────────────────────────────────── */}
        {step === 4 && (
          <div className="max-w-lg mx-auto">
            <div className="bg-white rounded-3xl border border-neutral-100 p-8 mb-4">
              <h2 className="text-xl font-semibold text-neutral-900 mb-6">确认预约信息</h2>

              <div className="space-y-4 text-sm">
                {[
                  { label: "门店", value: store.name },
                  { label: "日期时间", value: `${booking.date}  ${booking.time}` },
                  { label: "技师", value: booking.staffName || "随机分配" },
                  { label: "联系人", value: `${booking.customerName}  ·  ${booking.customerEmail}` },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-start justify-between py-3 border-b border-neutral-50 last:border-0">
                    <span className="text-neutral-400 w-20 flex-shrink-0">{label}</span>
                    <span className="text-neutral-900 font-medium text-right">{value}</span>
                  </div>
                ))}

                {/* Services */}
                <div className="pt-3">
                  <p className="text-neutral-400 mb-3">服务明细</p>
                  <div className="space-y-2">
                    {booking.selectedServices.map((s) => {
                      const info = services.find((sv) => sv.id === s.serviceId);
                      return (
                        <div key={s.serviceId}>
                          <div className="flex justify-between">
                            <span className="text-neutral-900">{info?.name}</span>
                            <span className="font-medium">{formatCurrency(s.price)}</span>
                          </div>
                          {s.addons.map((a) => {
                            const ai = info?.addons.find((ad) => ad.id === a.addonId);
                            return (
                              <div key={a.addonId} className="flex justify-between text-neutral-400 text-xs ml-3 mt-0.5">
                                <span>＋ {ai?.name}</span>
                                <span>+{formatCurrency(a.price)}</span>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between mt-4 pt-4 border-t border-neutral-100">
                    <span className="font-semibold text-neutral-900">合计</span>
                    <span className="text-xl font-bold text-rose-500">{formatCurrency(totalPrice)}</span>
                  </div>
                </div>
              </div>
            </div>

            {booking.styleNote && (
              <div className="bg-neutral-50 rounded-2xl px-6 py-4 text-sm text-neutral-500 mb-4">
                风格备注：{booking.styleNote}
              </div>
            )}

            {error && (
              <div className="bg-red-50 text-red-500 rounded-2xl px-6 py-4 text-sm mb-4">{error}</div>
            )}
          </div>
        )}

        {/* ── Bottom Bar ────────────────────────────────────────────────── */}
        <div className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-neutral-100">
          <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
            {/* Left: summary or back */}
            <div>
              {step > 0 ? (
                <button
                  onClick={() => setStep((s) => s - 1)}
                  disabled={loading}
                  className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900 transition-colors"
                >
                  ← 上一步
                </button>
              ) : booking.selectedServices.length > 0 ? (
                <div>
                  <p className="text-xs text-neutral-400">
                    已选 {booking.selectedServices.length} 项 · {formatDuration(totalDuration)}
                  </p>
                  <p className="text-base font-bold text-rose-500">{formatCurrency(totalPrice)}</p>
                </div>
              ) : (
                <p className="text-sm text-neutral-300">请从上方选择服务</p>
              )}
            </div>

            {/* Right: next or submit */}
            {step < 4 ? (
              <button
                onClick={() => setStep((s) => s + 1)}
                disabled={!canNext[step]}
                className={`flex items-center gap-2 px-8 py-3 rounded-2xl text-sm font-semibold transition-all ${
                  canNext[step]
                    ? "bg-rose-500 text-white hover:bg-rose-600 shadow-lg shadow-rose-200 active:scale-95"
                    : "bg-neutral-100 text-neutral-300 cursor-not-allowed"
                }`}
              >
                下一步
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center gap-2 px-8 py-3 rounded-2xl text-sm font-semibold bg-rose-500 text-white hover:bg-rose-600 shadow-lg shadow-rose-200 disabled:opacity-50 active:scale-95 transition-all"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    提交中...
                  </span>
                ) : "确认预约"}
              </button>
            )}
          </div>
        </div>

        {/* Bottom bar spacer */}
        <div className="h-24" />
      </div>
    </div>
  );
}
