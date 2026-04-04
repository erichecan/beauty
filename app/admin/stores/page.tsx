import { prisma } from "@/lib/prisma";
import { StoreQRPoster } from "@/components/admin/StoreQRPoster";
import { MapPin, Phone } from "lucide-react";
import { headers } from "next/headers";

async function getStores() {
  return prisma.store.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      address: true,
      city: true,
      state: true,
      phone: true,
      _count: { select: { staff: true, services: true } },
    },
  });
}

export default async function StoresPage() {
  const stores = await getStores();
  const headersList = await headers();
  const host = headersList.get("host") ?? "localhost:3000";
  const protocol = host.startsWith("localhost") ? "http" : "https";
  const baseUrl = `${protocol}://${host}`;

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-neutral-900">Stores & QR Codes</h1>
        <p className="text-neutral-500 text-sm mt-1">Manage locations and generate booking QR codes for in-store display</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {stores.map((store) => (
          <div key={store.id} className="bg-white rounded-2xl border border-neutral-200 overflow-hidden flex flex-col sm:flex-row">
            {/* Store Info */}
            <div className="flex-1 p-6">
              <h3 className="font-semibold text-neutral-900 text-lg mb-3">{store.name}</h3>
              <div className="space-y-2 text-sm text-neutral-500">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 mt-0.5 text-neutral-300 flex-shrink-0" />
                  <span>{store.address}, {store.city}, {store.state}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-neutral-300 flex-shrink-0" />
                  <span>{store.phone}</span>
                </div>
              </div>
              <div className="mt-4 flex gap-3">
                <span className="text-xs bg-neutral-100 text-neutral-600 px-3 py-1 rounded-full">
                  {store._count.staff} staff
                </span>
                <span className="text-xs bg-neutral-100 text-neutral-600 px-3 py-1 rounded-full">
                  {store._count.services} services
                </span>
              </div>
            </div>

            {/* QR Code */}
            <div className="sm:w-[260px] p-4 bg-neutral-50 flex items-center justify-center border-t sm:border-t-0 sm:border-l border-neutral-100">
              <StoreQRPoster
                storeName={store.name}
                storeSlug={store.slug}
                storeAddress={`${store.address}, ${store.city}`}
                baseUrl={baseUrl}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
