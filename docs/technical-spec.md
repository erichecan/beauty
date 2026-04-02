# 美甲店管理系统 - 实现方案（Phase 1 MVP）

## Context

客户拥有北美 3 家独立美甲门店，曾用 Fresha 但无法满足美甲行业特殊需求（叠加工艺/服务定制/美甲偏好档案/灵活提成）。
目标：从零搭建一套 Next.js 全栈系统，Phase 1 同步交付顾客预约端 + 管理后台。

确认参数：
- 市场：北美 → Stripe 支付 + Twilio SMS + SendGrid Email
- 顾客端：英文，管理端：中英双语
- 技术栈：Next.js 15 App Router + TypeScript + Prisma + PostgreSQL

---

## 技术栈

```
框架      Next.js 15 (App Router, TypeScript)
样式      Tailwind CSS + shadcn/ui
ORM       Prisma + PostgreSQL
认证      NextAuth.js v5 (Credentials + Google OAuth)
支付      Stripe
通知      Twilio SMS + Resend (Email)
文件上传  Cloudflare R2 (款式参考图)
部署      Vercel + Supabase (DB)
```

---

## 目录结构

```
/home/user/beauty/
├── app/
│   ├── (customer)/            # 顾客预约端（公开访问）
│   │   ├── page.tsx           # 首页 - 选门店
│   │   ├── [storeSlug]/
│   │   │   ├── page.tsx       # 门店主页 - 选服务
│   │   │   ├── book/
│   │   │   │   └── page.tsx   # 预约流程
│   │   │   └── confirm/
│   │   │       └── page.tsx   # 预约确认页
│   │   ├── account/           # 顾客账户（预约记录/积分/会员）
│   │   └── login/page.tsx
│   │
│   ├── (admin)/               # 管理后台（需认证）
│   │   ├── dashboard/         # 总览看板（老板看 3 店汇总）
│   │   ├── appointments/      # 预约日历管理
│   │   ├── customers/         # 顾客/会员管理
│   │   ├── staff/             # 员工管理
│   │   ├── services/          # 服务项目配置
│   │   ├── reports/           # 报表
│   │   └── settings/          # 门店设置
│   │
│   └── api/
│       ├── auth/[...nextauth]/ # NextAuth
│       ├── appointments/       # 预约 CRUD
│       ├── services/           # 服务项目
│       ├── customers/          # 顾客
│       ├── staff/              # 员工
│       ├── stores/             # 门店
│       ├── availability/       # 可用时段查询
│       ├── payments/           # Stripe webhooks
│       └── notifications/      # 发短信/邮件
│
├── prisma/
│   └── schema.prisma
├── components/
│   ├── ui/                    # shadcn/ui 基础组件
│   ├── booking/               # 预约流程组件
│   ├── calendar/              # 日历视图（管理端）
│   └── admin/                 # 后台专用组件
├── lib/
│   ├── prisma.ts              # DB client
│   ├── auth.ts                # NextAuth config
│   ├── stripe.ts              # Stripe client
│   ├── twilio.ts              # SMS
│   └── resend.ts              # Email
└── types/
    └── index.ts               # 共用 TypeScript 类型
```

---

## Prisma 数据模型

