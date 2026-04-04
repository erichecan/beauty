import Link from "next/link";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Minimal sticky header */}
      <header className="bg-white/80 backdrop-blur-xl border-b border-neutral-100/80 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <span className="text-xl">💅</span>
            <span className="font-semibold text-base tracking-tight text-neutral-900 group-hover:text-rose-500 transition-colors">
              Luxe Nails
            </span>
          </Link>
          <nav className="flex items-center gap-6">
            <Link
              href="/account"
              className="text-sm text-neutral-500 hover:text-neutral-900 transition-colors"
            >
              我的预约
            </Link>
            <Link
              href="/login"
              className="text-sm text-rose-500 font-medium hover:text-rose-600 transition-colors"
            >
              登录
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-white border-t border-neutral-50 py-10 mt-16">
        <div className="max-w-5xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-neutral-400">
          <span>© {new Date().getFullYear()} Luxe Nails. All rights reserved.</span>
          <span>North · Downtown · Westside</span>
        </div>
      </footer>
    </div>
  );
}
