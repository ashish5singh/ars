export type GameInfo = {
  slug: string;
  title: string;
  blurb: string;
  color: string;
  href: string;
};

export const TUG_OF_WAR_SLUG = "tug-of-war";

export const games: GameInfo[] = [
  {
    slug: TUG_OF_WAR_SLUG,
    title: "Robot Tug of War",
    blurb: "Answer math. Pull the rope. Beat the space robots.",
    color: "#7c5cff",
    href: "/games/tug-of-war",
  },
];
