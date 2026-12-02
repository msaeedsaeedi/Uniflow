import { Martian_Mono, Mona_Sans } from "next/font/google";

/*
 * The app's two typefaces, from the landing page (ADR-020, ADR-041). Mona Sans (variable width:
 * condensed for the landing's headlines) has the plain voice of transit signage; Martian Mono's
 * numerals read like split-flap digits, so it is kept for times, codes and statuses. Both are
 * variable fonts: one file each covers every weight and width. Self-hosted by next/font, with
 * size-adjusted fallbacks so the swap doesn't shift the layout.
 */
export const sans = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], display: "swap", variable: "--font-mona" });
export const mono = Martian_Mono({ subsets: ["latin"], axes: ["wdth"], display: "swap", variable: "--font-martian" });
