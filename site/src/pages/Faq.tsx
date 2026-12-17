import { Navbar } from "@/components/HeroSection";
import OfferBar from "@/components/OfferBar";
import { FAQSection, FinalCTA } from "@/components/FAQSection";

const Faq = () => (
  <div className="min-h-screen">
    <OfferBar />
    <Navbar />
    <div className="pt-4 md:pt-8">
      <FAQSection id="faq" asPage />
    </div>
    <FinalCTA to="/register" ctaLabel="سجّل الآن ←" subtitle="لسه عندك سؤال؟ كلّمنا على واتساب من الزرار اللي تحت." />
  </div>
);
export default Faq;