```prisma
model Store {
  id           String   @id @default(cuid())
  name         String
  slug         String   @unique
  address      String
  phone        String
  timezone     String   @default("America/New_York")
  workingHours Json     # { mon: {open:"09:00",close:"19:00"}, ... }
  staff        Staff[]
  workstations Workstation[]
  services     Service[]
  appointments Appointment[]
  createdAt    DateTime @default(now())
}

model Staff {
  id           String   @id @default(cuid())
  storeId      String
  store        Store    @relation(fields:[storeId], references:[id])
  name         String
  phone        String?
  email        String?
  role         Role     @default(TECHNICIAN)   # OWNER | MANAGER | TECHNICIAN
  bio          String?
  avatarUrl    String?
  isActive     Boolean  @default(true)
  commissions  Commission[]      # 按服务类型的提成比例
  schedules    StaffSchedule[]
  appointments Appointment[]
}

model Commission {
  id          String  @id @default(cuid())
  staffId     String
  staff       Staff   @relation(fields:[staffId], references:[id])
  serviceId   String?  # null = 默认提成
  rate        Decimal  # 0.30 = 30%
}

model StaffSchedule {
  id        String   @id @default(cuid())
  staffId   String
  staff     Staff    @relation(fields:[staffId], references:[id])
  dayOfWeek Int      # 0=Sunday ... 6=Saturday
  startTime String   # "09:00"
  endTime   String   # "18:00"
  isOff     Boolean  @default(false)
}

model Workstation {
  id       String @id @default(cuid())
  storeId  String
  store    Store  @relation(fields:[storeId], references:[id])
  name     String  # "Manicure Table 1"
  type     String  # MANICURE | PEDICURE
  isActive Boolean @default(true)
}

model Service {
  id          String  @id @default(cuid())
  storeId     String
  store       Store   @relation(fields:[storeId], references:[id])
  name        String
  category    String  # MANICURE | PEDICURE | NAIL_ART | REMOVAL
  description String?
  durationMin Int     # 分钟
  price       Decimal
  memberPrice Decimal?  # 会员价
  isActive    Boolean @default(true)
  addons      ServiceAddon[]
  appointments AppointmentService[]
}

model ServiceAddon {
  id          String  @id @default(cuid())
  serviceId   String
  service     Service @relation(fields:[serviceId], references:[id])
  name        String  # "Cat Eye Powder", "Hand-painted Art"
  durationMin Int     # 额外时长
  price       Decimal
  isActive    Boolean @default(true)
}

model Customer {
  id           String   @id @default(cuid())
  email        String   @unique
  phone        String?
  name         String
  passwordHash String?
  # 美甲专属档案
  nailShape    String?  # SQUARE | ROUND | ALMOND | COFFIN
  nailLength   String?  # SHORT | MEDIUM | LONG
  colorPrefs   String[] # ["red","nude","glitter"]
  nailNotes    String?  # 甲况备注（易断、薄层等）
  # 会员
  memberLevel  MemberLevel @default(REGULAR)
  totalSpent   Decimal  @default(0)
  pointBalance Int      @default(0)
  walletBalance Decimal @default(0)
  appointments Appointment[]
  transactions PointTransaction[]
  walletTxns   WalletTransaction[]
  createdAt    DateTime @default(now())
}

enum MemberLevel { REGULAR SILVER GOLD DIAMOND }

model Appointment {
  id          String   @id @default(cuid())
  storeId     String
  store       Store    @relation(fields:[storeId], references:[id])
  customerId  String
  customer    Customer @relation(fields:[customerId], references:[id])
  staffId     String?
  staff       Staff?   @relation(fields:[staffId], references:[id])
  workstationId String?
  workstation Workstation? @relation(fields:[workstationId], references:[id])
  date        DateTime     # 预约日期时间（UTC）
  endTime     DateTime     # 结束时间（根据服务时长计算）
  status      AppointmentStatus @default(PENDING)
  depositPaid Decimal  @default(0)
  totalPrice  Decimal
  notes       String?
  referenceImages String[] # 款式参考图 URL
  services    AppointmentService[]
  createdAt   DateTime @default(now())
}

enum AppointmentStatus { PENDING CONFIRMED CHECKED_IN COMPLETED CANCELLED NO_SHOW }

model AppointmentService {
  id            String  @id @default(cuid())
  appointmentId String
  appointment   Appointment @relation(fields:[appointmentId], references:[id])
  serviceId     String
  service       Service @relation(fields:[serviceId], references:[id])
  addons        AppointmentAddon[]
  priceSnapshot Decimal  # 下单时价格快照
}

model AppointmentAddon {
  id                   String @id @default(cuid())
  appointmentServiceId String
  appointmentService   AppointmentService @relation(fields:[appointmentServiceId], references:[id])
  addonId              String
  addon                ServiceAddon @relation(fields:[addonId], references:[id])
  priceSnapshot        Decimal
}

model PointTransaction {
  id         String   @id @default(cuid())
  customerId String
  customer   Customer @relation(fields:[customerId], references:[id])
  delta      Int       # +200 或 -500
  reason     String    # "PURCHASE" | "REFERRAL" | "BIRTHDAY" | "REDEEM" | "MANUAL"
  note       String?
  createdAt  DateTime @default(now())
}

model WalletTransaction {
  id         String   @id @default(cuid())
  customerId String
  customer   Customer @relation(fields:[customerId], references:[id])
  delta      Decimal   # 充值为正，消费为负
  reason     String
  createdAt  DateTime @default(now())
}
```

---

## API 路由清单（Phase 1）

