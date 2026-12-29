# Beauty · Nail Salon Booking

![A nail salon booking flow and studio workspace](assets/readme/beauty-hero.svg)

> A salon website and management workspace for services, appointments, and studio operations.

Beauty is a nail salon booking project built with Next.js. The repository includes customer-facing and admin routes, database models, and integrations for authentication, payments, messaging, and image storage.

## Run locally

Requires Node.js and the configured PostgreSQL environment.

```bash
npm install
npm run dev
```

Use the scripts in `package.json` for database setup and production builds. Configure external service credentials in local environment files only.

## 工程方法

我做复杂系统坚持架构先行：先定边界与契约，再用类型检查、单元测试和 CI 持续验证规则；每一步都可检查，最后由人审阅实际结果。
