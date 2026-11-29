import { Galada, JetBrains_Mono, Kalam, Literata, Noto_Serif_Bengali } from "next/font/google";

// Latin faces first; Bengali glyphs fall through to the Bengali faces in the CSS stacks.
const literata = Literata({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const bengali = Noto_Serif_Bengali({ subsets: ["bengali"], variable: "--font-body-bn", display: "swap" });
const kalam = Kalam({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-hand", display: "swap" });
const galada = Galada({ subsets: ["bengali"], weight: "400", variable: "--font-hand-bn", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const fontVars = [literata, bengali, kalam, galada, mono].map((f) => f.variable).join(" ");

/** Applies a saved light/dark choice before first paint, so the page never flashes the wrong theme. */
export const themeScript = `try{var t=localStorage.getItem("dev-notes-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
