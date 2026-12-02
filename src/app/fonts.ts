import { DM_Sans, Gentium_Plus } from "next/font/google";

export const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  // Only the weights the site uses (400 text, 500 titles, 600 labels).
  weight: ["400", "500", "600"],
  display: "swap",
});

// Running text (the font-text class); titles, menu and buttons stay in DM Sans.
export const gentium = Gentium_Plus({
  variable: "--font-gentium",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});
