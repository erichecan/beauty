import { prisma } from "@/lib/prisma";
import { Settings, Bell, CreditCard, Shield, Globe } from "lucide-react";

export default async function SettingsPage() {
  const stores = await prisma.store.findMany({
    where: { isActive: true },
    select: { id: true, name: true, timezone: true, workingHours: true },
  });

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-neutral-900">Settings</h1>
        <p className="text-neutral-500 text-sm mt-1">Manage your business settings</p>
      </div>

      <div className="space-y-4">
        {/* Sections */}
        {[
          {
            icon: Globe,
            title: "Store Hours",
            desc: `Configure operating hours for ${stores.length} location${stores.length !== 1 ? "s" : ""}`,
            color: "bg-blue-50 text-blue-600",
          },
          {
            icon: Bell,
            title: "Notifications",
            desc: "SMS and email reminders, confirmation messages",
            color: "bg-amber-50 text-amber-600",
          },
          {
            icon: CreditCard,
            title: "Payments",
            desc: "Stripe integration, deposit amount, refund policies",
            color: "bg-emerald-50 text-emerald-600",
          },
          {
            icon: Shield,
            title: "Cancellation Policy",
            desc: "Set cancellation window and no-show fees",
            color: "bg-rose-50 text-rose-600",
          },
        ].map(({ icon: Icon, title, desc, color }) => (
          <div
            key={title}
            className="bg-white rounded-2xl border border-neutral-200 p-5 flex items-center gap-4 hover:border-neutral-300 transition-colors cursor-pointer"
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-neutral-900 text-sm">{title}</p>
              <p className="text-xs text-neutral-400 mt-0.5">{desc}</p>
            </div>
            <span className="text-neutral-300 text-sm">→</span>
          </div>
        ))}
      </div>

      {/* Store timezone info */}
      <div className="mt-8 bg-white rounded-2xl border border-neutral-200 p-5">
        <h2 className="font-semibold text-neutral-900 text-sm mb-4 flex items-center gap-2">
          <Settings className="w-4 h-4 text-neutral-400" />
          Store Timezones
        </h2>
        <div className="space-y-2">
          {stores.map((store) => (
            <div key={store.id} className="flex items-center justify-between text-sm">
              <span className="text-neutral-700">{store.name}</span>
              <span className="text-xs text-neutral-400 bg-neutral-50 px-3 py-1 rounded-full">{store.timezone}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
