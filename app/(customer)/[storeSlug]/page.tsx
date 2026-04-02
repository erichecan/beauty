import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDuration } from "@/lib/utils";
import { MapPin, Phone, Clock, ArrowLeft } from "lucide-react";

async function getStore(slug: string) {
  return prisma.store.findUnique({
    where: { slug, isActive: true },
    include: {
      services: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: {
          addons: {
            where: { isActive: true },
            orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          },
        },
      },
    },
  });
}

const CATEGORY_LABELS: Record<string, string> = {
  MANICURE: "Manicure",
  PEDICURE: "Pedicure",
  NAIL_ART: "Nail Art",
  REMOVAL: "Removal & Repair",
  OTHER: "Other Services",
};

export default async function StorePage(props: { params: Promise<Record<string, string>>; searchParams?: Promise<Record<string, string>> }) {
  const { storeSlug } = await props.params;
  const store = await getStore(storeSlug);
  if (!store) notFound();

  const hours = store.workingHours as Record<string, { open: string; close: string; isOpen: boolean }>;
  const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const today = new Date().getDay();

  // Group services by category
  const grouped = store.services.reduce<Record<string, typeof store.services>>((acc, svc) => {
    (acc[svc.category] = acc[svc.category] || []).push(svc);
    return acc;
  }, {});

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Back */}
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900 transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" />
        All locations
      </Link>

      {/* Store Header */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 mb-8">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">{store.name}</h1>
            {store.description && <p className="text-neutral-500 mt-1 max-w-lg">{store.description}</p>}
            <div className="flex flex-col sm:flex-row gap-3 mt-4 text-sm text-neutral-600">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                {store.address}, {store.city}, {store.state}
              </span>
              <span className="flex items-center gap-1.5">
                <Phone className="w-4 h-4" />
                {store.phone}
              </span>
            </div>
          </div>
          <Link
            href={`/${store.slug}/book`}
            className="bg-rose-500 text-white px-6 py-3 rounded-xl font-medium hover:bg-rose-600 transition-colors text-center whitespace-nowrap"
          >
            Book Appointment
          </Link>
        </div>

        {/* Hours */}
        <div className="mt-6 pt-5 border-t border-neutral-100">
          <p className="text-sm font-medium text-neutral-700 mb-3 flex items-center gap-1.5">
            <Clock className="w-4 h-4" /> Hours
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 text-sm">
            {days.map((day, i) => {
              const h = hours?.[day];
              const isToday = i === today;
              return (
                <div key={day} className={`flex justify-between px-2 py-1 rounded-lg ${isToday ? "bg-rose-50 font-medium" : ""}`}>
                  <span className={isToday ? "text-rose-600" : "text-neutral-500"}>{dayLabels[i]}</span>
                  <span className={h?.isOpen ? (isToday ? "text-rose-700" : "text-neutral-700") : "text-neutral-400"}>
                    {h?.isOpen ? `${h.open}–${h.close}` : "Closed"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Services */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-neutral-900">Services & Pricing</h2>
        <Link
          href={`/${store.slug}/book`}
          className="text-sm text-rose-500 font-medium hover:underline"
        >
          Book now →
        </Link>
      </div>

      {Object.entries(grouped).map(([category, services]) => (
        <div key={category} className="mb-8">
          <h3 className="text-base font-semibold text-neutral-700 mb-3 flex items-center gap-2">
            <span className="w-1 h-4 bg-rose-400 rounded-full inline-block" />
            {CATEGORY_LABELS[category] ?? category}
          </h3>
          <div className="space-y-2">
            {services.map((svc) => (
              <div key={svc.id} className="bg-white rounded-xl border border-neutral-200 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-neutral-900">{svc.name}</span>
                      {svc.memberPrice && (
                        <span className="text-xs bg-rose-50 text-rose-600 px-2 py-0.5 rounded-full">
                          Members {formatCurrency(svc.memberPrice)}
                        </span>
                      )}
                    </div>
                    {svc.description && (
                      <p className="text-sm text-neutral-500 mt-0.5">{svc.description}</p>
                    )}
                    {svc.addons.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {svc.addons.map((addon) => (
                          <span key={addon.id} className="text-xs text-neutral-500 bg-neutral-50 px-2 py-1 rounded-lg border border-neutral-100">
                            + {addon.name} ({formatCurrency(addon.price)})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="font-semibold text-neutral-900">{formatCurrency(svc.price)}</span>
                    <p className="text-xs text-neutral-400 mt-0.5">{formatDuration(svc.durationMin)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {store.services.length === 0 && (
        <div className="text-center py-16 text-neutral-400">
          <p>Services coming soon. Call us to book: {store.phone}</p>
        </div>
      )}

      <div className="mt-8 text-center">
        <Link
          href={`/${store.slug}/book`}
          className="inline-flex items-center gap-2 bg-rose-500 text-white px-8 py-3.5 rounded-xl font-medium hover:bg-rose-600 transition-colors text-base"
        >
          Book Your Appointment
        </Link>
      </div>
    </div>
  );
}
