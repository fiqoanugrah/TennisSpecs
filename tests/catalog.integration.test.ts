import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { getHomepage, getPublishedPlayer, getPublishedRacket, getSearchCatalog } from "../src/server/catalog";
import { getDb } from "../src/server/db";

const connection = process.env.TEST_DATABASE_URL;
if (!connection) throw new Error("Set TEST_DATABASE_URL to a migrated, seeded local test database.");
const url = new URL(connection);
if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || !url.pathname.endsWith("_test")) {
  throw new Error("Integration tests require a loopback PostgreSQL database ending in _test.");
}
process.env.DATABASE_URL = connection;

const db = getDb();
after(() => db.$disconnect());

test("reads reusable hero, featured entities, and the search index from PostgreSQL", async () => {
  const [home, index] = await Promise.all([getHomepage(), getSearchCatalog()]);
  assert.ok(home);
  assert.equal(home.hero.path, "/images/tennis-campaign-v2.jpg");
  assert.equal(home.featuredPlayers[0]?.player.slug, "nara-pradipta");
  assert.equal(home.featuredRackets[0]?.racket.slug, "axis-98");
  assert.ok(index.players.some(({ slug }) => slug === "nara-pradipta"));
  assert.ok(index.rackets.some(({ slug }) => slug === "axis-98"));
});

test("keeps retail specs, unknown values, and conflicting player claims distinct", async () => {
  const [player, racket] = await Promise.all([getPublishedPlayer("nara-pradipta"), getPublishedRacket("axis-98")]);
  assert.ok(player && racket);
  assert.equal(player.racket?.slug, "axis-98");
  assert.ok(racket.players.some(({ slug }) => slug === "nara-pradipta"));
  assert.equal(player.claims.find(({ label }) => label === "Berat tanpa senar")?.value, "315 g");
  const weight = racket.specs.find(({ key }) => key === "weight-unstrung");
  assert.equal(weight?.numericValue?.toNumber(), 305);
  assert.equal(weight?.unit, "g");

  const tension = player.claims.find(({ key }) => key === "tension-senar");
  assert.equal(tension?.status, "unknown");
  assert.equal(tension?.value, null);
  const balance = player.claims.find(({ key }) => key === "balance-tanpa-senar");
  assert.equal(balance?.hasConflict, true);
  assert.equal(balance?.value, "323 mm");
  assert.equal(balance?.alternatives[0]?.value, "326 mm");
  assert.notEqual(balance?.sources[0]?.id, balance?.alternatives[0]?.sources[0]?.id);
});

test("hides draft and future records from details, homepage, and search", async () => {
  const home = await getHomepage();
  assert.ok(home);
  const suffix = randomUUID().slice(0, 8);
  const fixture = await db.$transaction(async (tx) => {
    const player = await tx.player.create({ data: {
      slug: `draft-${suffix}`, name: "Draft", country: "Indonesia", tour: "Tunggal", hand: "Kanan",
      description: "Draft untuk test", portraitId: home.heroId,
    } });
    const racket = await tx.racket.create({ data: {
      slug: `future-${suffix}`, name: "Future", brand: "Test", description: "Jadwal untuk test", imageId: home.heroId,
      character: [], publishedAt: new Date("2099-01-01"),
    } });
    const draft = await tx.homepageRevision.create({ data: {
      headlinePrimary: "Draft", headlineSecondary: "Test", eyebrow: "Test", description: "Draft untuk test", heroId: home.heroId,
      featuredPlayers: { create: { playerId: player.id, position: 0 } },
      featuredRackets: { create: { racketId: racket.id, position: 0 } },
    } });
    return { player, racket, draft };
  });

  try {
    assert.equal(await getPublishedPlayer(fixture.player.slug), null);
    assert.equal(await getPublishedRacket(fixture.racket.slug), null);
    assert.equal(await getPublishedPlayer("Invalid Slug!"), null);
    assert.equal((await getHomepage())?.id, home.id);
    const index = await getSearchCatalog();
    assert.ok(!index.players.some(({ slug }) => slug === fixture.player.slug));
    assert.ok(!index.rackets.some(({ slug }) => slug === fixture.racket.slug));
  } finally {
    await db.$transaction([
      db.homepageRevision.delete({ where: { id: fixture.draft.id } }),
      db.player.delete({ where: { id: fixture.player.id } }),
      db.racket.delete({ where: { id: fixture.racket.id } }),
    ]);
  }
});

test("enforces one primary claim per key and requires unknown values to be null", async () => {
  const setup = await db.playerSetup.findFirstOrThrow({ where: { player: { slug: "nara-pradipta" } } });
  await assert.rejects(db.setupClaim.create({ data: {
    setupId: setup.id, key: "balance-tanpa-senar", label: "Balance", value: "321 mm", status: "REPORTED",
    note: "Duplikat untuk test", position: 20,
  } }), /unique|duplicate/i);
  await assert.rejects(db.setupClaim.create({ data: {
    setupId: setup.id, key: "invalid", label: "Invalid", value: "1", status: "UNKNOWN",
    note: "Nilai unknown tidak valid", position: 21,
  } }), /constraint|value_check/i);
});
