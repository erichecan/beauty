import Link from "next/link";
import { LayoutDashboard, Calendar, Users, UserCog, Scissors, BarChart2, Settings, LogOut, QrCode } from "lucide-react";

const NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/appointments", label: "Calendar", icon: Calendar },
  { href: "/admin/customers", label: "Clients", icon: Users },
  { href: "/admin/staff", label: "Team", icon: UserCog },
  { href: "/admin/services", label: "Catalog", icon: Scissors },
  { href: "/admin/stores", label: "Stores / QR", icon: QrCode },
  { href: "/admin/reports", label: "Reports", icon: BarChart2 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-neutral-50">
      {/* Sidebar — Fresha dark style (#0D1619 Bunker) */}
      <aside className="w-[220px] bg-[#0D1619] flex flex-col fixed h-full">
        <div className="px-5 py-5">
          <Link href="/admin/dashboard" className="flex items-center gap-2.5 group">
            <span className="text-xl">💅</span>
            <div>
              <p className="font-semibold text-sm text-white leading-tight group-hover:text-rose-300 transition-colors">Luxe Nails</p>
              <p className="text-[11px] text-neutral-500">Admin</p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-neutral-400 hover:bg-white/[0.08] hover:text-white transition-colors group"
            >
              <Icon className="w-[18px] h-[18px] flex-shrink-0 text-neutral-500 group-hover:text-white transition-colors" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="px-3 py-4 border-t border-white/[0.06]">
          <Link
            href="/api/auth/signout"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-neutral-500 hover:bg-white/[0.08] hover:text-neutral-300 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </Link>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 ml-[220px] min-h-screen">
        {children}
      </main>
    </div>
  );
}
