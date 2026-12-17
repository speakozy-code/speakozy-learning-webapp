import { DISCOUNT_PERCENT, OFFER_PRICE, LIST_PRICE, arNum, offerActive } from "../../../src/lib/offer";

/** Scrolling offer strip. Gone after the end date. */
const OfferBar = () => {
  if (!offerActive()) return null;

  const items = [
    <span key="a">🎆 عرض السنة الجديدة</span>,
    <span key="b">خصم <span dir="ltr">{arNum(DISCOUNT_PERCENT)}%</span></span>,
    <span key="c"><b>{arNum(OFFER_PRICE)} جنيه</b> بدل <s>{arNum(LIST_PRICE)}</s></span>,
  ];
  // The same row twice, so the strip loops without a gap.
  const row = [0, 1, 2, 3].map((k) => (
    <span key={k} className="mq-item">
      {items}
      <span aria-hidden="true">❄</span>
    </span>
  ));

  return (
    <div
      className="offer-bar mq py-2.5 text-sm md:text-base font-bold z-50 relative"
      style={{ backgroundImage: "linear-gradient(90deg,#0a8a62,#12ce90,#0a8a62)", color: "#04231a", fontFamily: "'Jua','IBM Plex Sans Arabic',sans-serif" }}
      role="marquee"
      aria-label={`عرض السنة الجديدة، خصم ${arNum(DISCOUNT_PERCENT)}%، ${arNum(OFFER_PRICE)} جنيه بدل ${arNum(LIST_PRICE)}`}
    >
      <div className="mq-track" aria-hidden="true">
        <span className="inline-flex">{row}</span>
        <span className="inline-flex">{row}</span>
      </div>
    </div>
  );
};

export default OfferBar;
