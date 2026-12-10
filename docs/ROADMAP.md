# Prioritized Roadmap and Acceptance Criteria

## Phase 0 — Discovery and planning

**Status:** accepted on 9 December 2026.

Accepted when product scope, journeys, sitemap, visual direction, architecture, model, standards, risks, roadmap, and unresolved decisions are documented without installing application dependencies or provisioning infrastructure.

## Phase 1 — Design foundation

**Status:** design system and local preview delivered. The Product Owner supplied updated visual references and approved continuing to Phase 2.

Deliver tokens, typography, grids, navigation, image direction, responsive behaviors, and a design-system preview. Accepted after desktop/mobile visual review, contrast/focus checks, and Product Owner approval.

## Phase 2 — Frontend prototype

**Status:** prototype lokal terverifikasi dan siap ditinjau.

Build the homepage, player profile, and racket detail using clearly labeled typed mock data separated from UI. Include local search and links between player setup and retail equipment. Acceptance covers desktop, tablet, and mobile layouts, keyboard navigation, responsive imagery, successful and empty search states, TypeScript checks, and a production build. Review the revised visual direction before integrating real data.

## Phase 3 — Functional foundation

**Status:** migrasi dan seed PostgreSQL lokal, tiga halaman berbasis data, tes integrasi, serta pembaruan palet telah diverifikasi.

Add PostgreSQL, migrations, repositories, validation, seed fixtures, and connect representative player/equipment pages. Accepted when migrations run from empty DB, data boundaries are tested, unknown/conflicting claims render correctly, and no mock page is indexable.

## Phase 4 — Core product

**Status lokal.** Direktori, pencarian, filter, perbandingan, riwayat setup, sumber, dan artikel tersedia untuk review.

Deliver directory/search/filter, equipment directory, comparison, historical setups, source transparency, and articles as vertical slices. Each slice needs functional, error, empty, accessibility, SEO, and critical-path tests before the next begins.

## Phase 5 — Admin CMS

**Status lokal.** Satu editor dapat memakai pustaka media, mengelola draft dan publikasi beranda, katalog, dan artikel, serta melihat aktivitas publikasi. Multiuser dan galeri detail masih terbuka. [Checklist halaman dan fitur](../outputs/tennisspecs-checklist.md)

Deliver protected CRUD, evidence/claim workflow, preview/publish, authorization, and audit trail. Accepted when unauthorized access is blocked, validation prevents invalid publication, and content changes are traceable.

## Phase 6 — Production readiness

Complete security/accessibility/SEO/performance review, monitoring, backups, analytics, and runbooks. Accepted when critical findings are resolved, restore/rollback is documented, representative pages meet agreed budgets, and production build/tests pass.

## Phase 7 — Deployment

Evaluate AWS runtime, database, region, Terraform scope, and estimated operating cost. Approve the architecture, configure domain/HTTPS/CI/CD, deploy, monitor, and exercise rollback. No paid resource or public deployment without approval. Accepted when health, TLS, migrations, monitoring, backup, and rollback are verified.

## Phase 8 — Growth

Connect Search Console, validate keyword hypotheses, publish original content, and measure acquisition. AI-assisted output requires factual review and human publishing approval.

## Key risks and mitigations

- **Sparse or disputed pro specs:** launch fewer, better profiles; expose uncertainty and evidence.
- **Image rights:** secure licensed/editorial-safe assets before production; use marked placeholders in prototype.
- **Scope expansion:** approve vertical slices and defer out-of-scope features.
- **SEO thin pages:** index only substantive pages and gate drafts/mock data.
- **Infrastructure overbuild:** use managed services until scale or portfolio requirements justify more.
- **Editorial operations:** design claim/source workflow before increasing content volume.

