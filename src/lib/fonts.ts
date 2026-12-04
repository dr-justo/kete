import { Hanken_Grotesk, Spline_Sans_Mono, Young_Serif } from "next/font/google";

/** Headings: a sturdy serif with the weight of something cut into wood. */
export const young = Young_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-young",
  display: "swap",
});

/** Reading text and controls. */
export const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-hanken",
  display: "swap",
});

/** Seed counts and the notation of moves. */
export const spline = Spline_Sans_Mono({
  subsets: ["latin"],
  variable: "--font-spline",
  display: "swap",
});
