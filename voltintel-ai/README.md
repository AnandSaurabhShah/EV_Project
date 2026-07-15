# VoltIntel AI

VoltIntel AI is one Next.js 15 App Router + TypeScript application. There is no separate frontend server, backend server, WebSocket process, Docker service, Postgres service, or Python runtime required for the demo path.

## Local Development

```bash
npm install
npm run setup
npm run dev
```

`npm run setup` runs `prisma migrate dev --name init` and `prisma db seed`, creating the SQLite database at `./data/voltintel.db`. `npm run dev` starts Next.js only; `instrumentation.ts` auto-starts the in-process simulation singleton.

Local URL: `http://127.0.0.1:3010`.

Seeded demo password: `VoltIntel!2026`.

## Verification Checklist

- Login and demo-login both work from `/login`.
- Opening the Dashboard shows the SSE status pill turn `SSE open` within 2 seconds.
- At least one KPI value changes within 10 seconds without a manual refresh.
- Battery Intelligence is populated from Prisma data, not a hardcoded array.
- Brief connection loss shows a non-blocking `reconnecting...` pill that clears on `onopen`.
- A report can be generated and downloaded from Reports & Analytics.
- RBAC changes visible navigation and module access by seeded role.

## Test Commands

```bash
npm test
npx playwright test
```

The unit tests cover battery degradation, Weibull survival, SPC Cpk, supplier scoring, and every explainable TypeScript agent. The Playwright flow covers demo-login, live dashboard status, Battery Intelligence recommendations, Digital Twin replay scrubber, and report generation.
