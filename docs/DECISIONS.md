# Decisions, Assumptions, and Open Questions

## Confirmed from the brief

- Indonesia-first responsive web app; public content requires no account.
- Pro player setups are the primary identity; accuracy and traceability outrank content volume.
- Homepage is premium editorial; profiles/equipment pages prioritize functional technical data.
- Only admins authenticate in MVP.
- SEO, mobile usability, accessibility, and historical/source records are architectural requirements.
- Modular monolith; no microservices or advanced infrastructure without evidence.
- Phase 0 precedes design and application implementation.

## Product Owner update — 9 December 2026

- Phase 0 is approved. The Product Owner supplied updated UI references and approved proceeding to Phase 2.
- The updated desktop direction uses electric blue and orange campaign imagery. Mobile detail screens use blue surfaces and lime highlights with compact statistics.
- AWS is the current preference for future deployment. The final hosting architecture, region, and infrastructure tooling remain open for Phase 7.

## Phase 2 implementation choices

- Use Next.js App Router and strict TypeScript for the local prototype. Keep the mock data in a separate module.
- Validate the journey with a homepage search, one fictional player profile, and one fictional racket detail page. The search covers the local fixtures.
- Use the score-app reference for mobile hierarchy and visual treatment. TennisSpecs remains focused on equipment and player setups.

## Reversible proposals

- Next.js modular monolith with managed PostgreSQL and Prisma.
- Search starts in PostgreSQL.
- Launch content prioritizes rackets and strings; other categories may have lighter coverage.
- Comparison supports up to three rackets.
- `/methodology` is a first-class trust page.

## Decisions requiring Product Owner approval

1. Production athlete imagery and licensing.
2. Which Indonesian and international players seed the first real dataset.
3. AWS service selection, region, estimated costs, and whether to use Terraform for the first deployment (Phase 7).
4. Admin authentication provider and contributor roles.
5. Editorial policy for estimates and conflicting sources.
6. Affiliate/retailer links: excluded from first release or included as neutral price references.
7. English rollout timing and URL strategy.

