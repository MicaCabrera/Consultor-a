"use client";

import { useEffect } from "react";

/**
 * Touch screens: one swipe plays a whole transition.
 *
 * Below 1024px (phones, portrait tablets) there are two kinds of transition:
 *
 *  - The hero shutter and «Sobre mí»'s pinned photo are DRIVEN: inside them
 *    the page follows the finger and, on release, glides on to the end of the
 *    transition at a steady, watchable pace. The browser's own momentum never
 *    runs there: a flick's momentum used to cross the whole shutter in an
 *    instant, so only its end was seen.
 *  - The curtain into «Cómo funciona» scrolls natively; if a real swipe leaves
 *    it well open, the page glides on to its end. A tap, or a small drag over
 *    the categories above it, never does.
 *
 * From 1024px on touch screens every transition scrolls natively and is
 * completed when the swipe comes to rest inside it, as before.
 *
 * Only on touch devices (mouse and trackpad scrolling is unchanged), never
 * with reduced motion, and any new touch stops the glide at once.
 */

type Zone = {
  start: number;
  end: number;
  /** Follows the finger instead of scrolling natively. */
  driven?: boolean;
  /** Share of the zone a swipe must cross before it is completed. */
  from?: number;
};

const EDGE = 6; // px of tolerance at a zone's ends
const QUIET_MS = 120; // how long the page must be still before completing
const DRAG = 8; // px a finger must move to count as a drag, not a tap
const SWIPE = 24; // px the page must have moved to complete a native zone
const DRIVEN_MS = 2000; // glide time per screen inside a driven zone
// Page px per finger px there: a hard flick alone can't cross the transition.
const DRIVEN_GAIN = 0.7;
const NARROW = "(max-width: 1023.98px)";

