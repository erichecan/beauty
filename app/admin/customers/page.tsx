import { prisma } from "@/lib/prisma";
import { formatCurrency, getMemberLevelLabel } from "@/lib/utils";
import { format } from "date-fns";

const LEVEL_STYLES: Record<string, string> = {
  REGULAR: "bg-neutral-100 text-neutral-600",
  SILVER: "bg-slate-100 text-slate-600",
  GOLD: "bg-yellow-100 text-yellow-700",
  DIAMOND: "bg-blue-100 text-blue-700",
};

export default async function CustomersPage(props: { params: Promise<Record<string, string>>; searchParams?: Promise<Record<string, string>> }) {
  const searchParams = await props.searchParams;
  const query = (searchParams?.q as string | undefined) ?? "";
  const levelFilter = searchParams?.level as string | undefined;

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
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      _count: { select: { appointments: true } },
    },
  });

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-neutral-900">Customers</h1>
        <p className="text-neutral-500 text-sm mt-1">{customers.length} results</p>
      </div>

      {/* Filters */}
      <form className="flex flex-wrap gap-3 mb-6">
        <input
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Search name, email, phone..."
          className="px-3 py-2 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400 w-64"
        />
        <select
          name="level"
          defaultValue={levelFilter ?? ""}
          className="px-3 py-2 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
        >
          <option value="">All Levels</option>
          <option value="REGULAR">Regular</option>
          <option value="SILVER">Silver</option>
          <option value="GOLD">Gold</option>
          <option value="DIAMOND">Diamond</option>
        </select>
        <button
          type="submit"
          className="px-4 py-2 bg-neutral-900 text-white rounded-xl text-sm font-medium hover:bg-neutral-800"
        >
          Search
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-100 bg-neutral-50">
                <th className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wide">Customer</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wide">Level</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wide">Total Spent</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wide">Points</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wide">Wallet</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wide">Visits</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wide">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-neutral-50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-neutral-900">{c.name}</p>
                    <p className="text-xs text-neutral-400">{c.email}</p>
                    {c.phone && <p className="text-xs text-neutral-400">{c.phone}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${LEVEL_STYLES[c.memberLevel] ?? ""}`}>
                      {getMemberLevelLabel(c.memberLevel)}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-neutral-900">{formatCurrency(c.totalSpent)}</td>
                  <td className="px-4 py-3 text-neutral-700">{c.pointBalance.toLocaleString()} pts</td>
                  <td className="px-4 py-3 text-neutral-700">{formatCurrency(c.walletBalance)}</td>
                  <td className="px-4 py-3 text-neutral-600">{c._count.appointments}</td>
                  <td className="px-4 py-3 text-neutral-400 text-xs">{format(c.createdAt, "MMM d, yyyy")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {customers.length === 0 && (
          <div className="p-12 text-center text-neutral-400">
            No customers found.
          </div>
        )}
      </div>
    </div>
  );
}
