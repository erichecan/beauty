import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDuration } from "@/lib/utils";
import { Plus, Sparkles } from "lucide-react";

const CATEGORY_LABELS: Record<string, string> = {
  MANICURE: "Manicure", PEDICURE: "Pedicure", NAIL_ART: "Nail Art", REMOVAL: "Removal & Repair", OTHER: "Other",
};

export default async function ServicesPage() {
  const stores = await prisma.store.findMany({
    where: { isActive: true },
    include: {
      services: {
        orderBy: [{ category: "asc" }, { sortOrder: "asc" }],
        include: { addons: { orderBy: { sortOrder: "asc" } } },
      },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Services</h1>
          <p className="text-neutral-500 text-sm mt-1">Manage services and nail art add-ons for each location</p>
        </div>
        <button className="flex items-center gap-2 bg-rose-500 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-rose-600 transition-colors">
          <Plus className="w-4 h-4" />
          Add Service
        </button>
      </div>

      <div className="space-y-10">
        {stores.map((store) => {
          const grouped = store.services.reduce<Record<string, typeof store.services>>((acc, svc) => {
            (acc[svc.category] = acc[svc.category] || []).push(svc);
            return acc;
          }, {});

          return (
            <div key={store.id}>
              <h2 className="text-base font-semibold text-neutral-700 mb-4 flex items-center gap-2">
                <span className="w-2 h-2 bg-rose-400 rounded-full" />
                {store.name}
              </h2>

              {Object.entries(grouped).map(([category, services]) => (
                <div key={category} className="mb-6">
                  <h3 className="text-sm text-neutral-500 font-medium mb-2 uppercase tracking-wide">
                    {CATEGORY_LABELS[category] ?? category}
                  </h3>
                  <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-neutral-100 bg-neutral-50">
                          <th className="text-left px-4 py-2.5 text-xs font-semibold text-neutral-400 uppercase tracking-wide">Service</th>
                          <th className="text-left px-4 py-2.5 text-xs font-semibold text-neutral-400 uppercase tracking-wide">Duration</th>
                          <th className="text-left px-4 py-2.5 text-xs font-semibold text-neutral-400 uppercase tracking-wide">Price</th>
                          <th className="text-left px-4 py-2.5 text-xs font-semibold text-neutral-400 uppercase tracking-wide">Member Price</th>
                          <th className="text-left px-4 py-2.5 text-xs font-semibold text-neutral-400 uppercase tracking-wide">Add-ons</th>
                          <th className="text-left px-4 py-2.5 text-xs font-semibold text-neutral-400 uppercase tracking-wide">Status</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {services.map((svc) => (
                          <tr key={svc.id} className="hover:bg-neutral-50 transition-colors">
                            <td className="px-4 py-3">
                              <p className="font-medium text-neutral-900">{svc.name}</p>
                              {svc.description && (
                                <p className="text-xs text-neutral-400 truncate max-w-[200px]">{svc.description}</p>
                              )}
                            </td>
                            <td className="px-4 py-3 text-neutral-600">{formatDuration(svc.durationMin)}</td>
                            <td className="px-4 py-3 font-medium text-neutral-900">{formatCurrency(svc.price)}</td>
                            <td className="px-4 py-3 text-neutral-600">
                              {svc.memberPrice ? (
                                <span className="text-rose-600">{formatCurrency(svc.memberPrice)}</span>
                              ) : (
                                <span className="text-neutral-300">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              {svc.addons.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                  {svc.addons.map((a) => (
                                    <span key={a.id} className={`text-xs px-2 py-0.5 rounded-full flex items-center gap-1 ${a.isActive ? "bg-rose-50 text-rose-600" : "bg-neutral-100 text-neutral-400"}`}>
                                      <Sparkles className="w-3 h-3" />
                                      {a.name}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-neutral-300 text-xs">None</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${svc.isActive ? "bg-emerald-100 text-emerald-700" : "bg-neutral-100 text-neutral-400"}`}>
                                {svc.isActive ? "Active" : "Inactive"}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <button className="text-xs text-neutral-400 hover:text-neutral-700 transition-colors px-2 py-1 rounded-lg hover:bg-neutral-100">
                                Edit
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}

              {store.services.length === 0 && (
                <div className="text-center py-8 text-neutral-400 text-sm bg-white rounded-2xl border border-neutral-200">
                  No services added yet.
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
