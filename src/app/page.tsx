import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import DemoSearch from "@/components/demo-search";
import { isUploadedImage, playerPath, racketPath } from "@/data/catalog";
import { getHomepage, getSearchCatalog } from "@/server/catalog";
import styles from "./home.module.css";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [homepage, search] = await Promise.all([getHomepage(), getSearchCatalog()]);
  const featuredPlayers = homepage?.featuredPlayers ?? [];
  const featuredRackets = homepage?.featuredRackets ?? [];
  const featuredPlayer = featuredPlayers[0]?.player;
  const featuredRacket = featuredRackets[0]?.racket;

  return (
    <>
      {homepage ? <section className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.heroArt} aria-hidden="true" style={{
          "--hero-desktop-position": `${homepage.heroDesktopX}% ${homepage.heroDesktopY}%`,
          "--hero-mobile-position": `${homepage.heroMobileX}% ${homepage.heroMobileY}%`,
        } as CSSProperties}>
          <Image src={homepage.hero.path} alt="" fill preload sizes="100vw" unoptimized={isUploadedImage(homepage.hero.path)}/>
        </div>
        <div className={`container ${styles.heroInner}`}>
          <div className={styles.heroCopy}>
            <p className={`eyebrow ${styles.heroKicker}`}>{homepage.eyebrow}</p>
            <h1 id="hero-title">{homepage.headlinePrimary}<br/><span>{homepage.headlineSecondary}</span></h1>
            <p className={styles.heroLead}>{homepage.description}</p>
            <div className={styles.heroActions}>
              {featuredPlayer && <Link href={playerPath(featuredPlayer.slug)} className="button button-primary">Jelajahi setup</Link>}
              <Link href="#cari" className="button button-outline"><span className="search-mark" aria-hidden="true"/>Cari di TennisSpecs</Link>
            </div>
          </div>
          {featuredRacket && <Link href={racketPath(featuredRacket.slug)} className={styles.heroGear} aria-label={`Lihat detail raket ${featuredRacket.name}`}>
            <div className={styles.heroGearImage}><Image fill src={featuredRacket.image.path} alt="" sizes="90px" unoptimized={isUploadedImage(featuredRacket.image.path)}/></div>
            <div>
              <p className="eyebrow">{featuredRacket.isDemo ? "Raket simulasi" : "Raket pilihan"}</p>
              <strong>{featuredRacket.name}</strong>
              {featuredRacket.specs.length > 0 && <span>{featuredRacket.specs.map(({ value }) => value).join(" · ")}</span>}
            </div>
          </Link>}
        </div>
      </section> : (
        <section className="container missing-page">
          <h1>Jelajahi setup tenis.</h1>
          <p>Temukan profil pemain dan spesifikasi raket dari katalog.</p>
        </section>
      )}

      <section id="cari" aria-labelledby="search-title" className={styles.discovery}>
        <div className={`container ${styles.discoveryInner}`}>
          <div>
            <h2 id="search-title">Temukan setup.</h2>
            <p>Cari pemain, perlengkapan, merek, atau artikel.</p>
          </div>
          <DemoSearch {...search} />
        </div>
      </section>

      <section className={`container ${styles.featured}`} aria-labelledby="featured-title">
        <div className={styles.featuredIntro}>
          <h2 id="featured-title">DI BALIK<br/>PERMAINAN.</h2>
          <p>Mulai dari profil pemain, lalu telusuri spesifikasi raket retail yang terhubung dengan setup-nya.</p>
        </div>
        <div className={styles.featureGrid}>
          {featuredPlayers.length === 0 && <p id="pemain">Belum ada pemain unggulan.</p>}
          {featuredPlayers.map(({ player }, index) => <Link key={player.id} id={index === 0 ? "pemain" : undefined} href={playerPath(player.slug)} className={`${styles.feature} ${styles.playerFeature}`}>
            <div className={styles.featurePhoto}>
              <Image src={player.portrait.path} alt="" fill sizes="(max-width: 680px) 92vw, 38vw" unoptimized={isUploadedImage(player.portrait.path)}/>
            </div>
            <div className={styles.featureCopy}>
              <p className="eyebrow">{player.isDemo ? "Profil fiktif" : "Profil pemain"} · {player.country}</p>
              <h3>{player.name}</h3>
              <span>Lihat setup pemain</span>
            </div>
          </Link>)}
          {featuredRackets.length === 0 && <p id="raket">Belum ada raket unggulan.</p>}
          {featuredRackets.map(({ racket }, index) => <Link key={racket.id} id={index === 0 ? "raket" : undefined} href={racketPath(racket.slug)} className={`${styles.feature} ${styles.racketFeature}`}>
            <div className={styles.featurePhoto}>
              <Image src={racket.image.path} alt="" fill sizes="(max-width: 680px) 92vw, 55vw" unoptimized={isUploadedImage(racket.image.path)}/>
            </div>
            <div className={styles.featureCopy}>
              <p className="eyebrow">{racket.isDemo ? "Raket simulasi" : "Spesifikasi retail"} · {racket.brand}</p>
              <h3>{racket.name}</h3>
              <span>Lihat detail raket</span>
            </div>
          </Link>)}
        </div>
        <div className={styles.browseLinks}>
          <Link className="button button-outline" href="/players">Semua pemain</Link>
          <Link className="button button-outline" href="/players/indonesia">Pemain Indonesia</Link>
          <Link className="button button-outline" href="/rackets">Semua raket</Link>
          <Link className="button button-primary" href="/compare">Bandingkan raket</Link>
        </div>
      </section>

      <section className={styles.discoverMore} aria-labelledby="explore-title">
        <div className={`container ${styles.exploreGrid}`}>
          <div>
            <h2 id="explore-title">Perlengkapan tenis</h2>
            <ul className={styles.exploreLinks}>
              <li><Link href="/strings">Senar</Link></li><li><Link href="/shoes">Sepatu</Link></li>
              <li><Link href="/grips">Grip</Link></li><li><Link href="/accessories">Aksesori</Link></li>
              <li><Link href="/brands">Merek</Link></li>
            </ul>
          </div>
          <div>
            <h2>Panduan perlengkapan</h2>
            {search.articles.length ? <ul className={styles.articleLinks}>{search.articles.slice(0, 2).map((article) => (
              <li key={article.href}><Link href={article.href}>{article.name}</Link><p>{article.detail}</p></li>
            ))}</ul> : <p>Artikel yang sudah terbit akan tampil di sini.</p>}
            <Link className="button button-outline" href="/articles">Semua artikel</Link>
          </div>
        </div>
      </section>
    </>
  );
}
