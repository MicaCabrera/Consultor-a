import { Nav } from "@/components/nav";
import { SectionThemeProvider } from "@/components/section-theme";
import { HeroShutter } from "@/components/sections/hero-shutter";
import { Specialties } from "@/components/sections/specialties";
import { Consulting } from "@/components/sections/consulting";
import { Audience } from "@/components/sections/audience";
import { Process } from "@/components/sections/process";
import { FinalCta } from "@/components/sections/final-cta";
import { MistBackground } from "@/components/mist-background";
import { ClipReveal, CurtainReveal } from "@/components/curtain-reveal";
import type { Locale } from "@/lib/i18n";
import { SwipeTransitions } from "@/components/swipe-transitions";

// No Suspense boundaries around the blocks: in the prerendered HTML they make
// React send the content hidden and reveal it later by script, and that reveal
// sometimes never ran, leaving the page empty.
/** The landing page, in either language (app/(es)/page.tsx, app/(en)/en/page.tsx). */
export function Home({ locale }: { locale: Locale }) {
  return (
    <SectionThemeProvider>
      <Nav />
      {/* Touch screens: each swipe plays a whole transition */}
      <SwipeTransitions />
      {/* Fixed mist seen through the dark sections after the hero */}
      <MistBackground />
      <main id="contenido" tabIndex={-1} className="outline-none">
        {/* Anchor of the hero: the hero itself is pinned, so a link to it would
            land where its scroll ends («Sobre mí»), not at the top. */}
        <div id="inicio" aria-hidden />
        <HeroShutter />
        <Specialties />
        {/* «Consultoría» scrolls away and uncovers «¿Para quién es?» behind it */}
        <CurtainReveal cover={<Consulting locale={locale} />} revealed={<Audience locale={locale} />} />
        {/* «¿Para quién es?» (see-through) scrolls away and uncovers «Cómo funciona» */}
        <ClipReveal anchorId="como-funciona" revealed={<Process locale={locale} id={null} />} />
        <FinalCta locale={locale} />
      </main>
    </SectionThemeProvider>
  );
}
