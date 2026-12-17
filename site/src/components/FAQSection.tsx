import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/hooks/useScrollReveal";
import { FAQS } from "@/lib/faq";

const FaqList = () => (
  <ul className="space-y-3 list-none p-0 m-0">
    {FAQS.map((f) => (
      <li key={f.q} className="bg-card border border-border rounded-xl px-5 py-5 md:px-6">
        <h3 className="font-bold text-base md:text-lg mb-2">{f.q}</h3>
        <p className="text-muted-foreground leading-relaxed">{f.a}</p>
      </li>
    ))}
  </ul>
);

const FAQSection = ({ id = "faq", asPage = false }: { id?: string; asPage?: boolean }) => (
  <section id={id} className="py-12 px-3 md:px-4 bg-secondary/30 scroll-mt-24">
    <div className="container mx-auto max-w-3xl">
      <Reveal>
        <div className="text-center mb-10 md:mb-14">
          <span className="inline-block text-primary font-bold text-sm tracking-wider mb-3 bg-primary/10 px-4 py-1.5 rounded-full">
            استفسارات
          </span>
          {asPage ? <h1 className="text-3xl md:text-5xl font-black">أسئلة شائعة</h1> : <h2 className="text-3xl md:text-5xl font-black">أسئلة شائعة</h2>}
        </div>
      </Reveal>
      <FaqList />
      {!asPage && (
        <div className="text-center mt-8">
          <Link to="/faq" className="text-primary font-bold hover:underline">كل الأسئلة والتفاصيل ←</Link>
        </div>
      )}
    </div>
  </section>
);

type FinalCTAProps = {
  to?: string;
  ctaLabel?: string;
  subtitle?: string;
};

const FinalCTA = ({
  to = "/pricing",
  ctaLabel = "ابدأ رحلتك الآن ←",
  subtitle = "الباقي عليك خطوة واحدة — شوف الباقات وسجّل.",
}: FinalCTAProps) => (
  <section className="py-14 px-3 md:px-4 text-center relative overflow-hidden">
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-primary/5 rounded-full blur-[100px]" />
    <div className="container mx-auto max-w-2xl relative z-10">
      <Reveal>
        <span className="inline-block text-primary font-bold text-sm tracking-wider mb-4 bg-primary/10 px-4 py-1.5 rounded-full">
          مستني إيه؟
        </span>
        <h2 className="text-4xl md:text-6xl font-black mb-8 leading-snug">
          <span className="block mb-3">بطل تأجيل</span>
          <span className="block text-gradient pb-2 md:pb-4">وخد الخطوة</span>
        </h2>
        <p className="text-muted-foreground mb-14 text-lg">{subtitle}</p>
        <Link to={to}>
          <Button variant="hero" size="lg" className="text-lg px-12 py-7">{ctaLabel}</Button>
        </Link>
      </Reveal>
    </div>
  </section>
);

export { FAQSection, FinalCTA };
