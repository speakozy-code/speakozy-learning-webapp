import { useEffect, useRef, useState, type ReactNode } from "react";

/** A card that rises into view in 3D and then tilts toward the pointer. Pure CSS 3D, no library. */
const Tilt3D = ({ children, className = "", max = 9 }: { children: ReactNode; className?: string; max?: number }) => {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const move = (e: React.PointerEvent) => {
    const el = inner.current;
    if (!el || e.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", `${(-py * max).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(px * max).toFixed(2)}deg`);
    el.style.setProperty("--gx", `${((px + 0.5) * 100).toFixed(0)}%`);
    el.style.setProperty("--gy", `${((py + 0.5) * 100).toFixed(0)}%`);
  };
  const leave = () => {
    const el = inner.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  return (
    <div ref={outer} className={`t3d-rise ${shown ? "t3d-in" : ""} ${className}`}>
      <div ref={inner} className="t3d-tilt" onPointerMove={move} onPointerLeave={leave}>
        {children}
        <span className="t3d-glare" aria-hidden="true" />
      </div>
    </div>
  );
};

export default Tilt3D;
