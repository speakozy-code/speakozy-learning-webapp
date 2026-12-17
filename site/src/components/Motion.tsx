import { useEffect, useRef, type ReactNode } from "react";
import { useLocation } from "react-router-dom";

/** Thin green bar at the very top that fills as the page is scrolled. */
export const ScrollProgress = () => {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const p = h > 0 ? Math.min(1, window.scrollY / h) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={bar} className="scroll-progress" aria-hidden="true" />;
};

/** Fades each page in when the route changes (opacity only, so sticky/fixed children are never affected). */
export const RouteFade = ({ children }: { children: ReactNode }) => {
  const { pathname } = useLocation();
  return <div key={pathname} className="page-in">{children}</div>;
};
