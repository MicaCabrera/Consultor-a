"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useNavThemeOverride } from "@/components/section-theme";

type Cover = { bottom: () => number; subscribe: (fn: () => void) => () => void };
const CoverContext = createContext<Cover | null>(null);

/**
 * `true` once at least `amount` of the element is uncovered and on screen.
 * Outside a curtain it is always `true`, so callers work the same anywhere.
 */
export function useUncovered(ref: React.RefObject<Element | null>, amount = 0) {
  const cover = useContext(CoverContext);
  const [uncovered, setUncovered] = useState(false);

  useEffect(() => {
    if (!cover) return;
    const check = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const top = Math.max(r.top, cover.bottom(), 0);
      const bottom = Math.min(r.bottom, window.innerHeight);
      const shown = r.height > 0 ? Math.max(0, bottom - top) / r.height : 0;
      // Enough of it on view, or as much as can ever fit on screen.
      const needed = Math.min(amount, window.innerHeight / Math.max(r.height, 1));
      setUncovered((prev) => prev || shown >= Math.max(needed, 0.0001));
    };
    check();
    return cover.subscribe(check);
  }, [cover, ref, amount]);

  return cover ? uncovered : true;
}

/**
 * Scroll-driven curtain between two sections: the previous one scrolls away
 * at normal speed while the revealed one stays still behind it, uncovered
 * from the bottom up. The section that leaves is see-through (it shows the
 * fixed mist), so it can't hide what is behind it: instead, the revealed
 * section is clipped, drawn only below the point where the previous one ends.
 *
 *   - This wrapper starts exactly where the previous section ends and clips
 *     everything outside its own box (clip-path: inset(0)). As it scrolls up,
 *     so does the edge of the clip.
 *   - Inside, the revealed section is sticky at the top of the screen and
 *     pulled up one screen (margin-top: -100svh), with a one-screen spacer
 *     after it: it stays still while the edge slides up over it, and is
 *     released exactly when it is fully uncovered. flow-root keeps that
 *     negative margin from collapsing into the wrapper.
 *
 * The scroll listener doesn't move anything. It only tells the revealed
 * section's in-view animations how much of each element is really uncovered,
 * and tells the nav which section is really under it.
 *
 * Clipped parts are neither painted nor clickable, so they never block the
 * section above. `anchorId` marks the point where the section is fully
 * uncovered, so links land on it rather than on the one still covering it.
 */
export function ClipReveal({ revealed, anchorId }: { revealed: React.ReactNode; anchorId?: string }) {
  const windowRef = useRef<HTMLDivElement>(null);
  const revealedRef = useRef<HTMLDivElement>(null);
  const setNavTheme = useNavThemeOverride();

  const listeners = useRef(new Set<() => void>());
  // Everything above the clip's edge is still covered.
  const bottom = useCallback(() => windowRef.current?.getBoundingClientRect().top ?? 0, []);
  const subscribe = useCallback((fn: () => void) => {
    listeners.current.add(fn);
    return () => listeners.current.delete(fn);
  }, []);
  const [gate] = useState<Cover>(() => ({ bottom, subscribe }));

  useEffect(() => {
    const onScroll = () => {
      listeners.current.forEach((fn) => fn());
      // While the revealed section is stuck near the nav but still covered,
      // the browser sees both it and the previous one in the nav's band: say
      // which one is really on top, the previous section until the clip's
      // edge has passed the band, then the revealed one.
      const w = windowRef.current;
      const r = revealedRef.current;
      if (!w || !r) return;
      const previous = w.previousElementSibling;
      const band = window.innerHeight * 0.15;
      const over = (el: Element) => {
        const box = el.getBoundingClientRect();
        return box.top <= band && box.bottom >= band;
      };
      const themeOf = (el: Element | null) => (el?.getAttribute("data-theme") ?? null) as "dark" | "light" | null;
      if (previous && over(previous)) setNavTheme(themeOf(previous));
      else if (over(r)) setNavTheme(themeOf(r.querySelector("section")));
      else setNavTheme(null);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      setNavTheme(null);
    };
  }, [setNavTheme]);

  return (
    <div ref={windowRef} className="clip-curtain">
      {anchorId ? <div id={anchorId} aria-hidden className="absolute inset-x-0 top-0 h-px" /> : null}
      <div ref={revealedRef} className="clip-curtain-revealed">
        <CoverContext.Provider value={gate}>{revealed}</CoverContext.Provider>
      </div>
      <div aria-hidden className="clip-curtain-spacer" />
    </div>
  );
}
