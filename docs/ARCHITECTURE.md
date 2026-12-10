# Technical Architecture

## Recommendation

Gunakan modular monolith berbasis Next.js App Router dan TypeScript strict. Public pages dirender di server atau static generation untuk SEO; write operations berada pada protected admin routes. Satu PostgreSQL database menjadi source of truth.

## Proposed stack

- Next.js App Router, React, TypeScript strict.
- Tailwind CSS untuk tokens/layout; komponen headless atau shadcn hanya bila benar-benar membantu accessibility.
- PostgreSQL + Prisma ORM.
- Zod pada input boundaries.
- Vitest untuk unit/domain tests; Playwright untuk critical journeys dan visual smoke tests.
- Docker Compose hanya untuk local PostgreSQL bila diperlukan.
- CI: format, typecheck, tests, build, migration safety.

Versi dependency harus dipilih dan dipin saat Phase 2/3 setelah kompatibilitas lingkungan diverifikasi. Tidak ada dependency yang dipasang pada Phase 0.

## Deployment direction

Pengembangan dimulai secara lokal. AWS adalah preferensi saat ini untuk deployment mendatang. Evaluasi layanan untuk runtime Next.js dan PostgreSQL terkelola, region, estimasi biaya, serta kebutuhan Terraform di Phase 7 sebelum menentukan arsitektur deployment.

## Runtime boundaries

```text
Browser
  → Next.js routes (public SSR/SSG + admin UI)
    → application services / use cases
      → repository interfaces
        → Prisma adapters
          → PostgreSQL
```

- Public reads dapat di-cache dan direvalidate setelah publish.
- Admin writes menggunakan authenticated server actions/route handlers, schema validation, authorization, transaction, dan audit log.
- Search MVP memakai PostgreSQL indexes dan normalized fields; dedicated engine baru dipertimbangkan berdasarkan bukti kebutuhan.
- Images menggunakan optimized delivery dan explicit dimensions.

## Proposed folder structure

```text
src/
├── app/
│   ├── (public)/
│   ├── admin/
│   ├── api/
│   ├── sitemap.ts
│   └── robots.ts
├── components/
│   ├── ui/
│   └── editorial/
├── features/
│   ├── players/
│   ├── equipment/
│   ├── setups/
│   ├── search/
│   ├── comparison/
│   └── articles/
├── server/
│   ├── auth/
│   ├── db/
│   ├── repositories/
│   └── services/
├── schemas/
├── styles/
└── test/
prisma/
├── schema.prisma
├── migrations/
└── seed.ts
docs/
public/
```

## Non-functional standards

- Target WCAG 2.2 AA for critical flows.
- Core Web Vitals measured on representative mobile pages.
- Structured logs without secrets/PII; error monitoring added before production.
- Migrations reviewed and backed up; seed data never masquerades as verified production data.
- Security headers, rate limiting on admin/auth endpoints, dependency scanning, and least-privilege credentials before launch.

