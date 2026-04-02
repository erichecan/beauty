import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { ArrowLeft } from "lucide-react";

async function getStoreWithServices(slug: string) {
  return prisma.store.findUnique({
    where: { slug, isActive: true },
    include: {
      services: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: {
          addons: {
            where: { isActive: true },
            orderBy: [{ sortOrder: "asc" }],
          },
        },
      },
    },
  });
}

export default async function BookPage(props: { params: Promise<Record<string, string>>; searchParams?: Promise<Record<string, string>> }) {
  const { storeSlug } = await props.params;
  const store = await getStoreWithServices(storeSlug);
  if (!store) notFound();

  // Serialize Decimal fields to plain numbers for client component
  const services = store.services.map((svc) => ({
    id: svc.id,
    name: svc.name,
    category: svc.category,
    description: svc.description,
    durationMin: svc.durationMin,
    price: svc.price.toString(),
    memberPrice: svc.memberPrice?.toString() ?? null,
    addons: svc.addons.map((a) => ({
      id: a.id,
      name: a.name,
      durationMin: a.durationMin,
      price: a.price.toString(),
    })),
  }));

  const storeInfo = {
    id: store.id,
    name: store.name,
    slug: store.slug,
    timezone: store.timezone,
    phone: store.phone,
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Link
        href={`/${store.slug}`}
        className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900 transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        {store.name}
      </Link>

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-neutral-900">Book an Appointment</h1>
        <p className="text-neutral-500 mt-1">{store.name} · {store.address}, {store.city}</p>
      </div>

      <BookingWizard store={storeInfo} services={services} />
    </div>
  );
}
