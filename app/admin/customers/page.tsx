import { prisma } from "@/lib/prisma";
import { formatCurrency, getMemberLevelLabel } from "@/lib/utils";
import { format } from "date-fns";
import Link from "next/link";
import { Search, UserPlus, Tag } from "lucide-react";
import { CustomerTagBadge } from "@/components/admin/CustomerTagBadge";

const LEVEL_STYLES: Record<string, string> = {
  REGULAR: "bg-neutral-100 text-neutral-600",
  SILVER: "bg-slate-200 text-slate-700",
  GOLD: "bg-amber-100 text-amber-700",
  DIAMOND: "bg-purple-100 text-purple-700",
};

// Fresha-style preset tag colors
const TAG_COLORS: Record<string, string> = {
  VIP: "bg-purple-100 text-purple-700 border-purple-200",
  "New Client": "bg-emerald-100 text-emerald-700 border-emerald-200",
  "Loyal": "bg-blue-100 text-blue-700 border-blue-200",
  "Nail Art Fan": "bg-pink-100 text-pink-700 border-pink-200",
  "Sensitive": "bg-amber-100 text-amber-700 border-amber-200",
  "Referred": "bg-teal-100 text-teal-700 border-teal-200",
  default: "bg-neutral-100 text-neutral-600 border-neutral-200",
};

export default async function CustomersPage(props: { params: Promise<Record<string, string>>; searchParams?: Promise<Record<string, string>> }) {
  const searchParams = await props.searchParams;
  const query = (searchParams?.q as string | undefined) ?? "";
  const levelFilter = searchParams?.level as string | undefined;
  const tagFilter = searchParams?.tag as string | undefined;

  const customers = await prisma.customer.findMany({
    where: {
      ...(query && {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
          { phone: { contains: query } },
        ],
      }),
      ...(levelFilter && { memberLevel: levelFilter as any }),
      ...(tagFilter && { tags: { has: tagFilter } }),
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      _count: { select: { appointments: true } },
    },
  });

  // Collect all unique tags for the filter dropdown
  const allTags = [...new Set(customers.flatMap((c) => c.tags))].sort();

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Clients</h1>
          <p className="text-neutral-500 text-sm mt-1">{customers.length} client{customers.length !== 1 ? "s" : ""}</p>
        </div>
      </div>

      {/* Filters — Fresha style */}
      <form className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search by name, email or phone..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400 bg-white"
          />
        </div>
        <select
          name="level"
          defaultValue={levelFilter ?? ""}
          className="px-3 py-2.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400 bg-white"
        >
          <option value="">All Levels</option>
          <option value="REGULAR">Regular</option>
          <option value="SILVER">Silver</option>
          <option value="GOLD">Gold</option>
          <option value="DIAMOND">Diamond</option>
        </select>
        {allTags.length > 0 && (
          <select
            name="tag"
            defaultValue={tagFilter ?? ""}
            className="px-3 py-2.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400 bg-white"
          >
            <option value="">All Tags</option>
            {allTags.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        )}
        <button
          type="submit"
          className="px-4 py-2.5 bg-neutral-900 text-white rounded-xl text-sm font-medium hover:bg-neutral-800 transition-colors"
        >
          Search
        </button>
      </form>

      {/* Client list — card style like Fresha */}
      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        {customers.length === 0 ? (
          <div className="p-12 text-center text-neutral-400">
            <p className="text-sm">No clients found.</p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {customers.map((c) => (
              <Link
                key={c.id}
                href={`/admin/customers/${c.id}`}
                className="flex items-center gap-4 px-5 py-4 hover:bg-neutral-50 transition-colors group"
              >
                {/* Avatar */}
                <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-sm font-bold text-rose-500 flex-shrink-0">
                  {c.name.charAt(0).toUpperCase()}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-neutral-900 text-sm truncate">{c.name}</p>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${LEVEL_STYLES[c.memberLevel]}`}>
                      {getMemberLevelLabel(c.memberLevel)}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400 mt-0.5">{c.email}{c.phone ? ` · ${c.phone}` : ""}</p>
                  {/* Tags */}
                  {c.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {c.tags.map((tag) => (
                        <span
                          key={tag}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${TAG_COLORS[tag] ?? TAG_COLORS.default}`}
                        >
                          <Tag className="w-2.5 h-2.5" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Stats */}
                <div className="hidden sm:flex items-center gap-6 flex-shrink-0 text-right">
                  <div>
                    <p className="text-xs text-neutral-400">Spent</p>
                    <p className="text-sm font-semibold text-neutral-900">{formatCurrency(c.totalSpent)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-400">Points</p>
                    <p className="text-sm font-semibold text-neutral-900">{c.pointBalance.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-400">Visits</p>
                    <p className="text-sm font-semibold text-neutral-900">{c._count.appointments}</p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-400">Joined</p>
                    <p className="text-sm text-neutral-500">{format(c.createdAt, "MMM d, yyyy")}</p>
                  </div>
                </div>

                <span className="text-neutral-300 group-hover:text-neutral-400 transition-colors">→</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
