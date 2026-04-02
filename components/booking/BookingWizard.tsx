"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatCurrency, formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, ChevronLeft, User, Clock, Calendar, Sparkles, Upload } from "lucide-react";

type ServiceAddon = {
  id: string;
  name: string;
  durationMin: number;
  price: string | number;
};

type Service = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  durationMin: number;
  price: string | number;
  memberPrice: string | number | null;
  addons: ServiceAddon[];
};

type Staff = {
  staffId: string;
  staffName: string;
  avatarUrl: string | null;
};

type TimeSlot = {
  time: string;
  staffOptions: Staff[];
};

type StoreInfo = {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  phone: string;
};

interface BookingWizardProps {
  store: StoreInfo;
  services: Service[];
}

type SelectedAddon = { addonId: string; price: number; duration: number };
type SelectedService = { serviceId: string; price: number; duration: number; addons: SelectedAddon[] };

interface BookingState {
  selectedServices: SelectedService[];
  referenceNote: string;
  date: string;
  time: string;
  staffId: string | null;
  staffName: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
}

const STEPS = ["Services", "Date & Time", "Technician", "Your Info", "Confirm"];
const CATEGORY_LABELS: Record<string, string> = {
  MANICURE: "Manicure", PEDICURE: "Pedicure", NAIL_ART: "Nail Art", REMOVAL: "Removal & Repair", OTHER: "Other",
};

