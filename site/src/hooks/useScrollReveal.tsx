import { useEffect, useRef, useState } from "react";

export const useScrollReveal = (threshold = 0.15) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, isVisible };
};

type Variant = "up" | "left" | "right" | "zoom" | "fade";
interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  variant?: Variant;
}

const HIDDEN: Record<Variant, string> = {
  up: "translateY(36px) scale(0.98)",
  left: "translateX(-48px)",
  right: "translateX(48px)",
  zoom: "scale(0.86)",
  fade: "none",
};

const prefersReduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const Reveal = ({ children, className = "", delay = 0, variant = "up" }: RevealProps) => {
  const { ref, isVisible } = useScrollReveal();
  const show = isVisible || prefersReduced();

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: show ? 1 : 0,
        transform: show ? "none" : HIDDEN[variant],
        transition: `opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms, transform 0.8s cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
};
