import Link from "next/link";
import { playerPath } from "@/data/catalog";
import { alphabeticalSort, playerSections, type CatalogQuery, type PlayerSection } from "@/data/directory";
import { getPlayerDirectory } from "@/server/public-directory";
import { CatalogCard, CatalogFilters, CatalogMasthead, CatalogSelect, EmptyCatalog, optionList } from "./public-directory";
import styles from "./public-directory.module.css";

export const playerDescriptions: Record<PlayerSection, string> = {
  all: "Temukan profil berdasarkan nama, negara, tur, atau merek raket dalam setup terbaru.",
  atp: "Telusuri setup dan raket yang tercatat untuk para pemain ATP.",
  wta: "Telusuri setup dan raket yang tercatat untuk para pemain WTA.",
  indonesia: "Telusuri profil, raket, dan catatan setup pemain Indonesia.",
};

export async function PlayerDirectory({ section, searchParams }: {
  section: PlayerSection;
  searchParams: Promise<CatalogQuery>;
}) {
  const current = playerSections[section];
  const { players, countries, tours, brands, selected } = await getPlayerDirectory(section, await searchParams);

  return (
    <div className={styles.page}>
      <CatalogMasthead title={current.title} description={playerDescriptions[section]} />
      <div className="container">
        <nav aria-label="Kategori pemain" className={styles.categoryNav}>
          {Object.values(playerSections).map(({ name, path }) => (
            <Link key={path} href={path} aria-current={path === current.path ? "page" : undefined}>{name}</Link>
          ))}
        </nav>
        <CatalogFilters path={current.path} q={selected.q} placeholder="Cari nama pemain" resultCount={`${players.length} pemain ditemukan`}>
          {section !== "indonesia" && <CatalogSelect label="Negara" name="country" value={selected.country} options={optionList(countries)} placeholder="Semua negara" />}
          {(section === "all" || section === "indonesia") && <CatalogSelect label="Tur" name="tour" value={selected.tour} options={optionList(tours)} placeholder="Semua tur" />}
          <CatalogSelect label="Merek raket" name="brand" value={selected.brand} options={optionList(brands)} placeholder="Semua merek" />
          <CatalogSelect label="Urutkan" name="sort" value={selected.sort} options={alphabeticalSort} />
        </CatalogFilters>

        {players.length > 0 ? (
          <ul className={styles.grid} aria-label="Hasil pemain">
            {players.map((player) => (
              <li key={player.slug}>
                <CatalogCard
                  title={player.name}
                  description={`${player.country} · ${player.tour}`}
                  subtitle={player.racket ? `${player.racket.brand} · ${player.racket.name}` : undefined}
                  image={player.portrait}
                  href={playerPath(player.slug)}
                  isDemo={player.isDemo}
                  portrait
                />
              </li>
            ))}
          </ul>
        ) : <EmptyCatalog title="Pemain belum ditemukan" description="Coba nama lain, reset filter, atau lihat kategori pemain lain." />}
      </div>
    </div>
  );
}
