import { Reveal } from "@/hooks/useScrollReveal";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const feedbackImages = Array.from({ length: 25 }, (_, i) => `/feedback/f${String(i + 1).padStart(2, "0")}.webp`);

const TestimonialsSection = () => {
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, direction: "rtl", align: "center", skipSnaps: false },
    [Autoplay({ delay: 2200, stopOnInteraction: false, stopOnMouseEnter: false })]
  );
  
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const scrollPrev = useCallback(() => emblaApi && emblaApi.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi && emblaApi.scrollNext(), [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
  }, [emblaApi, onSelect]);

  return (
    <section id="testimonials" className="py-6 md:py-12 px-2 md:px-4 bg-secondary/5">
      <div className="container mx-auto">
        <Reveal>
          <div className="text-center mb-10 md:mb-14">
            <span className="inline-block text-primary font-bold text-sm tracking-wider mb-3 bg-primary/10 px-4 py-1.5 rounded-full">
              تجارب حقيقية
            </span>
            <h2 className="text-3xl md:text-5xl font-black mb-4">آراء طلاب Speakozy</h2>
            <p className="text-muted-foreground text-center max-w-2xl mx-auto text-lg leading-relaxed">رسائل حقيقية من طلابنا — دوس على أي صورة عشان تكبّرها</p>
          </div>
        </Reveal>

        <Reveal delay={150}>
          <div className="relative max-w-6xl mx-auto px-8 md:px-12">
            
            <button
              onClick={scrollNext}
              className="absolute top-1/2 -translate-y-1/2 left-0 md:-left-4 z-10 bg-card border border-border rounded-full p-1.5 md:p-3 shadow-lg hover:bg-primary hover:text-primary-foreground hover:scale-110 transition-all duration-300"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-4 h-4 md:w-5 md:h-5" />
            </button>
            <button
              onClick={scrollPrev}
              className="absolute top-1/2 -translate-y-1/2 right-0 md:-right-4 z-10 bg-card border border-border rounded-full p-1.5 md:p-3 shadow-lg hover:bg-primary hover:text-primary-foreground hover:scale-110 transition-all duration-300"
              aria-label="Next slide"
            >
              <ChevronRight className="w-4 h-4 md:w-5 md:h-5" />
            </button>

            <div className="overflow-hidden p-4 -m-4" ref={emblaRef}>
              <div className="flex backface-hidden gap-3 md:gap-4 touch-pan-y">
                {feedbackImages.map((src, i) => (
                  <div key={src} className="flex-[0_0_42%] sm:flex-[0_0_26%] lg:flex-[0_0_16%] min-w-0">
                    <button
                      type="button"
                      onClick={() => setLightbox(i)}
                      className="block w-full bg-card border border-border rounded-2xl overflow-hidden shadow-sm hover:border-primary/50 transition-all duration-300"
                      aria-label={`رأي طالب ${i + 1}`}
                    >
                      <img src={src} alt={`رأي طالب ${i + 1}`} loading="lazy" className="w-full h-auto block" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </Reveal>
      </div>
      {lightbox !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            className="absolute top-4 right-4 text-white text-3xl leading-none"
            onClick={() => setLightbox(null)}
            aria-label="إغلاق"
          >
            ×
          </button>
          <img
            src={feedbackImages[lightbox]}
            alt={`رأي طالب ${lightbox + 1}`}
            className="max-h-[90vh] max-w-full rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
};

export default TestimonialsSection;

