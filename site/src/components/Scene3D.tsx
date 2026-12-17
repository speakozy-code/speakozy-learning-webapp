import { WEEKS, SESSIONS, GROUP_MIN, GROUP_MAX, LEVELS_COUNT, SESSION_HOURS, arNum } from "../../../src/lib/offer";

/** A slowly turning 3D ring of the course facts, with floating glow orbs behind it. Decorative (the facts are repeated in the list below). */
const faces = [
  { big: arNum(SESSIONS), small: "جلسات في الـLevel" },
  { big: arNum(WEEKS), small: "أسابيع" },
  { big: arNum(SESSION_HOURS), small: "ساعة للجلسة" },
  { big: `${arNum(GROUP_MIN)}–${arNum(GROUP_MAX)}`, small: "طلاب في المجموعة" },
  { big: arNum(LEVELS_COUNT), small: "Level" },
  { big: "Live", small: "أونلاين على Zoom" },
];

const Scene3D = () => (
  <div className="s3d" aria-hidden="true">
    <span className="s3d-orb s3d-orb-1" />
    <span className="s3d-orb s3d-orb-2" />
    <span className="s3d-orb s3d-orb-3" />
    <div className="s3d-stage">
      <div className="s3d-ring">
        {faces.map((f, i) => (
          <div key={f.small} className="s3d-face" style={{ ["--i" as string]: i }}>
            <b dir="ltr">{f.big}</b>
            <span>{f.small}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export default Scene3D;
