import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...");

  // ─── Stores ──────────────────────────────────────────────────────────────
  const workingHours = {
    sun: { isOpen: false, open: "10:00", close: "18:00" },
    mon: { isOpen: true, open: "09:00", close: "19:00" },
    tue: { isOpen: true, open: "09:00", close: "19:00" },
    wed: { isOpen: true, open: "09:00", close: "19:00" },
    thu: { isOpen: true, open: "09:00", close: "20:00" },
    fri: { isOpen: true, open: "09:00", close: "20:00" },
    sat: { isOpen: true, open: "10:00", close: "18:00" },
  };

  const [northStore, downtownStore, westsideStore] = await Promise.all([
    prisma.store.upsert({
      where: { slug: "luxe-north" },
      update: {},
      create: {
        name: "Luxe Nails – North",
        slug: "luxe-north",
        address: "1204 Oak Street",
        city: "Seattle",
        state: "WA",
        zip: "98101",
        phone: "(206) 555-0101",
        email: "north@luxenails.com",
        timezone: "America/Los_Angeles",
        workingHours,
        description: "Our flagship location in North Seattle with 8 nail stations and 2 pedicure chairs.",
      },
    }),
    prisma.store.upsert({
      where: { slug: "luxe-downtown" },
      update: {},
      create: {
        name: "Luxe Nails – Downtown",
        slug: "luxe-downtown",
        address: "520 Pike Street, Suite 200",
        city: "Seattle",
        state: "WA",
        zip: "98101",
        phone: "(206) 555-0202",
        email: "downtown@luxenails.com",
        timezone: "America/Los_Angeles",
        workingHours: { ...workingHours, sun: { isOpen: true, open: "11:00", close: "17:00" } },
        description: "Conveniently located in the heart of downtown Seattle, steps from Pike Place Market.",
      },
    }),
    prisma.store.upsert({
      where: { slug: "luxe-westside" },
      update: {},
      create: {
        name: "Luxe Nails – Westside",
        slug: "luxe-westside",
        address: "3301 California Ave SW",
        city: "Seattle",
        state: "WA",
        zip: "98116",
        phone: "(206) 555-0303",
        email: "westside@luxenails.com",
        timezone: "America/Los_Angeles",
        workingHours,
        description: "Our West Seattle location, popular for weekend appointments and nail art.",
      },
    }),
  ]);

  console.log("✅ Stores created");

  // ─── Services for North Store ─────────────────────────────────────────────
  const services = [
    // Manicure
    { name: "Classic Manicure", category: "MANICURE" as const, durationMin: 30, price: 25, memberPrice: 22, sortOrder: 1, description: "File, shape, cuticle care & polish" },
    { name: "Gel Manicure", category: "MANICURE" as const, durationMin: 45, price: 42, memberPrice: 37, sortOrder: 2, description: "Long-lasting gel polish, up to 3 weeks" },
    { name: "Acrylic Full Set", category: "MANICURE" as const, durationMin: 75, price: 58, memberPrice: 52, sortOrder: 3, description: "Full set of acrylic nail extensions" },
    { name: "Acrylic Fill", category: "MANICURE" as const, durationMin: 60, price: 40, memberPrice: 35, sortOrder: 4, description: "2-3 week fill for acrylic nails" },
    { name: "Dip Powder Manicure", category: "MANICURE" as const, durationMin: 60, price: 48, memberPrice: 42, sortOrder: 5, description: "Durable and lightweight dip powder system" },
    // Pedicure
    { name: "Classic Pedicure", category: "PEDICURE" as const, durationMin: 45, price: 38, memberPrice: 33, sortOrder: 1, description: "Soak, scrub, trim, shape & polish" },
    { name: "Deluxe Pedicure", category: "PEDICURE" as const, durationMin: 60, price: 55, memberPrice: 48, sortOrder: 2, description: "Classic + exfoliation, mask & extended massage" },
    { name: "Gel Pedicure", category: "PEDICURE" as const, durationMin: 60, price: 58, memberPrice: 52, sortOrder: 3, description: "Long-lasting gel polish on toes" },
    // Nail Art
    { name: "Simple Nail Art", category: "NAIL_ART" as const, durationMin: 20, price: 15, sortOrder: 1, description: "Per nail, simple designs (stripes, dots, ombre)" },
    { name: "Detailed Nail Art", category: "NAIL_ART" as const, durationMin: 40, price: 30, sortOrder: 2, description: "Per nail, complex hand-drawn designs" },
    // Removal
    { name: "Gel Removal", category: "REMOVAL" as const, durationMin: 20, price: 12, sortOrder: 1 },
    { name: "Acrylic Removal", category: "REMOVAL" as const, durationMin: 30, price: 18, sortOrder: 2 },
    { name: "Nail Repair (per nail)", category: "REMOVAL" as const, durationMin: 15, price: 8, sortOrder: 3, description: "Fix a broken or damaged nail" },
  ];

  for (const store of [northStore, downtownStore, westsideStore]) {
    for (const svc of services) {
      const existing = await prisma.service.findFirst({ where: { storeId: store.id, name: svc.name } });
      if (!existing) {
        const created = await prisma.service.create({
          data: {
            storeId: store.id,
            name: svc.name,
            category: svc.category,
            description: svc.description ?? null,
            durationMin: svc.durationMin,
            price: svc.price,
            memberPrice: svc.memberPrice ?? null,
            sortOrder: svc.sortOrder,
          },
        });

        // Add add-ons to manicure/pedicure services
        if (["Classic Manicure", "Gel Manicure", "Acrylic Full Set", "Dip Powder Manicure", "Classic Pedicure", "Deluxe Pedicure"].includes(svc.name)) {
          await prisma.serviceAddon.createMany({
            data: [
              { serviceId: created.id, name: "Cat Eye Effect", durationMin: 10, price: 8, sortOrder: 1 },
              { serviceId: created.id, name: "Chrome Powder", durationMin: 10, price: 10, sortOrder: 2 },
              { serviceId: created.id, name: "Glitter Ombre", durationMin: 15, price: 12, sortOrder: 3 },
              { serviceId: created.id, name: "Hand-painted Design (2 nails)", durationMin: 20, price: 15, sortOrder: 4 },
              { serviceId: created.id, name: "Nail Stickers Set", durationMin: 10, price: 8, sortOrder: 5 },
            ],
          });
        }
      }
    }
  }

  console.log("✅ Services + Add-ons created");

  // ─── Workstations ─────────────────────────────────────────────────────────
  for (const store of [northStore, downtownStore, westsideStore]) {
    const existingWs = await prisma.workstation.count({ where: { storeId: store.id } });
    if (existingWs === 0) {
      await prisma.workstation.createMany({
        data: [
          { storeId: store.id, name: "Manicure Table 1", type: "MANICURE" },
          { storeId: store.id, name: "Manicure Table 2", type: "MANICURE" },
          { storeId: store.id, name: "Manicure Table 3", type: "MANICURE" },
          { storeId: store.id, name: "Manicure Table 4", type: "MANICURE" },
          { storeId: store.id, name: "Pedicure Chair 1", type: "PEDICURE" },
          { storeId: store.id, name: "Pedicure Chair 2", type: "PEDICURE" },
        ],
      });
    }
  }

  console.log("✅ Workstations created");

  // ─── Staff ────────────────────────────────────────────────────────────────
  const ownerPassword = await bcrypt.hash("admin1234", 10);
  const techPassword = await bcrypt.hash("tech1234", 10);

  // Owner (access to all stores - stored at north store)
  await prisma.staff.upsert({
    where: { email: "owner@luxenails.com" },
    update: {},
    create: {
      storeId: northStore.id,
      name: "Jenny Liu",
      email: "owner@luxenails.com",
      password: ownerPassword,
      role: "OWNER",
      bio: "Founder of Luxe Nails with 15 years of experience",
      schedules: {
        create: [
          { dayOfWeek: 1, startTime: "09:00", endTime: "19:00" },
          { dayOfWeek: 2, startTime: "09:00", endTime: "19:00" },
          { dayOfWeek: 3, startTime: "09:00", endTime: "19:00" },
          { dayOfWeek: 4, startTime: "09:00", endTime: "19:00" },
          { dayOfWeek: 5, startTime: "09:00", endTime: "19:00" },
        ],
      },
    },
  });

  const techStaff = [
    { name: "Amy Chen", email: "amy@luxenails.com", storeId: northStore.id, bio: "Specializes in gel manicures and nail art" },
    { name: "Sophie Park", email: "sophie@luxenails.com", storeId: northStore.id, bio: "Expert in acrylics and hand-painted designs" },
    { name: "Lily Wang", email: "lily@luxenails.com", storeId: downtownStore.id, bio: "10 years experience, specializes in pedicures" },
    { name: "Emily Tran", email: "emily@luxenails.com", storeId: downtownStore.id, bio: "Nail art specialist and chrome powder expert" },
    { name: "Mia Kim", email: "mia@luxenails.com", storeId: westsideStore.id, bio: "Dip powder and gel extensions specialist" },
    { name: "Anna Nguyen", email: "anna@luxenails.com", storeId: westsideStore.id, bio: "Loves creative nail art and cat eye designs" },
  ];

  for (const tech of techStaff) {
    await prisma.staff.upsert({
      where: { email: tech.email },
      update: {},
      create: {
        storeId: tech.storeId,
        name: tech.name,
        email: tech.email,
        password: techPassword,
        role: "TECHNICIAN",
        bio: tech.bio,
        schedules: {
          create: [
            { dayOfWeek: 2, startTime: "09:00", endTime: "18:00" },
            { dayOfWeek: 3, startTime: "09:00", endTime: "18:00" },
            { dayOfWeek: 4, startTime: "09:00", endTime: "18:00" },
            { dayOfWeek: 5, startTime: "09:00", endTime: "19:00" },
            { dayOfWeek: 6, startTime: "10:00", endTime: "18:00" },
          ],
        },
      },
    });
  }

  console.log("✅ Staff created");

  // ─── Sample Customer ──────────────────────────────────────────────────────
  await prisma.customer.upsert({
    where: { email: "jane@example.com" },
    update: {},
    create: {
      email: "jane@example.com",
      name: "Jane Smith",
      phone: "+12065550001",
      passwordHash: await bcrypt.hash("customer1234", 10),
      nailShape: "ALMOND",
      nailLength: "MEDIUM",
      colorPrefs: ["pink", "nude", "red"],
      memberLevel: "SILVER",
      totalSpent: 340,
      pointBalance: 420,
      referralCode: "JANE42",
    },
  });

  console.log("✅ Sample customer created");
  console.log("\n🎉 Seed complete!");
  console.log("\n📋 Login credentials:");
  console.log("   Owner:    owner@luxenails.com / admin1234");
  console.log("   Tech:     amy@luxenails.com / tech1234");
  console.log("   Customer: jane@example.com / customer1234");
  console.log("\n🔗 Routes:");
  console.log("   Customer: /");
  console.log("   Admin:    /admin/dashboard");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
