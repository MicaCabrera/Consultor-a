"use client";

import "./globals.css";
import { es } from "@/lib/i18n/es";
import { en } from "@/lib/i18n/en";

// Last resort, when a root layout itself fails: no language is known here, so
// both are shown. The custom cursor isn't mounted, so the normal one is used.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="es-AR">
      <body style={{ cursor: "auto" }}>
        <title>César Vidal Scasso</title>
        <main data-theme="dark" className="full-screen flex flex-col items-center justify-center px-6 text-center">
          <h1 className="text-4xl font-medium tracking-tight">{es.ui.errorTitle}</h1>
          <p lang="en" className="mt-4 text-muted">
            {en.ui.errorTitle}
          </p>
          <button type="button" onClick={() => retry()} className="btn mt-10 px-7 py-3.5 text-[15px] font-medium">
            {es.ui.retry} / <span lang="en">{en.ui.retry}</span>
          </button>
        </main>
      </body>
    </html>
  );
}
