export type GameInfo = {
  slug: string;
  title: string;
  blurb: string;
  color: string;
};

export const TUG_OF_WAR_SLUG = "tug-of-war";
export const MATH_MINES_SLUG = "math-mines";

export const games: GameInfo[] = [
  {
    slug: TUG_OF_WAR_SLUG,
    title: "Robot Tug of War",
    blurb: "Answer math. Pull the rope. Beat the space robots.",
    color: "#7c5cff",
  },
  {
    slug: MATH_MINES_SLUG,
    title: "Math Mines",
    blurb: "Open castle tiles, solve the mines, dress your warrior.",
    color: "#c2410c",
  },
];
