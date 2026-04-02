import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { UserCog, Plus } from "lucide-react";

const ROLE_STYLES: Record<string, string> = {
  OWNER: "bg-purple-100 text-purple-700",
  MANAGER: "bg-blue-100 text-blue-700",
  TECHNICIAN: "bg-neutral-100 text-neutral-600",
};

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function StaffPage() {
  const stores = await prisma.store.findMany({
    where: { isActive: true },
    include: {
      staff: {
        where: { isActive: true },
        orderBy: [{ role: "asc" }, { name: "asc" }],
        include: {
          schedules: { orderBy: { dayOfWeek: "asc" } },
          _count: { select: { appointments: true } },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Staff</h1>
          <p className="text-neutral-500 text-sm mt-1">Manage technicians and their schedules</p>
        </div>
        <button className="flex items-center gap-2 bg-rose-500 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-rose-600 transition-colors">
          <Plus className="w-4 h-4" />
          Add Staff
        </button>
      </div>

      <div className="space-y-8">
        {stores.map((store) => (
          <div key={store.id}>
            <h2 className="text-base font-semibold text-neutral-700 mb-4 flex items-center gap-2">
              <span className="w-2 h-2 bg-rose-400 rounded-full" />
              {store.name}
              <span className="text-neutral-400 font-normal text-sm">({store.staff.length} staff)</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {store.staff.map((s) => {
                const workDays = s.schedules
                  .filter((sc) => !sc.isOff)
                  .map((sc) => DAY_LABELS[sc.dayOfWeek])
                  .join(", ");

                return (
                  <div key={s.id} className="bg-white rounded-2xl border border-neutral-200 p-4">
                    <div className="flex items-start gap-3 mb-3">
                      {s.avatarUrl ? (
                        <img src={s.avatarUrl} alt={s.name} className="w-10 h-10 rounded-full object-cover flex-shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center flex-shrink-0">
                          <UserCog className="w-5 h-5 text-neutral-400" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium text-neutral-900">{s.name}</p>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_STYLES[s.role] ?? ""}`}>
                            {s.role.charAt(0) + s.role.slice(1).toLowerCase()}
                          </span>
                        </div>
                        {s.email && <p className="text-xs text-neutral-400 truncate mt-0.5">{s.email}</p>}
                      </div>
                    </div>

                    {s.bio && <p className="text-xs text-neutral-500 mb-3 line-clamp-2">{s.bio}</p>}

                    <div className="text-xs text-neutral-500 space-y-1">
                      {workDays && (
                        <p>
                          <span className="text-neutral-400">Schedule: </span>
                          {workDays}
                        </p>
                      )}
                      <p>
                        <span className="text-neutral-400">Total appointments: </span>
                        {s._count.appointments}
                      </p>
                    </div>
                  </div>
                );
              })}

              {store.staff.length === 0 && (
                <div className="col-span-3 text-center py-8 text-neutral-400 text-sm bg-white rounded-2xl border border-neutral-200">
                  No staff at this location yet.
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
