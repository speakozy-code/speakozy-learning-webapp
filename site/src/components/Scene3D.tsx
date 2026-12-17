import { useEffect, useRef } from "react";
import { WEEKS, SESSIONS, GROUP_MIN, GROUP_MAX, LEVELS_COUNT, SESSION_HOURS, arNum } from "../../../src/lib/offer";

/**
 * A 3D ring of the course facts. It turns by itself, and the visitor can take over:
 * drag to spin it (it coasts after release), tap a card to bring it to the front.
 * Pure CSS 3D + one rAF loop that sleeps while the ring is off screen. No library.
 */
const faces = [
  { big: arNum(SESSIONS), small: "جلسات في الـLevel" },
  { big: arNum(WEEKS), small: "أسابيع" },
  { big: arNum(SESSION_HOURS), small: "ساعة للجلسة" },
  { big: `${arNum(GROUP_MIN)}–${arNum(GROUP_MAX)}`, small: "طلاب في المجموعة" },
  { big: arNum(LEVELS_COUNT), small: "Level" },
  { big: "Live", small: "أونلاين على Zoom" },
];

const AUTO_DEG_PER_SEC = 14; // idle spin
const BASE_TILT = -14; // resting X tilt

const Scene3D = () => {
  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const st = useRef({
    angle: 0, tilt: BASE_TILT, vel: 0, dragging: false, moved: 0,
    lastX: 0, lastY: 0, lastT: 0, target: null as number | null, idleAt: 0, visible: true, face: -1,
  });

  useEffect(() => {
    const el = root.current, rg = ring.current;
    if (!el || !rg) return;
    const s = st.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, prev = performance.now();

    const draw = () => { rg.style.transform = `rotateX(${s.tilt.toFixed(2)}deg) rotateY(${s.angle.toFixed(2)}deg)`; };
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (s.visible) {
        if (s.target !== null) {
          const d = s.target - s.angle;
          s.angle += d * Math.min(1, dt * 7);
          if (Math.abs(d) < 0.3) { s.angle = s.target; s.target = null; s.idleAt = now + 2500; }
        } else if (!s.dragging) {
          s.angle += s.vel * dt;
          s.vel *= Math.pow(0.04, dt); // coast, ~1s to settle
          if (Math.abs(s.vel) < 4 && now > s.idleAt && !reduced) s.angle += AUTO_DEG_PER_SEC * dt;
        }
        if (!s.dragging) s.tilt += (BASE_TILT - s.tilt) * Math.min(1, dt * 4);
        draw();
      }
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; prev = performance.now(); }, { threshold: 0 });
    io.observe(el);
    draw();
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  const down = (e: React.PointerEvent) => {
    const s = st.current;
    s.dragging = true; s.moved = 0; s.vel = 0; s.target = null;
    s.lastX = e.clientX; s.lastY = e.clientY; s.lastT = performance.now();
    const f = (e.target as HTMLElement).closest<HTMLElement>(".s3d-face");
    s.face = f ? Number(f.dataset.i) : -1;
    root.current?.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const s = st.current;
    if (!s.dragging) return;
    const now = performance.now();
    const dx = e.clientX - s.lastX, dy = e.clientY - s.lastY;
    s.moved += Math.abs(dx) + Math.abs(dy);
    s.angle += dx * 0.55;
    s.tilt = Math.max(-45, Math.min(12, s.tilt + dy * 0.2));
    const dt = Math.max(0.008, (now - s.lastT) / 1000);
    s.vel = Math.max(-900, Math.min(900, (dx * 0.55) / dt));
    s.lastX = e.clientX; s.lastY = e.clientY; s.lastT = now;
  };
  const up = () => {
    const s = st.current;
    if (!s.dragging) return;
    s.dragging = false;
    s.idleAt = performance.now() + 2500;
    if (s.moved < 6 && s.face >= 0) {
      // a tap: turn so that card faces the viewer (shortest way round)
      s.vel = 0;
      s.target = -s.face * 60 + 360 * Math.round((s.angle + s.face * 60) / 360);
    }
  };

  return (
    <div className="mb-10">
      <div
        ref={root}
        className="s3d"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        role="img"
        aria-label="حلقة ثلاثية الأبعاد بأرقام الكورس. اسحبها عشان تلفها."
      >
        <span className="s3d-orb s3d-orb-1" />
        <span className="s3d-orb s3d-orb-2" />
        <span className="s3d-orb s3d-orb-3" />
        <div className="s3d-stage">
          <div ref={ring} className="s3d-ring">
            {faces.map((f, i) => (
              <div key={f.small} data-i={i} className="s3d-face" style={{ ["--i" as string]: i }}>
                <b dir="ltr">{f.big}</b>
                <span>{f.small}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="s3d-hint" aria-hidden="true">👆 اسحب الكروت عشان تلفها، أو دوس على كارت يجيلك قدام</p>
    </div>
  );
};

export default Scene3D;
