import { Link } from "react-router-dom";
import { OFFER_PRICE, LIST_PRICE, arNum, offerActive, offerLastDayLabel } from "../../../src/lib/offer";
import { waLink } from "../../../src/lib/contact";

/** First block of the home page while the New Year offer is on. Gone after the end date. */
const NewYearHero = () => {
  if (!offerActive()) return null;
  return (
    <section className="px-4 pt-10 pb-6 md:pt-16">
      <div className="container mx-auto max-w-3xl text-center md:text-right">
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-black leading-[1.25] mb-4">
          سنة جديدة،<br />
          <span className="text-primary">إنجليزي جديد.</span>
        </h1>
        <p className="text-muted-foreground text-lg md:text-xl leading-relaxed mb-6">
          كورس المحادثة الجماعي مع Speakozy — مجموعات صغيرة وتفاعل حقيقي لحد ما تتكلم بثقة.
        </p>
        <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
          <span className="text-6xl md:text-7xl font-black text-primary leading-none">{arNum(OFFER_PRICE)}</span>
          <div className="text-right">
            <div className="text-xl font-bold">جنيه</div>
            <div className="text-muted-foreground line-through">بدل {arNum(LIST_PRICE)} جنيه</div>
          </div>
        </div>
        <p className="text-muted-foreground text-sm mb-6">العرض لحد {offerLastDayLabel()}</p>
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-center md:justify-start">
          <Link
            to="/register"
            className="inline-flex items-center justify-center rounded-2xl bg-primary text-primary-foreground text-xl font-bold px-10 py-4"
          >
            احجز الآن
          </Link>
          <a
            href={waLink("عايز أعمل تحديد مستوى مجاني")}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center text-primary font-semibold text-lg px-4 py-3"
          >
            اعمل تحديد مستوى مجاني ←
          </a>
        </div>
      </div>
    </section>
  );
};

export default NewYearHero;
