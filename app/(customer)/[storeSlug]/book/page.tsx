import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { BookingWizard } from "@/components/booking/BookingWizard";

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

export default async function BookPage(props: { params: Promise<Record<string, string>> }) {
  const { storeSlug } = await props.params;
  const store = await getStoreWithServices(storeSlug);
  if (!store) notFound();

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

  return (
    <BookingWizard
      store={{ id: store.id, name: store.name, slug: store.slug, timezone: store.timezone, phone: store.phone }}
      services={services}
    />
  );
}
