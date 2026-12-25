import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { continueRender, delayRender } from "remotion";
import { fontsReady } from "./fonts";
import { placeZone, type SceneZone } from "./textZone";

/**
 * Safe-area guard: lays its children out in a centred column and, if they come out wider or taller than the
 * space allowed, scales the whole column down until it fits. Nothing can leave the frame or run under the
 * watermark, the captions or the app buttons, however long a script's text is.
 * The size is measured from layout (transforms and opacity don't count), so a scene keeps one steady scale from
 * its first frame to its last. Measured again once the fonts have loaded.
 */
export const FitBox: React.FC<{ maxWidth: number; maxHeight: number; gap?: number; maxGrow?: number; onPlaced?: (zone: SceneZone) => void; children: React.ReactNode }> = ({
  maxWidth,
  maxHeight,
  gap = 0,
  maxGrow = 1, // > 1 lets small content grow to fill the box (16:9), never past maxWidth × maxHeight
  onPlaced, // told where the words and the object lie on the page, for effects that keep clear of them
  children,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  const [handle] = useState(() => delayRender("FitBox: waiting for fonts"));

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const next = Math.min(maxGrow, maxWidth / Math.max(1, el.offsetWidth), maxHeight / Math.max(1, el.offsetHeight));
    setFit((prev) => (Math.abs(prev - next) > 0.002 ? next : prev));
    if (!onPlaced) return;
    const parts = [...el.children].filter((c): c is HTMLElement => c instanceof HTMLElement && c.offsetHeight > 0);
    const boxOf = (c: HTMLElement) => ({ left: c.offsetLeft, top: c.offsetTop, wide: c.offsetWidth, high: c.offsetHeight });
    const hero = parts.find((c) => c.matches("[data-scene-object]") || c.querySelector("[data-scene-object]"));
    const words = parts.filter((c) => c !== hero).map(boxOf);
    if (words.length) onPlaced(placeZone(maxWidth > 1000, { wide: el.offsetWidth, high: el.offsetHeight, fit: next, gap, hero: hero && boxOf(hero), words }));
  }, [maxWidth, maxHeight, maxGrow, gap, onPlaced]);

  useLayoutEffect(measure);

  useEffect(() => {
    let isLive = true;
    // our own promise, not document.fonts.ready: that one can resolve before the kit's fonts are registered, and
    // the box would keep a size measured with a fallback font. flushSync: the new scale is in the page before the
    // frame is released.
    fontsReady.then(() => {
      if (isLive) flushSync(measure);
      continueRender(handle);
    });
    return () => {
      isLive = false;
    };
  }, [handle, measure]);

  return (
    <div ref={ref} style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap, flexShrink: 0, scale: String(fit) }}>
      {children}
    </div>
  );
};
