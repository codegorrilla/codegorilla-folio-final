"use client";
import React, { useRef, useState, useEffect, useCallback } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

import Toolkit from "@/components/ui/Toolkit";
import SocialLinks from "@/components/ui/SocialLinks";
import { ParticleBust } from "@/components/anim/ParticleBust";

gsap.registerPlugin(ScrollTrigger);

const CAPTION_LINES = [
  "a decade of design instinct.",
  "engineered to feel right.",
  "crafting systems across the stack.",
  "obsessing over the experience in between.",
];

// Render caption line split into words and characters for gradient sweep & SplitText-style hover
const renderCaptionChars = (text) => {
  const words = text.split(" ");
  return words.map((word, wIdx) => (
    <React.Fragment key={wIdx}>
      <span className="caption-word inline-block whitespace-nowrap">
        {Array.from(word).map((char, cIdx) => (
          <span key={cIdx} className="caption-char inline-block">
            {char}
          </span>
        ))}
      </span>
      {wIdx < words.length - 1 && (
        <span className="caption-char caption-space inline-block">
          {"\u00A0"}
        </span>
      )}
    </React.Fragment>
  ));
};

export const TextGradientFill = () => {
  const containerRef = useRef(null);
  const captionLineRefs = useRef([]);
  const myStoryBtnRef = useRef(null);
  const mobileStoryBtnRef = useRef(null);

  // Hidden Detail Card & Backdrop refs
  const storyBackdropRef = useRef(null);
  const storyCardRef = useRef(null);

  const [isStoryOpen, setIsStoryOpen] = useState(false);

  // Split-character hover animation on desktop (>= 992px)
  const handleCaptionEnter = (el) => {
    if (!el || typeof window === "undefined" || window.innerWidth < 992) return;
    const chars = el.querySelectorAll(".caption-char");
    if (!chars.length) return;

    gsap.set(el, { perspective: 500 });
    gsap.to(chars, {
      rotationX: 360,
      duration: 0.75,
      stagger: 0.02,
      ease: "back.out(1.7)",
      overwrite: "auto",
    });
    gsap.to(chars, {
      keyframes: [
        { y: -6, duration: 0.18, ease: "power2.out" },
        { y: 0, duration: 0.35, ease: "bounce.out" },
      ],
      stagger: 0.02,
      overwrite: "auto",
    });
  };

  const handleCaptionLeave = (el) => {
    if (!el || typeof window === "undefined" || window.innerWidth < 992) return;
    const chars = el.querySelectorAll(".caption-char");
    if (!chars.length) return;

    gsap.to(chars, {
      rotationX: 0,
      y: 0,
      duration: 0.55,
      stagger: 0.015,
      ease: "power3.out",
      overwrite: "auto",
    });
  };

  // ── Scroll Entrance & Sticky Gradient Fill Timelines (Desktop Only >= 992px) ──
  useGSAP(
    () => {
      const aboutCard = containerRef.current?.closest(".sticky-card");
      if (!aboutCard) return;

      const lines = captionLineRefs.current.filter(Boolean);
      const mm = gsap.matchMedia();

      const measureLineOffsets = () => {
        lines.forEach((line) => {
          const lineRect = line.getBoundingClientRect();
          line.style.setProperty("--row-w", `${Math.max(1, lineRect.width)}px`);
          const charSpans = line.querySelectorAll(".caption-char");
          charSpans.forEach((span) => {
            const sRect = span.getBoundingClientRect();
            span.style.setProperty("--char-x", `${sRect.left - lineRect.left}px`);
          });
        });
      };

      // Desktop >= 992px: entrance, sticky gradient fill, and hover character layout measurement
      mm.add("(min-width: 992px)", () => {
        lines.forEach((line) => line.style.setProperty("--sweep", "0"));
        measureLineOffsets();

        // 1. Entrance: rows appear from bottom staggered in #333
        gsap.fromTo(
          lines,
          { y: 60, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            stagger: 0.14,
            ease: "power2.out",
            scrollTrigger: {
              trigger: aboutCard,
              start: "top bottom",
              end: "top top",
              scrub: 1,
            },
          },
        );

        // 2. Gradient Fill: while About remains sticky at top: 0, sweep #333 -> yellow
        const fillTl = gsap.timeline({
          scrollTrigger: {
            trigger: aboutCard,
            start: "top top",
            end: "+=2200",
            scrub: 0.8,
          },
        });

        const sweepProgress = { l0: 0, l1: 0, l2: 0, l3: 0 };
        const keys = ["l0", "l1", "l2", "l3"];

        lines.forEach((line, idx) => {
          const key = keys[idx];
          fillTl.fromTo(
            sweepProgress,
            { [key]: 0 },
            {
              [key]: 1,
              ease: "none",
              duration: 1,
              onUpdate: () => {
                line.style.setProperty("--sweep", sweepProgress[key]);
              },
            },
            "+=0.15",
          );
        });

        window.addEventListener("resize", measureLineOffsets);
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(measureLineOffsets);
        }

        return () => {
          window.removeEventListener("resize", measureLineOffsets);
        };
      });

      // Mobile / tablets < 992px: solid yellow text with no scroll sweep
      mm.add("(max-width: 991px)", () => {
        lines.forEach((line) => {
          line.style.removeProperty("--sweep");
          line.style.removeProperty("--row-w");
        });
        gsap.set(lines, { clearProps: "all" });
      });

      // Initial setup for hidden detail card & backdrop
      if (storyCardRef.current) {
        gsap.set(storyCardRef.current, {
          y: 150,
          scaleY: 1.5,
          scaleX: 0.8,
          opacity: 0,
          pointerEvents: "none",
        });
      }
      if (storyBackdropRef.current) {
        gsap.set(storyBackdropRef.current, {
          opacity: 0,
          pointerEvents: "none",
        });
      }

      return () => mm.revert();
    },
    { scope: containerRef },
  );

  // ── Tactile Magnetic Micro-Pull for Desktop 'My Story' Button ─────────────
  useEffect(() => {
    const btn = myStoryBtnRef.current;
    if (!btn) return;

    const btnXTo = gsap.quickTo(btn, "x", { duration: 0.35, ease: "power2.out" });
    const btnYTo = gsap.quickTo(btn, "y", { duration: 0.35, ease: "power2.out" });

    const handleMouseMove = (e) => {
      if (isStoryOpen || window.innerWidth < 992) return;
      const rect = btn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);

      const maxDist = 130;
      if (dist < maxDist) {
        const pull = Math.pow((maxDist - dist) / maxDist, 1.15);
        btnXTo(Math.max(-12, Math.min(12, dx * 0.22 * pull)));
        btnYTo(Math.max(-10, Math.min(10, dy * 0.22 * pull)));
      } else {
        btnXTo(0);
        btnYTo(0);
      }
    };

    const handleMouseLeave = () => {
      btnXTo(0);
      btnYTo(0);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [isStoryOpen]);

  // ── Jump Animation on click 'My Story' ────────────────────────────────────
  const openStory = useCallback(() => {
    setIsStoryOpen(true);
    const card = storyCardRef.current;
    const backdrop = storyBackdropRef.current;
    if (!card) return;

    gsap.killTweensOf([card, backdrop]);

    if (backdrop) {
      gsap.to(backdrop, {
        opacity: 1,
        duration: 0.35,
        ease: "power2.out",
        pointerEvents: "auto",
      });
    }

    gsap.fromTo(
      card,
      {
        y: 150,
        scaleY: 1.5,
        scaleX: 0.8,
        opacity: 0,
        pointerEvents: "auto",
      },
      {
        y: 0,
        scaleY: 1,
        scaleX: 1,
        opacity: 1,
        pointerEvents: "auto",
        duration: 1.2,
        ease: "elastic.out(1, 0.4)",
        overwrite: "auto",
      },
    );
  }, []);

  const closeStory = useCallback(() => {
    const card = storyCardRef.current;
    const backdrop = storyBackdropRef.current;
    if (!card) return;

    gsap.killTweensOf([card, backdrop]);

    if (backdrop) {
      gsap.to(backdrop, {
        opacity: 0,
        duration: 0.3,
        ease: "power2.in",
        pointerEvents: "none",
      });
    }

    gsap.to(card, {
      y: 120,
      scaleY: 1.35,
      scaleX: 0.85,
      opacity: 0,
      duration: 0.35,
      ease: "power2.in",
      pointerEvents: "none",
      onComplete: () => {
        setIsStoryOpen(false);
      },
    });
  }, []);

  // Close story on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isStoryOpen) {
        closeStory();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isStoryOpen, closeStory]);

  return (
    <div
      ref={containerRef}
      className="relative w-full flex-1 min-h-[86vh] flex flex-col justify-between select-none"
    >
      {/* ── Primary About Section Canvas ────────────────────────────────────── */}
      <div className="relative w-full flex-1 flex flex-col justify-between py-4 sm:py-6 xl:py-8">
        {/* ── Center Stage (Desktop Only >= 992px): Interactive 3D Particle Bust + My Story CTA ── */}
        <div className="hidden min-[992px]:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-0 flex-col items-center justify-center pointer-events-none">
          <ParticleBust />
          <div className="mt-2 pointer-events-auto">
            <button
              id="my-story-btn"
              ref={myStoryBtnRef}
              onClick={openStory}
              className="group rounded-full px-7 py-3.5 bg-brand-orange text-white font-main font-bold text-xs sm:text-sm tracking-widest uppercase cursor-pointer shadow-[0_4px_16px_rgba(0,0,0,0.35)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.5)] flex items-center gap-2.5 shrink-0 select-none whitespace-nowrap will-change-transform"
            >
              <span>My story</span>
              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/20 flex items-center justify-center text-xs group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200">
                ↗
              </span>
            </button>
          </div>
        </div>

        {/* ── Left Column (Desktop) / Top Section (Mobile): Split Text Block ── */}
        <div className="relative z-10 w-full min-[992px]:w-[32%] xl:w-[33%] min-[992px]:max-w-[450px] min-[992px]:my-auto text-center min-[992px]:text-left flex flex-col items-center min-[992px]:items-start pointer-events-none">
          <span className="block text-xs sm:text-sm font-semibold tracking-[0.25em] uppercase text-brand-orange mb-3 min-[992px]:mb-5 pointer-events-auto">
            About
          </span>

          <h2 className="font-main font-black lowercase text-[clamp(1.25rem,4.2vw,1.85rem)] sm:text-[clamp(1.45rem,4vw,2.1rem)] min-[992px]:text-[clamp(1.35rem,2.05vw,2.2rem)] xl:text-[clamp(1.55rem,2.2vw,2.5rem)] leading-[1.2] min-[992px]:leading-[1.15] tracking-tight select-none max-w-full space-y-1.5 sm:space-y-2 min-[992px]:space-y-3 flex flex-col items-center min-[992px]:items-start text-center min-[992px]:text-left">
            {CAPTION_LINES.map((lineText, idx) => (
              <span
                key={idx}
                ref={(el) => {
                  captionLineRefs.current[idx] = el;
                }}
                onMouseEnter={() =>
                  handleCaptionEnter(captionLineRefs.current[idx])
                }
                onMouseLeave={() =>
                  handleCaptionLeave(captionLineRefs.current[idx])
                }
                className="caption-fill-row block cursor-pointer pointer-events-auto w-fit max-w-full select-none will-change-[transform,opacity] pb-0.5 min-[992px]:pb-1 text-center min-[992px]:text-left whitespace-normal"
              >
                {renderCaptionChars(lineText)}
              </span>
            ))}
          </h2>

          {/* Mobile-only My Story trigger kept accessible right under text */}
          <div className="mt-6 flex min-[992px]:hidden pointer-events-auto">
            <button
              ref={mobileStoryBtnRef}
              onClick={openStory}
              className="group rounded-full px-5 py-2.5 bg-brand-orange text-white font-main font-bold text-xs tracking-wider uppercase cursor-pointer shadow-[0_4px_16px_rgba(0,0,0,0.35)] flex items-center gap-2 select-none"
            >
              <span>My story</span>
              <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                ↗
              </span>
            </button>
          </div>
        </div>

        {/* ── Mobile: Toolkit (Middle) & Socials (Bottom) | Desktop: Socials (Bottom-Left) & Toolkit (Bottom-Right) ── */}
        <div className="w-full flex-1 min-[992px]:flex-none flex flex-col min-[992px]:flex-row items-center min-[992px]:items-end justify-between gap-8 min-[992px]:gap-0 mt-8 min-[992px]:mt-auto pt-4 sm:pt-6 relative z-10 pointer-events-none shrink-0">
          {/* Social Icons: bottom on mobile (order-2), bottom-left on desktop (order-1) */}
          <div className="order-2 min-[992px]:order-1 pointer-events-auto flex items-center mt-auto min-[992px]:mt-0">
            <SocialLinks />
          </div>

          {/* My Toolkit: middle below text on mobile (order-1), bottom-right on desktop (order-2) */}
          <div className="order-1 min-[992px]:order-2 pointer-events-auto relative my-auto min-[992px]:my-0">
            <Toolkit />
          </div>
        </div>
      </div>

      {/* ── State 2: Spacious Detail Card with Elastic Jump Entrance ──── */}
      <div
        ref={storyBackdropRef}
        onClick={closeStory}
        className="fixed inset-0 z-40 bg-black/55 backdrop-blur-sm transition-opacity cursor-pointer"
        aria-hidden="true"
      />

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none">
        <div
          ref={storyCardRef}
          style={{
            boxShadow:
              "0 30px 80px rgba(0, 0, 0, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.3)",
          }}
          className="w-[min(880px,94vw)] max-h-[85vh] overflow-y-auto min-h-[380px] sm:min-h-[440px] bg-brand-orange rounded-3xl border border-white/25 flex flex-col p-6 sm:p-9 text-white pointer-events-auto select-text will-change-transform shadow-2xl justify-between"
        >
          {/* Non-sticky Card Header */}
          <div className="flex items-center justify-between pb-4 sm:pb-5 border-b border-white/25 shrink-0">
            <span className="font-mono text-xs sm:text-[13px] font-bold uppercase tracking-[0.25em] text-white">
              About // My Story
            </span>
            <button
              id="my-story-close-btn"
              onClick={closeStory}
              className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/35 text-white flex items-center justify-center transition-all cursor-pointer text-sm font-bold"
              aria-label="Close story"
            >
              ✕
            </button>
          </div>

          {/* Technical Bio Story */}
          <div className="pt-5 sm:pt-6 font-main font-medium text-[15px] sm:text-[16px] xl:text-[17px] leading-relaxed text-white space-y-3.5 sm:space-y-4">
            <p>
              I began my career in digital product and web design, spending over a decade crafting interfaces, design systems, and responsive layouts across diverse web ecosystems.
            </p>
            <p>
              Driven to engineer the full lifecycle of modern applications, I evolved into a React full-stack developer. My core workflow centers on architecting scalable frontends using React and Next.js, backed by modular Node.js/Express server services and RESTful APIs.
            </p>
            <p>
              On the data layer, I work proficiently across both document and relational paradigms—designing scalable schemas and aggregation pipelines in MongoDB, as well as structured relational models, indexes, and optimized queries in PostgreSQL.
            </p>
            <p>
              Bridging a decade of UI/UX discipline with full-stack engineering, I build production-grade software that unites clean, maintainable backend code with performant, pixel-accurate user experiences.
            </p>

            {/* Technical Stack Tags */}
            <div className="pt-2 flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-1 rounded-md bg-white/10 text-white font-mono text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase border border-white/20">
                React / Next.js
              </span>
              <span className="px-2.5 py-1 rounded-md bg-white/10 text-white font-mono text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase border border-white/20">
                Node.js / Express
              </span>
              <span className="px-2.5 py-1 rounded-md bg-white/10 text-white font-mono text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase border border-white/20">
                MongoDB
              </span>
              <span className="px-2.5 py-1 rounded-md bg-white/10 text-white font-mono text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase border border-white/20">
                PostgreSQL
              </span>
              <span className="px-2.5 py-1 rounded-md bg-white/10 text-white font-mono text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase border border-white/20">
                TypeScript / Tailwind CSS
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
