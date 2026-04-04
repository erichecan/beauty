import Link from "next/link";
import { LayoutDashboard, Calendar, Users, UserCog, Scissors, BarChart2, Settings, LogOut, QrCode } from "lucide-react";

const NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/appointments", label: "Appointments", icon: Calendar },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/staff", label: "Staff", icon: UserCog },
  { href: "/admin/services", label: "Services", icon: Scissors },
  { href: "/admin/stores", label: "Stores / QR", icon: QrCode },
  { href: "/admin/reports", label: "Reports", icon: BarChart2 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-neutral-50">
      {/* Sidebar */}
      <aside className="w-56 bg-white border-r border-neutral-200 flex flex-col fixed h-full">
        <div className="p-5 border-b border-neutral-100">
          <Link href="/admin/dashboard" className="flex items-center gap-2">
            <span className="text-xl">💅</span>
            <div>
              <p className="font-semibold text-sm text-neutral-900 leading-tight">Luxe Nails</p>
              <p className="text-xs text-neutral-400">Admin Panel</p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 transition-colors group"
            >
              <Icon className="w-4 h-4 flex-shrink-0 text-neutral-400 group-hover:text-neutral-600" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="p-3 border-t border-neutral-100">
          <Link
            href="/api/auth/signout"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </Link>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 ml-56 min-h-screen">
        {children}
      </main>
    </div>
  );
}
