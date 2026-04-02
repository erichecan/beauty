import Link from "next/link";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-neutral-100 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl">💅</span>
            <span className="font-semibold text-lg tracking-tight text-neutral-900">Luxe Nails</span>
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/account" className="text-sm text-neutral-600 hover:text-neutral-900 transition-colors">
              My Appointments
            </Link>
            <Link
              href="/login"
              className="text-sm bg-rose-500 text-white px-4 py-2 rounded-xl hover:bg-rose-600 transition-colors"
            >
              Sign In
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-white border-t border-neutral-100 py-8 mt-16">
        <div className="max-w-5xl mx-auto px-4 text-center text-sm text-neutral-500">
          <p>© {new Date().getFullYear()} Luxe Nails. All rights reserved.</p>
          <p className="mt-1">3 locations to serve you · North · Downtown · Westside</p>
        </div>
      </footer>
    </div>
  );
}
