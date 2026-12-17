import { Link, useLocation } from "react-router-dom";
import { OFFER_PRICE, LIST_PRICE, DISCOUNT_PERCENT, WEEKS, SESSIONS, GROUP_MIN, GROUP_MAX, arNum, offerActive, offerLastDayLabel } from "../../../src/lib/offer";

const OfferBar = () => {
  const { pathname } = useLocation();
  // After the end date the banner closes instead of claiming the offer is still on.
  if (!offerActive()) return null;
  const bookTo = pathname === "/pricing" || pathname === "/register" ? "/register" : "/pricing";

  return (
    <div className="offer-bar bg-primary text-primary-foreground py-2.5 px-3 text-center text-sm font-bold z-50 relative leading-relaxed">
      <p className="text-base md:text-lg font-black">عرض السنة الجديدة — خصم <span dir="ltr">{arNum(DISCOUNT_PERCENT)}%</span></p>
      <p className="text-xs md:text-sm">{arNum(WEEKS)} أسابيع · {arNum(SESSIONS)} سيشنات · ساعتين للسيشن · من {arNum(GROUP_MIN)} لـ{arNum(GROUP_MAX)} طلاب</p>
      <p className="text-base md:text-lg">
        <span className="font-black">{arNum(OFFER_PRICE)} جنيه</span> بدل <span className="line-through">{arNum(LIST_PRICE)}</span>
      </p>
      <p className="text-xs md:text-sm">
        العرض لحد {offerLastDayLabel()}
        {" · "}
        <Link to={bookTo} className="underline decoration-primary-foreground/50 hover:decoration-primary-foreground">احجز الآن</Link>
      </p>
    </div>
  );
};

export default OfferBar;
