import type { Metadata } from "next";
import "./globals.css";
import { dmSans, gentium } from "./fonts";
import { Button } from "@/components/button";

export const metadata: Metadata = {
  title: "Página no encontrada — César Vidal Scasso",
};

// 404 of the whole site. It renders without the layouts, so the language of
// the visit isn't known: Spanish first, English under it. The custom cursor
// isn't mounted here, so the normal one is used.
export default function GlobalNotFound() {
  return (
    <html lang="es-AR" className={`${dmSans.variable} ${gentium.variable} h-full antialiased`}>
      <body style={{ cursor: "auto" }} className="bg-bg-dark text-fg-dark">
        <main data-theme="dark" className="full-screen flex flex-col items-center justify-center px-6 text-center">
          <p className="text-lg font-semibold tracking-tight">
            <span className="mr-[0.3em] text-accent">⊹</span>CVS
          </p>
          <h1 className="mt-10 text-4xl font-medium leading-[0.95] tracking-tight md:text-6xl">
            No encontramos esta página
          </h1>
          <p lang="en" className="mt-6 font-text text-base text-muted md:text-lg">
            We couldn’t find this page
          </p>
          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row">
            <Button href="/">Volver al inicio</Button>
            <span lang="en">
              <Button href="/en">Back to home</Button>
            </span>
          </div>
        </main>
      </body>
    </html>
  );
}
