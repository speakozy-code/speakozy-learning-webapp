import { Navbar } from "@/components/HeroSection";
import OfferBar from "@/components/OfferBar";

/** A plain page: title + text blocks. */
const InfoPage = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="min-h-screen">
    <OfferBar />
    <Navbar />
    <section className="py-12 px-4">
      <div className="container mx-auto max-w-3xl">
        <h1 className="text-3xl md:text-5xl font-black mb-6">{title}</h1>
        <div className="text-muted-foreground text-lg leading-relaxed space-y-4">{children}</div>
      </div>
    </section>
  </div>
);

export default InfoPage;

/** One titled rule inside an info page. */
export const Rule = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="rounded-2xl border border-border p-4">
    <h2 className="text-foreground font-bold text-xl mb-1">{title}</h2>
    <p>{children}</p>
  </div>
);