| Method | Path | 说明 |
|--------|------|------|
| GET | /api/stores | 获取所有门店 |
| GET | /api/stores/[slug]/services | 获取门店服务项目+工艺 |
| GET | /api/availability | 查询可用时段（传 storeId+serviceIds+date）|
| POST | /api/appointments | 创建预约 |
| PATCH | /api/appointments/[id] | 修改/取消预约 |
| GET | /api/appointments | 管理端：查询预约列表（支持过滤）|
| POST | /api/payments/stripe/checkout | 创建定金支付 |
| POST | /api/payments/stripe/webhook | Stripe 回调 |
| GET | /api/customers/me | 当前顾客信息 |
| PUT | /api/customers/me | 更新顾客档案（甲型偏好等）|
| GET | /api/admin/staff | 员工列表 |
| POST | /api/admin/staff | 新建员工 |
| GET | /api/admin/reports/dashboard | 今日/本月看板数据 |
| POST | /api/notifications/reminder | 发预约提醒（Twilio/Resend）|

---

## 可用时段计算逻辑（核心算法）

```
输入：storeId, date, serviceIds (含 addons)
计算：
  1. 汇总服务+工艺总时长 totalMinutes
  2. 获取当日所有员工排班（StaffSchedule）
  3. 获取当日已有预约（同员工 + 同工位）
  4. 对每个 30min 时间槽：
     - 检查员工是否在班 && 该槽无冲突预约
     - 检查工位是否可用（按服务类型匹配 MANICURE/PEDICURE）
     - 检查 [slot, slot+totalMinutes] 范围内均无冲突
  5. 返回可用时槽列表 + 可接单员工
```

---

## 顾客预约流程（UI）

```
Step 1: 选门店（3 家门店卡片）
Step 2: 选服务（分类展示 + 工艺叠加勾选 + 价格实时累加）
Step 3: 上传/选择款式参考图（可选）
Step 4: 选日期 → 调接口获取可用时段 → 选时间
Step 5: 选技师（显示技师卡片 + 评分/简介，或选"Any Available"）
Step 6: 确认信息 + 登录/注册 + Stripe 定金支付（$20 定金，可选）
Step 7: 确认页 + 发送 SMS/Email 提醒
```

---

## 管理后台关键页面

| 页面 | 功能 |
|------|------|
| `/admin/dashboard` | 今日预约数、营业额、各店对比 |
| `/admin/appointments` | 日历视图（按技师/按工位切换），拖拽改时间 |
| `/admin/appointments/new` | 手动录入预约（电话预约） |
| `/admin/customers` | 顾客列表 + 美甲档案 + 消费记录 |
| `/admin/staff` | 员工档案 + 排班 + 提成设置 |
| `/admin/services` | 服务项目 + 工艺（Add-on）配置 |
| `/admin/settings` | 门店信息、工位配置、营业时间 |

---

## 关键依赖包

```json
{
  "dependencies": {
    "next": "15.x",
    "prisma": "^5",
    "@prisma/client": "^5",
    "next-auth": "^5 (beta)",
    "stripe": "^14",
    "twilio": "^5",
    "resend": "^3",
    "@aws-sdk/client-s3": "^3",    // Cloudflare R2 兼容
    "date-fns": "^3",
    "date-fns-tz": "^3",
    "@dnd-kit/core": "^6",          // 日历拖拽
    "react-hook-form": "^7",
    "zod": "^3",
    "tailwindcss": "^3",
    "@radix-ui/react-*": "latest"   // shadcn/ui 底层
  }
}
```

---

## Phase 1 实现步骤

1. **项目初始化**：`npx create-next-app` + shadcn/ui init + Prisma init
2. **数据库**：执行 schema migration，seed 3 家门店+测试数据
3. **认证**：NextAuth（顾客 Credentials/Google，管理员独立登录）
4. **服务配置 API**：Store / Service / Addon CRUD
5. **可用时段算法**：`/api/availability` 核心逻辑
6. **顾客预约流程**：Step 1-7 UI + API
7. **Stripe 定金**：checkout session + webhook 更新预约状态
8. **SMS/Email 通知**：预约确认 + 24h 提醒
9. **管理日历**：预约列表 + 日历视图 + 拖拽改时
10. **员工/服务后台 CRUD**：基础管理页面
11. **顾客档案**：美甲偏好字段 + 历史记录

---

## 验证方式

- 顾客端：走通「选门店→叠加工艺→上传参考图→选时段→Stripe定金支付→收SMS确认」完整流程
- 可用时段：创建 2 个重叠预约时验证后端拒绝
- 管理端：日历展示预约，拖拽换技师后数据库更新
- 多门店隔离：店长账户只能看本店数据
- 提成：服务完成后自动计算技师收入
