import { DISCOUNT_PERCENT, arNum, offerActive } from "../../../src/lib/offer";

const OfferBar = () => {
  // After the end date the banner closes instead of claiming the offer is still on.
  if (!offerActive()) return null;

  return (
    <div
      className="offer-bar text-center py-2.5 px-3 text-sm md:text-base font-bold z-50 relative"
      style={{ backgroundImage: "linear-gradient(90deg,#0a8a62,#12ce90,#0a8a62)", color: "#04231a" }}
    >
      🎆 عرض السنة الجديدة · <span dir="ltr">{arNum(DISCOUNT_PERCENT)}%</span> خصم
    </div>
  );
};

export default OfferBar;