/** Scroll ranges where a transition is playing, measured from the page. */
function zones(narrow: boolean): Zone[] {
  const vh = window.innerHeight;
  const top = (el: Element) => el.getBoundingClientRect().top + window.scrollY;
  const list: Zone[] = [];

  // Hero → «Sobre mí» shutter: from the top to where «Sobre mí» is revealed.
  const about = document.getElementById("sobre-mi");
  const revealed = about ? top(about) : 0;
  if (about) list.push({ start: 0, end: revealed, driven: narrow });

  // «Sobre mí»: the pinned photo (and, from 1024px, the text coming in). It
  // sits inside the shutter while that plays, so its page position isn't
  // measurable then: it starts scrolling where the shutter ends.
  const track = document.querySelector<HTMLElement>('[class*="h-[240vh]"]');
  if (about && track) list.push({ start: revealed, end: revealed + track.offsetHeight - vh, driven: narrow });

  if (!narrow) {
    // «Especialidades» rising over «Sobre mí».
    const specialties = document.getElementById("especialidades");
    if (specialties) list.push({ start: top(specialties) - vh, end: top(specialties) });
  }

  // «¿Para quién es?» uncovering «Cómo funciona».
  const clip = document.querySelector(".clip-curtain");
  if (clip) list.push({ start: top(clip) - vh, end: top(clip), from: narrow ? 0.3 : 0 });

  return list.filter((z) => z.end - z.start > EDGE * 2);
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** 0 → 1 starting at slope `v` (the finger's speed) and landing softly. */
const easeFrom = (t: number, v: number) => v * (t - 2 * t * t + t * t * t) + 3 * t * t - 2 * t * t * t;

export function SwipeTransitions() {
  useEffect(() => {
    const touch = window.matchMedia("(hover: none) and (pointer: coarse)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = window.matchMedia(NARROW);

    let touching = false;
    let startY = window.scrollY;
    let lastY = window.scrollY;
    let lastDir = 0;
    let timer = 0;
    let frame = 0;
    let target: number | null = null; // where the running glide goes
    let resume: number | null = null; // glide a touch has just interrupted

    // The finger: where it landed, and the zone it drives (once it drags).
    let fingerX = 0;
    let fingerY = 0;
    let moveY = 0;
    let moveAt = 0;
    let speed = 0; // px/ms, positive = towards the end of the page
    let drive: Zone | null = null;
    let dragged = false;
    let swiped = false; // the finger has moved, so it wasn't a tap
    let ignore = true;

    // The site scrolls smoothly by CSS; here each frame's position is set.
    const instant = (on: boolean) => {
      document.documentElement.style.scrollBehavior = on ? "auto" : "";
    };

    const stopGlide = () => {
      if (target === null) return;
      cancelAnimationFrame(frame);
      target = null;
      instant(false);
    };

    const glideTo = (to: number, driven = false, velocity = 0) => {
      stopGlide();
      const from = window.scrollY;
      const distance = to - from;
      if (Math.abs(distance) < 2) {
        instant(false);
        return;
      }
      const screens = Math.abs(distance) / window.innerHeight;
      // Native zones: about 0.75 s per screen, within bounds, so short and
      // long ones both feel natural. Driven ones: slower, to be watched.
      const duration = driven ? Math.max(500, screens * DRIVEN_MS) : Math.min(1400, Math.max(450, screens * 750));
      const slope = driven ? Math.min(1, Math.max(0, (velocity * duration) / distance)) : 0;
      const t0 = performance.now();
      target = to;
      instant(true);
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - t0) / duration));
        window.scrollTo(0, from + distance * (driven ? easeFrom(t, slope) : ease(t)));
        if (t < 1) frame = requestAnimationFrame(step);
        else {
          target = null;
          instant(false);
          startY = lastY = window.scrollY;
        }
      };
      frame = requestAnimationFrame(step);
    };

    const complete = () => {
      if (touching || target !== null || !touch.matches || reduced.matches) return;
      const y = window.scrollY;
      const zone = zones(narrow.matches).find((z) => y > z.start + EDGE && y < z.end - EDGE);
      if (!zone) {
        startY = y;
        return;
      }
      const moved = y - startY;
      const dir = Math.sign(moved) || lastDir;
      if (narrow.matches && !zone.driven) {
        // A tap or a small drag leaves the page where it is.
        const done = (y - zone.start) / (zone.end - zone.start);
        const enough = (dir > 0 ? done : 1 - done) >= (zone.from ?? 0);
        if (!swiped || Math.abs(moved) < SWIPE || !enough) return;
      }
      glideTo(dir < 0 ? zone.start : zone.end, zone.driven);
    };

    const onScroll = () => {
      if (target !== null || drive) return;
      const y = window.scrollY;
      if (y !== lastY) lastDir = Math.sign(y - lastY);
      lastY = y;
      window.clearTimeout(timer);
      timer = window.setTimeout(complete, QUIET_MS);
    };

    const onTouchStart = (event: TouchEvent) => {
      touching = true;
      resume = narrow.matches ? target : null;
      stopGlide();
      window.clearTimeout(timer);
      startY = lastY = window.scrollY;
      drive = null;
      dragged = false;
      swiped = false;
      speed = 0;
      const finger = event.touches[0];
      fingerX = finger.clientX;
      fingerY = moveY = finger.clientY;
      moveAt = event.timeStamp;
      // Not while pinching or zoomed in, nor inside the menu or the chat.
      ignore =
        event.touches.length > 1 ||
        !touch.matches ||
        reduced.matches ||
        !narrow.matches ||
        (window.visualViewport?.scale ?? 1) > 1.01 ||
        document.querySelector('[role="dialog"][aria-modal="true"]') !== null;
    };

    const onTouchMove = (event: TouchEvent) => {
      const finger = event.touches[0];
      const dy = fingerY - finger.clientY; // > 0: towards the end of the page
      if (Math.abs(dy) >= DRAG) swiped = true;
      if (ignore || event.touches.length > 1) return;
      if (!drive) {
        if (dy === 0) return;
        if (Math.abs(finger.clientX - fingerX) > Math.abs(dy)) {
          ignore = true; // sideways gesture
          return;
        }
        // The driven zone this drag moves into, if any.
        const y = startY;
        drive =
          zones(true).find((z) => z.driven && (dy > 0 ? y >= z.start - EDGE && y < z.end - EDGE : y > z.start + EDGE && y <= z.end + EDGE)) ??
          null;
        if (!drive || !event.cancelable) {
          drive = null;
          ignore = true; // native scroll from here on
          return;
        }
      }
      if (event.cancelable) event.preventDefault();
      const dt = event.timeStamp - moveAt;
      if (dt > 0) speed = 0.6 * ((moveY - finger.clientY) / dt) + 0.4 * speed;
      moveY = finger.clientY;
      moveAt = event.timeStamp;
      if (!dragged && Math.abs(dy) < DRAG) return;
      if (!dragged) {
        dragged = true;
        instant(true);
      }
      window.scrollTo(0, Math.min(drive.end, Math.max(drive.start, startY + dy * DRIVEN_GAIN)));
    };

    const onTouchEnd = (event: TouchEvent) => {
      // The browser takes the touch over when it starts scrolling natively.
      if (event.type === "touchcancel") swiped = true;
      if (event.touches.length > 0) return;
      touching = false;
      window.clearTimeout(timer);
      const zone = drive;
      drive = null;
      if (zone && dragged) {
        // Let go: on to the end, the way the finger was going.
        if (event.timeStamp - moveAt > 80) speed = 0;
        const dir = Math.abs(speed) > 0.1 ? Math.sign(speed) : Math.sign(window.scrollY - startY);
        lastY = window.scrollY;
        glideTo(dir < 0 ? zone.start : zone.end, true, speed * DRIVEN_GAIN);
        return;
      }
      // A tap on a running glide: it goes on.
      if (resume !== null && Math.abs(window.scrollY - startY) < DRAG) {
        const to = resume;
        resume = null;
        glideTo(to, true);
        return;
      }
      timer = window.setTimeout(complete, QUIET_MS);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    // Not passive: inside a driven zone it replaces the native scroll.
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      stopGlide();
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, []);

  return null;
}
