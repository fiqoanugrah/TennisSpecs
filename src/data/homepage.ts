export const editorialHero = "/images/tennis-editorial-hero.webp";

export function homepageHeroPath(hero: { path: string; alt: string }) {
  // The original seeded decorative asset is shared by draft revisions.
  return hero.path === "/images/tennis-campaign-v2.jpg" && hero.alt === "" ? editorialHero : hero.path;
}

export function homepageHeading({ headlinePrimary, headlineSecondary }: {
  headlinePrimary: string;
  headlineSecondary: string;
}) {
  if (headlinePrimary === "KNOW YOUR GEAR." && headlineSecondary === "OWN YOUR GAME.") {
    return { primary: "Know your gear.", secondary: "Own your game." };
  }
  return { primary: headlinePrimary, secondary: headlineSecondary };
}
