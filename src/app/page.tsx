import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import DemoSearch from "@/components/demo-search";
import { isUploadedImage, playerPath, racketPath } from "@/data/catalog";
import { editorialHero, homepageHeading, homepageHeroPath } from "@/data/homepage";
import { getHomepage, getSearchCatalog } from "@/server/catalog";
import styles from "./home.module.css";

export const dynamic = "force-dynamic";

const categories = [
  { href: "/strings", label: "Senar" },
  { href: "/shoes", label: "Sepatu" },
  { href: "/grips", label: "Grip" },
  { href: "/accessories", label: "Aksesori" },
  { href: "/brands", label: "Merek" },
];

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <span className={styles.arrow} aria-hidden="true">{diagonal ? "↗" : "→"}</span>;
}

function FeatureCard({ id, href, kind, image, title, information, caption }: {
  id?: string;
  href: string;
  kind: "player" | "racket";
  image: string;
  title: string;
  information: string;
  caption: string;
}) {
  return (
    <Link id={id} href={href} className={`${styles.feature} ${styles[kind]}`}>
      <Image className={styles.featurePhoto} src={image} alt="" fill sizes="(max-width: 680px) 90vw, 35vw"
        unoptimized={isUploadedImage(image)} />
      <span className={styles.featureLabel}>{information}</span>
      <div className={styles.featureCopy}>
        <div><h3>{title}</h3><p>{caption}</p></div>
        <Arrow diagonal />
      </div>
    </Link>
  );
}

export default async function Home() {
  const [homepage, search] = await Promise.all([getHomepage(), getSearchCatalog()]);
  const featuredPlayers = homepage?.featuredPlayers ?? [];
  const featuredRackets = homepage?.featuredRackets ?? [];
  const featuredPlayer = featuredPlayers[0]?.player;
  const heroImage = homepage ? homepageHeroPath(homepage.hero) : editorialHero;
  const heroPosition = homepage ? {
    "--hero-desktop-position": `${homepage.heroDesktopX}% ${homepage.heroDesktopY}%`,
    "--hero-mobile-position": `${homepage.heroMobileX}% ${homepage.heroMobileY}%`,
  } as CSSProperties : undefined;
  const heading = homepage ? homepageHeading(homepage) : null;

  return (
    <div className={styles.home}>
      <section className={`container ${styles.heroShell}`} aria-labelledby="hero-title">
        <div className={styles.hero} style={heroPosition}>
          <div className={styles.heroArt} aria-hidden="true">
            <Image src={heroImage} alt="" fill preload sizes="(max-width: 680px) 94vw, (max-width: 1600px) 96vw, 1510px"
              unoptimized={isUploadedImage(heroImage)} />
          </div>
          <div className={styles.heroInner}>
            <div className={styles.heroCopy}>
              {homepage && <p className={styles.heroKicker}>{homepage.eyebrow}</p>}
              <h1 id="hero-title">{heading ? <>{heading.primary}{" "}<span>{heading.secondary}</span></> : "Jelajahi setup tenis."}</h1>
              <p className={styles.heroLead}>{homepage?.description ?? "Temukan profil pemain dan spesifikasi raket dari katalog."}</p>
              <div className={styles.heroActions}>
                <Link href={featuredPlayer ? playerPath(featuredPlayer.slug) : "/players"} className={styles.lightButton}>Jelajahi setup <Arrow /></Link>
                <Link href="#cari" className={styles.heroSearch}>Cari di katalog</Link>
              </div>
            </div>
            <Link href="/strokes" className={styles.heroQuickLink}>
              <span>Gaya pukulan</span><Arrow diagonal />
            </Link>
          </div>
        </div>
      </section>

      <section className={`container ${styles.featured}`} aria-labelledby="featured-title">
        <div className={styles.featuredIntro}>
          <h2 id="featured-title">Di balik permainan.</h2>
          <p>Dari profil pemain ke detail raket dan senar yang membentuk setup mereka.</p>
          <div className={styles.browseLinks}>
            <Link href="/players" className={styles.darkButton}>Semua pemain <Arrow /></Link>
            <Link href="/compare" className={styles.textLink}>Bandingkan raket <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
        <div className={styles.featureGrid}>
          {featuredPlayers.map(({ player }, index) => (
            <FeatureCard key={player.id} id={index === 0 ? "pemain" : undefined} kind="player"
              href={playerPath(player.slug)} image={player.portrait.path} title={player.name}
              information={player.isDemo ? "Profil fiktif" : "Pemain pilihan"} caption="Lihat setup pemain" />
          ))}
          {featuredRackets.map(({ racket }, index) => (
            <FeatureCard key={racket.id} id={index === 0 ? "raket" : undefined} kind="racket"
              href={racketPath(racket.slug)} image={racket.image.path} title={racket.name}
              information={racket.isDemo ? "Raket simulasi" : "Spesifikasi retail"} caption="Lihat detail raket" />
          ))}
          {featuredPlayers.length === 0 && <Link href="/players" className={styles.collectionLink} id="pemain">Direktori pemain <Arrow diagonal /></Link>}
          {featuredRackets.length === 0 && <Link href="/rackets" className={styles.collectionLink} id="raket">Katalog raket <Arrow diagonal /></Link>}
        </div>
      </section>

      <section className={`container ${styles.strokeSection}`} aria-labelledby="stroke-title">
        <div className={styles.strokePanel}>
          <div className={styles.strokeArt} aria-hidden="true">
            <Image src="/images/tennis-campaign-v2.jpg" alt="" fill sizes="(max-width: 680px) 90vw, 47vw" />
          </div>
          <div className={styles.strokeCopy}>
            <h2 id="stroke-title">Lihat pukulannya lebih dekat.</h2>
            <p>Amati forehand dan backhand dari level lapangan, atau coba analisis forehand dari videomu sendiri.</p>
            <div className={styles.browseLinks}>
              <Link href="/strokes" className={styles.darkButton}>Buka galeri <Arrow /></Link>
              <Link href="/analysis/forehand" className={styles.textLink}>Analisis forehand <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
        </div>
      </section>

      <section id="cari" aria-labelledby="search-title" className={`container ${styles.discovery}`}>
        <div className={styles.discoveryPanel}>
          <div className={styles.discoveryHeader}>
            <h2 id="search-title">Jelajahi perlengkapan.</h2>
            <DemoSearch {...search} />
          </div>
          <ul className={styles.categories}>
            {categories.map(({ href, label }) => (
              <li key={href}><Link href={href}>{label} <Arrow diagonal /></Link></li>
            ))}
          </ul>
          <div className={styles.discoveryLinks}>
            <Link href="/rackets" className={styles.textLink}>Semua raket <span aria-hidden="true">↗</span></Link>
            <Link href="/players/indonesia" className={styles.textLink}>Pemain Indonesia <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      </section>

      <section className={`container ${styles.journal}`} aria-labelledby="journal-title">
        <div>
          <h2 id="journal-title">Panduan tenis.</h2>
          <Link href="/articles" className={styles.textLink}>Semua artikel <span aria-hidden="true">↗</span></Link>
        </div>
        {search.articles.length ? <ul className={styles.articleLinks}>{search.articles.slice(0, 2).map((article) => (
          <li key={article.href}>
            <Link href={article.href}>{article.name}</Link>{article.isDemo && <span className={styles.articleDemo}>Simulasi</span>}
            <p>{article.detail}</p>
          </li>
        ))}</ul> : <p>Artikel yang sudah terbit akan tampil di sini.</p>}
      </section>
    </div>
  );
}
