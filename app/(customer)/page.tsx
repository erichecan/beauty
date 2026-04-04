import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { MapPin, Phone, Clock } from "lucide-react";
import { HomeSearchBar } from "@/components/customer/HomeSearchBar";

async function getStores() {
  return prisma.store.findMany({ where: { isActive: true }, orderBy: { name: "asc" } });
}

export default async function HomePage() {
  const stores = await getStores();
  const storeOptions = stores.map((s) => ({ id: s.id, name: s.name, slug: s.slug }));

  return (
    <div className="bg-[#F5F5F7]">
      {/* Hero with gradient */}
      <section className="relative bg-gradient-to-br from-rose-50 via-pink-50 to-purple-50 pt-24 pb-20 px-6 text-center overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(251,113,133,0.08),transparent_50%)]" />
        <div className="relative z-10">
          <p className="text-sm font-medium text-rose-500 tracking-widest uppercase mb-4">
            Online Booking
          </p>
          <h1 className="text-5xl sm:text-6xl font-bold text-neutral-900 tracking-tight leading-[1.08]">
            Beautiful nails,<br />
            <span className="text-rose-500">on your schedule.</span>
          </h1>
          <p className="mt-6 text-lg text-neutral-500 max-w-xl mx-auto leading-relaxed">
            Book at any of our {stores.length} Seattle locations. Gel, acrylics, nail art — fully customizable.
          </p>

          {/* Search Bar */}
          <div className="mt-10 max-w-2xl mx-auto">
            <HomeSearchBar stores={storeOptions} />
          </div>

          <div className="mt-8 flex flex-wrap gap-3 justify-center">
            {["Instant confirmation", "Choose your tech", "Custom add-ons", "Earn rewards"].map((f) => (
              <span key={f} className="text-sm text-neutral-500 bg-white/70 backdrop-blur border border-white/50 px-4 py-1.5 rounded-full">
                ✓ {f}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Store cards */}
      <section className="max-w-5xl mx-auto px-6 py-20">
        <h2 className="text-2xl font-bold text-neutral-900 mb-2">Our Locations</h2>
        <p className="text-neutral-400 mb-10 text-sm">Choose the nearest location to view services and book</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {stores.length === 0 ? (
            <div className="col-span-3 py-20 text-center text-neutral-300 text-sm">
              Coming soon...
            </div>
          ) : (
            stores.map((store) => {
              const hours = store.workingHours as Record<string, { open: string; close: string; isOpen: boolean }>;
              const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
              const today = days[new Date().getDay()];
              const todayHours = hours?.[today];

              return (
                <Link
                  key={store.id}
                  href={`/${store.slug}`}
                  className="group bg-white rounded-3xl border border-neutral-100 hover:border-rose-200 hover:shadow-xl hover:shadow-rose-50 transition-all duration-300 overflow-hidden flex flex-col"
                >
                  {/* Top image area */}
                  <div className="h-40 bg-gradient-to-br from-rose-50 via-pink-50 to-neutral-50 flex items-center justify-center text-5xl">
                    💅
                  </div>

                  <div className="p-6 flex-1 flex flex-col">
                    <h3 className="font-semibold text-neutral-900 text-base mb-4">{store.name}</h3>

                    <div className="space-y-2.5 text-sm text-neutral-400 flex-1">
                      <div className="flex items-start gap-2.5">
                        <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0 text-neutral-300" />
                        <span>{store.address}, {store.city}</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Phone className="w-4 h-4 flex-shrink-0 text-neutral-300" />
                        <span>{store.phone}</span>
                      </div>
                      {todayHours && (
                        <div className="flex items-center gap-2.5">
                          <Clock className="w-4 h-4 flex-shrink-0 text-neutral-300" />
                          {todayHours.isOpen ? (
                            <span className="text-emerald-500">Open today {todayHours.open}–{todayHours.close}</span>
                          ) : (
                            <span className="text-neutral-300">Closed today</span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-6 pt-5 border-t border-neutral-50 flex items-center justify-between">
                      <span className="text-sm text-rose-500 font-medium">Book Now</span>
                      <span className="w-7 h-7 rounded-full bg-rose-50 flex items-center justify-center text-rose-400 group-hover:bg-rose-500 group-hover:text-white transition-all">
                        →
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </section>

      {/* Why section */}
      <section className="bg-white py-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-neutral-900 mb-16">Why Choose Luxe Nails</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            {[
              { icon: "🎨", title: "Custom Add-ons", desc: "Upload inspiration photos, layer techniques, and let your technician bring your vision to life." },
              { icon: "⭐", title: "Rewards Program", desc: "Earn points with every visit. Unlock exclusive discounts as you level up." },
              { icon: "🗓️", title: "Manage Online", desc: "Book, modify, or cancel appointments anytime — no phone calls needed." },
            ].map((item) => (
              <div key={item.title} className="flex flex-col items-center gap-4">
                <span className="text-5xl">{item.icon}</span>
                <h3 className="text-base font-semibold text-neutral-900">{item.title}</h3>
                <p className="text-sm text-neutral-400 leading-relaxed max-w-xs">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
