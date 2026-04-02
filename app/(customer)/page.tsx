import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { MapPin, Phone, Clock, ChevronRight } from "lucide-react";

async function getStores() {
  return prisma.store.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });
}

export default async function HomePage() {
  const stores = await getStores();

  return (
    <>
      {/* Hero */}
      <section className="bg-gradient-to-br from-rose-50 to-pink-50 py-20 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-5xl font-bold text-neutral-900 tracking-tight leading-tight">
            Beautiful nails,<br />
            <span className="text-rose-500">on your schedule.</span>
          </h1>
          <p className="mt-4 text-lg text-neutral-600 max-w-xl mx-auto">
            Book your nail appointment online at any of our 3 locations. Gel, acrylics, nail art, and more — all customizable to your style.
          </p>
          <div className="mt-8 flex flex-wrap gap-3 justify-center text-sm text-neutral-600">
            <span className="bg-white px-3 py-1.5 rounded-full border border-neutral-200 shadow-sm">✓ No-wait booking</span>
            <span className="bg-white px-3 py-1.5 rounded-full border border-neutral-200 shadow-sm">✓ Choose your technician</span>
            <span className="bg-white px-3 py-1.5 rounded-full border border-neutral-200 shadow-sm">✓ Member rewards</span>
          </div>
        </div>
      </section>

      {/* Store List */}
      <section className="max-w-5xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold text-neutral-900 mb-2">Choose a location</h2>
        <p className="text-neutral-500 mb-8">Select the store closest to you to view services and book.</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {stores.length === 0 ? (
            <div className="col-span-3 text-center py-12 text-neutral-400">
              <p className="text-lg">Locations coming soon</p>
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
                  className="bg-white rounded-2xl border border-neutral-200 shadow-sm hover:shadow-md hover:border-rose-200 transition-all p-5 flex flex-col group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center text-xl">
                      💅
                    </div>
                    <ChevronRight className="w-5 h-5 text-neutral-300 group-hover:text-rose-400 transition-colors mt-0.5" />
                  </div>
                  <h3 className="font-semibold text-neutral-900 text-lg mb-3">{store.name}</h3>
                  <div className="space-y-2 text-sm text-neutral-500 flex-1">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span>{store.address}, {store.city}, {store.state} {store.zip}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 flex-shrink-0" />
                      <span>{store.phone}</span>
                    </div>
                    {todayHours && (
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 flex-shrink-0" />
                        {todayHours.isOpen ? (
                          <span className="text-emerald-600">
                            Open today · {todayHours.open}–{todayHours.close}
                          </span>
                        ) : (
                          <span className="text-neutral-400">Closed today</span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="mt-4 pt-4 border-t border-neutral-100">
                    <span className="text-rose-500 text-sm font-medium group-hover:underline">
                      Book appointment →
                    </span>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </section>

      {/* Why Us */}
      <section className="bg-white border-t border-neutral-100 py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-neutral-900 text-center mb-10">Why clients love Luxe Nails</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            {[
              { icon: "🎨", title: "Custom Nail Art", desc: "Upload your inspiration photos and our technicians will bring your vision to life." },
              { icon: "⭐", title: "Member Rewards", desc: "Earn points with every visit. Redeem for discounts and exclusive services." },
              { icon: "🗓️", title: "Easy Scheduling", desc: "Book, modify, or cancel appointments online — no phone calls needed." },
            ].map((item) => (
              <div key={item.title} className="flex flex-col items-center gap-3">
                <span className="text-4xl">{item.icon}</span>
                <h3 className="font-semibold text-neutral-900">{item.title}</h3>
                <p className="text-sm text-neutral-500 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
