import { Link } from "react-router-dom";
import { OFFER_PRICE, LIST_PRICE, DISCOUNT_PERCENT, OFFER_ENDS_MS, arNum, offerActive } from "../../../src/lib/offer";
import { waLink } from "../../../src/lib/contact";

/** First block of the home page while the New Year offer is on. Gone after the end date. */
const NewYearHero = () => {
  if (!offerActive()) return null;
  // The offer ends at the start of the new year, so that year is the one we are welcoming.
  const year = new Date(OFFER_ENDS_MS).getFullYear();
  return (
    <section className="px-4 pt-8 pb-6 md:pt-14">
      <div className="container mx-auto max-w-xl flex flex-col items-center text-center">
        <div dir="ltr" className="font-cairo text-2xl sm:text-3xl text-muted-foreground">Happy new year</div>
        <div
          dir="ltr"
          className="font-cairo leading-none text-[6.5rem] sm:text-[9rem] md:text-[11rem] bg-gradient-to-b from-primary to-primary/55 bg-clip-text text-transparent"
        >
          {year}
        </div>
        <h1 className="mt-2 text-3xl sm:text-4xl font-bold">السنة دي هتتكلم إنجليزي</h1>
        <p className="mt-3 text-lg text-muted-foreground leading-relaxed">
          مجموعات صغيرة وتفاعل وفيدباك ومساعدة لحد ما تتكلم بثقة.
        </p>

        <div className="mt-6 w-full rounded-3xl border-[1.5px] border-primary bg-card px-5 py-4 flex items-center justify-between">
          <div className="flex flex-col items-start">
            <span className="text-muted-foreground line-through">{arNum(LIST_PRICE)} جنيه</span>
            <span className="text-primary font-bold">
              خصم <span dir="ltr">{arNum(DISCOUNT_PERCENT)}%</span>
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-6xl font-bold leading-none">{arNum(OFFER_PRICE)}</span>
            <span className="text-xl text-muted-foreground">جنيه</span>
          </div>
        </div>

        <Link
          to="/register"
          className="mt-4 w-full inline-flex items-center justify-center rounded-2xl bg-primary text-primary-foreground text-xl font-bold py-4"
        >
          احجز الآن
        </Link>
        <a
          href={waLink("عايز أعمل تحديد مستوى مجاني")}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex items-center justify-center text-primary font-semibold text-lg px-4 py-3"
        >
          اعمل تحديد مستوى مجاني ←
        </a>
      </div>
    </section>
  );
};

export default NewYearHero;
