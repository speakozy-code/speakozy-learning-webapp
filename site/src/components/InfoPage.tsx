import { Navbar } from "@/components/HeroSection";
import OfferBar from "@/components/OfferBar";

/** A plain page: title + one paragraph. */
const InfoPage = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="min-h-screen">
    <OfferBar />
    <Navbar />
    <section className="py-12 px-4">
      <div className="container mx-auto max-w-3xl">
        <h1 className="text-3xl md:text-5xl font-black mb-6">{title}</h1>
        <p className="text-muted-foreground text-lg leading-relaxed">{children}</p>
      </div>
    </section>
  </div>
);

export default InfoPage;
