import "server-only";
import { createHash } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/server/db";

const draftId = "admin-home-draft";
const featureOrder = { position: "asc" } as const;
const revisionRelations = {
  hero: true,
  featuredPlayers: { orderBy: featureOrder, include: { player: { select: { name: true } } } },
  featuredRackets: { orderBy: featureOrder, include: { racket: { select: { name: true } } } },
} satisfies Prisma.HomepageRevisionInclude;

type Revision = Prisma.HomepageRevisionGetPayload<{ include: typeof revisionRelations }>;
type RevisionReader = Pick<Prisma.TransactionClient, "homepageRevision">;

type EditorInput = {
  eyebrow: string;
  headlinePrimary: string;
  headlineSecondary: string;
  description: string;
  featuredPlayerId: string;
  featuredRacketId: string;
  heroDesktopX: number;
  heroDesktopY: number;
  heroMobileX: number;
  heroMobileY: number;
};

function readDraft(db: RevisionReader) {
  return db.homepageRevision.findFirst({ where: { id: draftId, publishedAt: null }, include: revisionRelations });
}

function readPublished(db: RevisionReader) {
  return db.homepageRevision.findFirst({
    where: { publishedAt: { lte: new Date() } },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    include: revisionRelations,
  });
}

export function revisionFingerprint(revision: Revision) {
  const content = [
    revision.eyebrow, revision.headlinePrimary, revision.headlineSecondary, revision.description, revision.heroId,
    revision.heroDesktopX, revision.heroDesktopY, revision.heroMobileX, revision.heroMobileY,
    revision.featuredPlayers.map(({ playerId }) => playerId),
    revision.featuredRackets.map(({ racketId }) => racketId),
  ];
  return createHash("sha256").update(JSON.stringify(content)).digest("hex");
}

export async function loadHomeEditor() {
  const db = getDb();
  const where = { publishedAt: { lte: new Date() } };
  const select = { name: true, id: true, isDemo: true } as const;
  const [draft, published, players, rackets] = await Promise.all([
    readDraft(db), readPublished(db),
    db.player.findMany({ where, select, orderBy: [{ name: "asc" }, { id: "asc" }] }),
    db.racket.findMany({ where, select, orderBy: [{ name: "asc" }, { id: "asc" }] }),
  ]);
  return { draft, published, players, rackets };
}

function replaceFirst(selectedId: string, current: string[]) {
  return [...(selectedId ? [selectedId] : []), ...current.slice(1).filter((id) => id !== selectedId)];
}

export async function saveHomeEditor(input: EditorInput, heroId: string) {
  const { featuredPlayerId, featuredRacketId, ...text } = input;
  return getDb().$transaction(async (tx) => {
    const publishedAt = { lte: new Date() };
    const draft = await readDraft(tx);
    const player = featuredPlayerId ? await tx.player.findFirst({ where: { id: featuredPlayerId, publishedAt }, select: { id: true } }) : null;
    const racket = featuredRacketId ? await tx.racket.findFirst({ where: { id: featuredRacketId, publishedAt }, select: { id: true } }) : null;
    if ((featuredPlayerId && !player) || (featuredRacketId && !racket)) return false;

    const source = draft ?? await readPublished(tx);
    const players = replaceFirst(featuredPlayerId, source?.featuredPlayers.map(({ playerId }) => playerId) ?? []);
    const rackets = replaceFirst(featuredRacketId, source?.featuredRackets.map(({ racketId }) => racketId) ?? []);
    const featuredPlayers = players.map((playerId, position) => ({ playerId, position }));
    const featuredRackets = rackets.map((racketId, position) => ({ racketId, position }));

    if (draft) {
      await tx.featuredPlayer.deleteMany({ where: { homepageId: draftId } });
      await tx.featuredRacket.deleteMany({ where: { homepageId: draftId } });
      await tx.homepageRevision.update({
        where: { id: draftId, publishedAt: null },
        data: { ...text, heroId, featuredPlayers: { create: featuredPlayers }, featuredRackets: { create: featuredRackets } },
      });
    } else {
      await tx.homepageRevision.create({
        data: { id: draftId, ...text, heroId, featuredPlayers: { create: featuredPlayers }, featuredRackets: { create: featuredRackets } },
      });
    }
    return true;
  }, { isolationLevel: "Serializable" });
}

export async function publishHomeEditor(fingerprint: string) {
  return getDb().$transaction(async (tx) => {
    const draft = await readDraft(tx);
    if (!draft || revisionFingerprint(draft) !== fingerprint) return false;

    const now = new Date();
    const publishedPlayers = await tx.player.findMany({
      where: { id: { in: draft.featuredPlayers.map(({ playerId }) => playerId) }, publishedAt: { lte: now } }, select: { id: true },
    });
    const publishedRackets = await tx.racket.findMany({
      where: { id: { in: draft.featuredRackets.map(({ racketId }) => racketId) }, publishedAt: { lte: now } }, select: { id: true },
    });
    if (publishedPlayers.length !== draft.featuredPlayers.length || publishedRackets.length !== draft.featuredRackets.length) return false;

    await tx.homepageRevision.create({
      data: {
        eyebrow: draft.eyebrow,
        headlinePrimary: draft.headlinePrimary,
        headlineSecondary: draft.headlineSecondary,
        description: draft.description,
        heroId: draft.heroId,
        heroDesktopX: draft.heroDesktopX,
        heroDesktopY: draft.heroDesktopY,
        heroMobileX: draft.heroMobileX,
        heroMobileY: draft.heroMobileY,
        publishedAt: now,
        featuredPlayers: { create: draft.featuredPlayers.map(({ playerId, position }) => ({ playerId, position })) },
        featuredRackets: { create: draft.featuredRackets.map(({ racketId, position }) => ({ racketId, position })) },
      },
    });
    await tx.homepageRevision.delete({ where: { id: draftId, publishedAt: null } });
    return true;
  }, { isolationLevel: "Serializable" });
}
