"use client";

import { useContent } from "@/components/locale-provider";

/** What visitors see if a page fails, in its language: a retry button and the mail. */
export function ErrorScreen({ retry }: { retry: () => void }) {
  const { ui, footer } = useContent();
  return (
    <main data-theme="dark" className="full-screen flex flex-col items-center justify-center px-6 text-center">
      <h1 className="text-4xl font-medium tracking-tight md:text-6xl">{ui.errorTitle}</h1>
      <p className="mt-6 font-text text-base text-muted md:text-lg">{ui.errorText}</p>
      <button
        type="button"
        data-cursor="link"
        onClick={() => retry()}
        className="btn mt-10 px-7 py-3.5 text-[15px] font-medium tracking-tight"
      >
        {ui.retry}
      </button>
      <a href={`mailto:${footer.email}`} data-cursor="link" className="mt-8 text-sm text-muted">
        {footer.email}
      </a>
    </main>
  );
}
