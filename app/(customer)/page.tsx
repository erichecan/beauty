import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { MapPin, Phone, Clock } from "lucide-react";

async function getStores() {
  return prisma.store.findMany({ where: { isActive: true }, orderBy: { name: "asc" } });
}

export default async function HomePage() {
  const stores = await getStores();

  return (
    <div className="bg-[#F5F5F7]">
      {/* Hero */}
      <section className="bg-white pt-24 pb-20 px-6 text-center">
        <p className="text-sm font-medium text-rose-500 tracking-widest uppercase mb-4">
          Online Booking
        </p>
        <h1 className="text-5xl sm:text-6xl font-bold text-neutral-900 tracking-tight leading-[1.08]">
          Beautiful nails,<br />
          <span className="text-rose-500">on your schedule.</span>
        </h1>
        <p className="mt-6 text-lg text-neutral-500 max-w-xl mx-auto leading-relaxed">
          Book at any of our 3 Seattle locations. Gel, acrylics, nail art — fully customizable.
        </p>
        <div className="mt-10 flex flex-wrap gap-3 justify-center">
          {["✓ 即时确认", "✓ 选择技师", "✓ 工艺自由组合", "✓ 会员积分返还"].map((f) => (
            <span key={f} className="text-sm text-neutral-500 bg-neutral-50 border border-neutral-200 px-4 py-1.5 rounded-full">
              {f}
            </span>
          ))}
        </div>
      </section>

      {/* Store cards */}
      <section className="max-w-5xl mx-auto px-6 py-20">
        <h2 className="text-2xl font-bold text-neutral-900 mb-2">选择门店</h2>
        <p className="text-neutral-400 mb-10 text-sm">选择距离您最近的门店，查看服务并预约</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {stores.length === 0 ? (
            <div className="col-span-3 py-20 text-center text-neutral-300 text-sm">
              门店信息准备中...
            </div>
          ) : (
            stores.map((store) => {
              const hours = store.workingHours as Record<string, { open: string; close: string; isOpen: boolean }>;
              const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
              const today = days[new Date().getDay()];
              const todayHours = hours?.[today];

              return (
                <Link
                  key={store.id}
                  href={`/${store.slug}`}
                  className="group bg-white rounded-3xl border border-neutral-100 hover:border-rose-200 hover:shadow-xl hover:shadow-rose-50 transition-all duration-300 overflow-hidden flex flex-col"
                >
                  {/* Top image area */}
                  <div className="h-40 bg-gradient-to-br from-rose-50 via-pink-50 to-neutral-50 flex items-center justify-center text-5xl">
                    💅
                  </div>

                  <div className="p-6 flex-1 flex flex-col">
                    <h3 className="font-semibold text-neutral-900 text-base mb-4">{store.name}</h3>

                    <div className="space-y-2.5 text-sm text-neutral-400 flex-1">
                      <div className="flex items-start gap-2.5">
                        <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0 text-neutral-300" />
                        <span>{store.address}, {store.city}</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Phone className="w-4 h-4 flex-shrink-0 text-neutral-300" />
                        <span>{store.phone}</span>
                      </div>
                      {todayHours && (
                        <div className="flex items-center gap-2.5">
                          <Clock className="w-4 h-4 flex-shrink-0 text-neutral-300" />
                          {todayHours.isOpen ? (
                            <span className="text-emerald-500">今日营业 {todayHours.open}–{todayHours.close}</span>
                          ) : (
                            <span className="text-neutral-300">今日休息</span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-6 pt-5 border-t border-neutral-50 flex items-center justify-between">
                      <span className="text-sm text-rose-500 font-medium">立即预约</span>
                      <span className="w-7 h-7 rounded-full bg-rose-50 flex items-center justify-center text-rose-400 group-hover:bg-rose-500 group-hover:text-white transition-all">
                        →
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </section>

      {/* Why section */}
      <section className="bg-white py-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-neutral-900 mb-16">为什么选择 Luxe Nails</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            {[
              { icon: "🎨", title: "工艺自由组合", desc: "上传灵感图片，选择专属工艺叠加，技师精准还原您的设计。" },
              { icon: "⭐", title: "会员积分体系", desc: "每次消费积分，消费满额自动升级，专属折扣持续回馈。" },
              { icon: "🗓️", title: "全程在线管理", desc: "预约、修改、取消均可在线完成，无需致电等待。" },
            ].map((item) => (
              <div key={item.title} className="flex flex-col items-center gap-4">
                <span className="text-5xl">{item.icon}</span>
                <h3 className="text-base font-semibold text-neutral-900">{item.title}</h3>
                <p className="text-sm text-neutral-400 leading-relaxed max-w-xs">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