function StepIndicator({ currentStep }: { currentStep: number }) {
  return (
    <div className="flex items-center gap-1 mb-8">
      {STEPS.map((label, i) => (
        <div key={label} className="flex items-center gap-1">
          <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-medium transition-all ${
            i < currentStep ? "bg-rose-500 text-white" :
            i === currentStep ? "bg-rose-500 text-white ring-4 ring-rose-100" :
            "bg-neutral-100 text-neutral-400"
          }`}>
            {i < currentStep ? <Check className="w-3.5 h-3.5" /> : i + 1}
          </div>
          <span className={`text-xs hidden sm:block ${i === currentStep ? "text-rose-600 font-medium" : "text-neutral-400"}`}>
            {label}
          </span>
          {i < STEPS.length - 1 && (
            <div className={`w-6 h-px mx-1 ${i < currentStep ? "bg-rose-300" : "bg-neutral-200"}`} />
          )}
        </div>
      ))}
    </div>
  );
}

export function BookingWizard({ store, services }: BookingWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);

  const [booking, setBooking] = useState<BookingState>({
    selectedServices: [],
    referenceNote: "",
    date: "",
    time: "",
    staffId: null,
    staffName: "",
    customerName: "",
    customerEmail: "",
    customerPhone: "",
  });

  const grouped = services.reduce<Record<string, Service[]>>((acc, svc) => {
    (acc[svc.category] = acc[svc.category] || []).push(svc);
    return acc;
  }, {});

  const totalDuration = booking.selectedServices.reduce(
    (sum, s) => sum + s.duration + s.addons.reduce((a, ad) => a + ad.duration, 0),
    0
  );
  const totalPrice = booking.selectedServices.reduce(
    (sum, s) => sum + s.price + s.addons.reduce((a, ad) => a + ad.price, 0),
    0
  );

  function toggleService(svc: Service) {
    const exists = booking.selectedServices.find((s) => s.serviceId === svc.id);
    if (exists) {
      setBooking((b) => ({ ...b, selectedServices: b.selectedServices.filter((s) => s.serviceId !== svc.id) }));
    } else {
      setBooking((b) => ({
        ...b,
        selectedServices: [...b.selectedServices, { serviceId: svc.id, price: Number(svc.price), duration: svc.durationMin, addons: [] }],
      }));
    }
  }

  function toggleAddon(serviceId: string, addon: ServiceAddon) {
    setBooking((b) => ({
      ...b,
      selectedServices: b.selectedServices.map((s) => {
        if (s.serviceId !== serviceId) return s;
        const exists = s.addons.find((a) => a.addonId === addon.id);
        if (exists) return { ...s, addons: s.addons.filter((a) => a.addonId !== addon.id) };
        return { ...s, addons: [...s.addons, { addonId: addon.id, price: Number(addon.price), duration: addon.durationMin }] };
      }),
    }));
  }

  async function fetchSlots(date: string) {
    if (!date || totalDuration === 0) return;
    setSlotsLoading(true);
    try {
      const res = await fetch(
        `/api/availability?storeId=${store.id}&date=${date}&totalMinutes=${totalDuration}`
      );
      const data = await res.json();
      setSlots(data);
    } catch {
      setSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  }

  function selectTimeSlot(slot: TimeSlot) {
    setBooking((b) => ({ ...b, time: slot.time, staffId: null, staffName: "" }));
  }

  function selectStaff(staffId: string | null, staffName: string) {
    setBooking((b) => ({ ...b, staffId, staffName }));
  }

  async function handleSubmit() {
    setLoading(true);
    setError("");
    try {
      const body = {
        storeId: store.id,
        staffId: booking.staffId ?? undefined,
        date: booking.date,
        time: booking.time,
        services: booking.selectedServices.map((s) => ({
          serviceId: s.serviceId,
          priceSnapshot: s.price,
          durationSnapshot: s.duration,
          addons: s.addons.map((a) => ({
            addonId: a.addonId,
            priceSnapshot: a.price,
            durationSnapshot: a.duration,
          })),
        })),
        notes: booking.referenceNote || undefined,
        customerName: booking.customerName,
        customerEmail: booking.customerEmail,
        customerPhone: booking.customerPhone || undefined,
      };

      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.[0]?.message ?? "Booking failed. Please try again.");
      }

      const { appointmentId } = await res.json();
      router.push(`/${store.slug}/confirm?id=${appointmentId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setLoading(false);
    }
  }

  const selectedSlot = slots.find((s) => s.time === booking.time);
  const availableStaff = selectedSlot?.staffOptions ?? [];

  return (
    <div className="max-w-2xl mx-auto">
      <StepIndicator currentStep={step} />

      {/* Step 0 – Services */}
      {step === 0 && (
        <div>
          <h2 className="text-xl font-bold text-neutral-900 mb-1">Select services</h2>
          <p className="text-sm text-neutral-500 mb-6">Choose one or more services. You can add nail art add-ons to any service.</p>

          {Object.entries(grouped).map(([category, svcs]) => (
            <div key={category} className="mb-6">
              <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-3">
                {CATEGORY_LABELS[category] ?? category}
              </h3>
              <div className="space-y-2">
                {svcs.map((svc) => {
                  const selected = booking.selectedServices.find((s) => s.serviceId === svc.id);
                  return (
                    <div key={svc.id}>
                      <button
                        onClick={() => toggleService(svc)}
                        className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                          selected
                            ? "border-rose-400 bg-rose-50"
                            : "border-neutral-200 bg-white hover:border-rose-200"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all ${
                              selected ? "border-rose-500 bg-rose-500" : "border-neutral-300"
                            }`}>
                              {selected && <Check className="w-3 h-3 text-white" />}
                            </div>
                            <div>
                              <span className="font-medium text-neutral-900">{svc.name}</span>
                              {svc.description && (
                                <p className="text-xs text-neutral-500 mt-0.5">{svc.description}</p>
                              )}
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <span className="font-semibold text-neutral-900">{formatCurrency(svc.price)}</span>
                            <p className="text-xs text-neutral-400">{formatDuration(svc.durationMin)}</p>
                          </div>
                        </div>
                      </button>

                      {/* Add-ons */}
                      {selected && svc.addons.length > 0 && (
                        <div className="ml-8 mt-1 space-y-1">
                          {svc.addons.map((addon) => {
                            const addonSelected = selected.addons.find((a) => a.addonId === addon.id);
                            return (
                              <button
                                key={addon.id}
                                onClick={() => toggleAddon(svc.id, addon)}
                                className={`w-full text-left px-3 py-2 rounded-lg border text-sm transition-all ${
                                  addonSelected
                                    ? "border-rose-300 bg-rose-50 text-rose-700"
                                    : "border-neutral-200 bg-white text-neutral-600 hover:border-rose-200"
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="flex items-center gap-1.5">
                                    <Sparkles className="w-3.5 h-3.5" />
                                    + {addon.name}
                                  </span>
                                  <span className="text-xs">
                                    +{formatCurrency(addon.price)} · +{formatDuration(addon.durationMin)}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Reference note */}
          {booking.selectedServices.length > 0 && (
            <div className="mt-4 p-4 bg-neutral-50 rounded-xl border border-neutral-200">
              <label className="flex items-center gap-2 text-sm font-medium text-neutral-700 mb-2">
                <Upload className="w-4 h-4" />
                Style notes (optional)
              </label>
              <textarea
                className="w-full text-sm rounded-lg border border-neutral-200 p-3 focus:outline-none focus:ring-2 focus:ring-rose-400 resize-none"
                rows={2}
                placeholder="Describe the style you want, colors, or paste an image URL..."
                value={booking.referenceNote}
                onChange={(e) => setBooking((b) => ({ ...b, referenceNote: e.target.value }))}
              />
            </div>
          )}
        </div>
      )}

      {/* Step 1 – Date & Time */}
      {step === 1 && (
        <div>
          <h2 className="text-xl font-bold text-neutral-900 mb-1">Choose a date & time</h2>
          <p className="text-sm text-neutral-500 mb-6">
            Total service time: <span className="font-medium text-neutral-700">{formatDuration(totalDuration)}</span>
          </p>

          <div className="mb-6">
            <Input
              label="Date"
              type="date"
              value={booking.date}
              min={new Date().toISOString().split("T")[0]}
              onChange={(e) => {
                const d = e.target.value;
                setBooking((b) => ({ ...b, date: d, time: "", staffId: null }));
                fetchSlots(d);
              }}
            />
          </div>

          {booking.date && (
            <div>
              <p className="text-sm font-medium text-neutral-700 mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Available times
              </p>
              {slotsLoading ? (
                <div className="grid grid-cols-4 gap-2">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div key={i} className="h-10 bg-neutral-100 rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : slots.length === 0 ? (
                <div className="text-center py-10 text-neutral-400">
                  <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No availability on this date.</p>
                  <p className="text-sm">Try another day or call us at {store.phone}</p>
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                  {slots.map((slot) => (
                    <button
                      key={slot.time}
                      onClick={() => selectTimeSlot(slot)}
                      className={`py-2.5 rounded-xl text-sm font-medium border-2 transition-all ${
                        booking.time === slot.time
                          ? "border-rose-500 bg-rose-500 text-white"
                          : "border-neutral-200 text-neutral-700 hover:border-rose-300"
                      }`}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Step 2 – Technician */}
      {step === 2 && (
        <div>
          <h2 className="text-xl font-bold text-neutral-900 mb-1">Choose a technician</h2>
          <p className="text-sm text-neutral-500 mb-6">
            Available for {booking.time} on {booking.date}
          </p>

          <div className="space-y-2">
            {/* Any available */}
            <button
              onClick={() => selectStaff(null, "Any Available")}
              className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                booking.staffId === null ? "border-rose-400 bg-rose-50" : "border-neutral-200 bg-white hover:border-rose-200"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  booking.staffId === null ? "border-rose-500 bg-rose-500" : "border-neutral-300"
                }`}>
                  {booking.staffId === null && <Check className="w-3 h-3 text-white" />}
                </div>
                <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center text-rose-500">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-medium text-neutral-900">Any Available Technician</p>
                  <p className="text-xs text-neutral-500">We'll assign the best available for you</p>
                </div>
              </div>
            </button>

            {availableStaff.map((staff) => (
              <button
                key={staff.staffId}
                onClick={() => selectStaff(staff.staffId, staff.staffName)}
                className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                  booking.staffId === staff.staffId ? "border-rose-400 bg-rose-50" : "border-neutral-200 bg-white hover:border-rose-200"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    booking.staffId === staff.staffId ? "border-rose-500 bg-rose-500" : "border-neutral-300"
                  }`}>
                    {booking.staffId === staff.staffId && <Check className="w-3 h-3 text-white" />}
                  </div>
                  {staff.avatarUrl ? (
                    <img src={staff.avatarUrl} alt={staff.staffName} className="w-10 h-10 rounded-full object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-500 font-semibold text-sm">
                      {staff.staffName.charAt(0)}
                    </div>
                  )}
                  <p className="font-medium text-neutral-900">{staff.staffName}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 3 – Customer Info */}
      {step === 3 && (
        <div>
          <h2 className="text-xl font-bold text-neutral-900 mb-1">Your information</h2>
          <p className="text-sm text-neutral-500 mb-6">We'll send your confirmation here.</p>

          <div className="space-y-4">
            <Input
              label="Full Name"
              placeholder="Jane Smith"
              value={booking.customerName}
              onChange={(e) => setBooking((b) => ({ ...b, customerName: e.target.value }))}
            />
            <Input
              label="Email"
              type="email"
              placeholder="jane@example.com"
              value={booking.customerEmail}
              onChange={(e) => setBooking((b) => ({ ...b, customerEmail: e.target.value }))}
            />
            <Input
              label="Phone (optional)"
              type="tel"
              placeholder="+1 (555) 000-0000"
              value={booking.customerPhone}
              onChange={(e) => setBooking((b) => ({ ...b, customerPhone: e.target.value }))}
            />
            <p className="text-xs text-neutral-400">
              By booking, you agree to receive appointment reminders via email and SMS.
            </p>
          </div>
        </div>
      )}

      {/* Step 4 – Confirm */}
      {step === 4 && (
        <div>
          <h2 className="text-xl font-bold text-neutral-900 mb-1">Review & confirm</h2>
          <p className="text-sm text-neutral-500 mb-6">Double-check your booking details before confirming.</p>

          <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4 mb-4">
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Store</span>
              <span className="font-medium text-neutral-900">{store.name}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Date & Time</span>
              <span className="font-medium text-neutral-900">{booking.date} at {booking.time}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Technician</span>
              <span className="font-medium text-neutral-900">{booking.staffName || "Any Available"}</span>
            </div>
            <div className="border-t border-neutral-100 pt-4">
              <p className="text-sm text-neutral-500 mb-2">Services</p>
              {booking.selectedServices.map((s) => {
                const svcInfo = services.find((sv) => sv.id === s.serviceId);
                return (
                  <div key={s.serviceId} className="mb-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-900">{svcInfo?.name}</span>
                      <span className="font-medium">{formatCurrency(s.price)}</span>
                    </div>
                    {s.addons.map((a) => {
                      const addonInfo = svcInfo?.addons.find((ad) => ad.id === a.addonId);
                      return (
                        <div key={a.addonId} className="flex justify-between text-xs text-neutral-500 ml-3">
                          <span>+ {addonInfo?.name}</span>
                          <span>+{formatCurrency(a.price)}</span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <div className="border-t border-neutral-100 pt-4 flex justify-between">
              <span className="font-semibold text-neutral-900">Total</span>
              <span className="font-bold text-lg text-rose-600">{formatCurrency(totalPrice)}</span>
            </div>
          </div>

          <div className="bg-neutral-50 rounded-xl border border-neutral-200 p-4 text-sm text-neutral-500 mb-4">
            <p>Confirmation will be sent to <span className="font-medium text-neutral-700">{booking.customerEmail}</span></p>
            {booking.referenceNote && (
              <p className="mt-1">Style note: {booking.referenceNote}</p>
            )}
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm mb-4">{error}</div>
          )}
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between mt-8 pt-6 border-t border-neutral-100">
        {step > 0 ? (
          <Button variant="ghost" onClick={() => setStep((s) => s - 1)} disabled={loading}>
            <ChevronLeft className="w-4 h-4" />
            Back
          </Button>
        ) : (
          <div />
        )}

        {step < 4 ? (
          <Button
            onClick={() => setStep((s) => s + 1)}
            disabled={
              (step === 0 && booking.selectedServices.length === 0) ||
              (step === 1 && (!booking.date || !booking.time)) ||
              (step === 2 && booking.staffId === undefined) ||
              (step === 3 && (!booking.customerName || !booking.customerEmail))
            }
          >
            Continue
          </Button>
        ) : (
          <Button onClick={handleSubmit} disabled={loading} size="lg">
            {loading ? "Booking..." : "Confirm Appointment"}
          </Button>
        )}
      </div>

      {/* Summary bar */}
      {booking.selectedServices.length > 0 && step < 4 && (
        <div className="mt-4 p-3 bg-rose-50 rounded-xl border border-rose-100 flex items-center justify-between text-sm">
          <span className="text-rose-700">
            {booking.selectedServices.length} service{booking.selectedServices.length > 1 ? "s" : ""} · {formatDuration(totalDuration)}
          </span>
          <span className="font-semibold text-rose-700">{formatCurrency(totalPrice)}</span>
        </div>
      )}
    </div>
  );
}
