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

const EXPERIENCE_MILESTONES = [
  {
    index: "01",
    phase: "UI & Design Systems",
    summary:
      "10+ yrs crafting interfaces, visual hierarchy, and design systems.",
  },
  {
    index: "02",
    phase: "React & Node.js Core",
    summary:
      "Built React & Node.js foundations in parallel—bridging client UI and server logic.",
  },
  {
    index: "03",
    phase: "Full-Stack & Data",
    summary: "Modular Node.js / Express APIs backed by PostgreSQL & MongoDB.",
  },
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
  const milestoneTrackRef = useRef(null);
  const milestoneFillRef = useRef(null);
  const milestoneItemRefs = useRef([]);
  const milestoneDotRefs = useRef([]);
  const myStoryBtnRef = useRef(null);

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

  // ── Scroll Entrance, Gradient Fill & Milestone Rail (Desktop Only >= 992px) ──
  useGSAP(
    () => {
      const aboutCard = containerRef.current?.closest(".sticky-card");
      if (!aboutCard) return;

      const lines = captionLineRefs.current.filter(Boolean);
      const milestoneItems = milestoneItemRefs.current.filter(Boolean);
      const milestoneDots = milestoneDotRefs.current.filter(Boolean);
      const milestoneTrack = milestoneTrackRef.current;
      const milestoneFill = milestoneFillRef.current;
      const mm = gsap.matchMedia();

      const measureLineOffsets = () => {
        lines.forEach((line) => {
          const lineRect = line.getBoundingClientRect();
          line.style.setProperty("--row-w", `${Math.max(1, lineRect.width)}px`);
          const charSpans = line.querySelectorAll(".caption-char");
          charSpans.forEach((span) => {
            const sRect = span.getBoundingClientRect();
            span.style.setProperty(
              "--char-x",
              `${sRect.left - lineRect.left}px`,
            );
          });
        });
      };

      // Desktop >= 992px: entrance, sticky gradient fill, and scroll-linked milestone rail
      mm.add("(min-width: 992px)", () => {
        lines.forEach((line) => line.style.setProperty("--sweep", "0"));
        measureLineOffsets();

        // 1. Entrance: left caption rows + right milestone track appear as About scrolls in
        gsap.fromTo(
          lines,
          { y: 50, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            stagger: 0.12,
            ease: "power2.out",
            scrollTrigger: {
              trigger: aboutCard,
              start: "top bottom",
              end: "top top",
              scrub: 1,
            },
          },
        );

        if (milestoneTrack) {
          gsap.fromTo(
            milestoneTrack,
            { y: 40, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              ease: "power2.out",
              scrollTrigger: {
                trigger: aboutCard,
                start: "top 85%",
                end: "top top",
                scrub: 1,
              },
            },
          );
        }

        // 2. Gradient Fill & Scroll-Linked Experience Milestones (pinned +=2200)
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
            idx * 1.15,
          );
        });

        // Sync vertical milestone progress bar & 3 milestone nodes across the exact same timeline span
        const totalDuration = fillTl.duration() || 4.6;
        if (milestoneFill) {
          gsap.set(milestoneFill, { scaleY: 0, transformOrigin: "top center" });
          fillTl.to(
            milestoneFill,
            {
              scaleY: 1,
              ease: "none",
              duration: totalDuration,
            },
            0,
          );
        }

        milestoneItems.forEach((item, idx) => {
          const dot = milestoneDots[idx];
          const startPos = idx * (totalDuration / milestoneItems.length);
          const stepDur = totalDuration / milestoneItems.length;

          gsap.set(item, { opacity: 0.35, x: 8 });
          fillTl.to(
            item,
            {
              opacity: 1,
              x: 0,
              duration: stepDur * 0.45,
              ease: "power2.out",
            },
            startPos,
          );

          if (dot) {
            gsap.set(dot, {
              scale: 1,
              backgroundColor: "rgba(255, 255, 255, 0.25)",
              boxShadow: "0 0 0 0 rgba(255, 191, 0, 0)",
            });
            fillTl.to(
              dot,
              {
                scale: 1.35,
                backgroundColor: "#ffbf00",
                boxShadow: "0 0 0 5px rgba(240, 73, 58, 0.28)",
                duration: stepDur * 0.4,
                ease: "back.out(2)",
              },
              startPos,
            );
          }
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

    const btnXTo = gsap.quickTo(btn, "x", {
      duration: 0.35,
      ease: "power2.out",
    });
    const btnYTo = gsap.quickTo(btn, "y", {
      duration: 0.35,
      ease: "power2.out",
    });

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
      className="relative w-full flex-1 flex flex-col justify-between select-none"
    >
      {/* ── Primary About Section Canvas ────────────────────────────────────── */}
      <div className="relative w-full flex-1 flex flex-col justify-between py-2 sm:py-3">
        {/* ── Main Content Row: Left Split Text (Top on Mobile) & Right Scroll-Linked Milestones ── */}
        <div className="relative z-10 w-full min-[992px]:flex-1 flex flex-col min-[992px]:flex-row items-center min-[992px]:justify-between gap-4 min-[992px]:gap-6 pointer-events-none">
          {/* Left Column (Desktop) / Top Section (Mobile): Split Text Block */}
          <div className="w-full min-[992px]:w-[31%] xl:w-[32%] min-[992px]:max-w-[430px] text-center min-[992px]:text-left flex flex-col items-center min-[992px]:items-start">
            <span className="block text-xs sm:text-sm font-semibold tracking-[0.25em] uppercase text-brand-orange mb-2.5 min-[992px]:mb-4 pointer-events-auto">
              About
            </span>

            <h2 className="font-main font-black lowercase text-[clamp(1.15rem,4vw,1.65rem)] sm:text-[clamp(1.35rem,3.8vw,1.95rem)] min-[992px]:text-[clamp(1.3rem,1.95vw,2.1rem)] xl:text-[clamp(1.45rem,2.1vw,2.35rem)] leading-[1.22] min-[992px]:leading-[1.2] tracking-tight select-none max-w-full space-y-1 min-[992px]:space-y-2 flex flex-col items-center min-[992px]:items-start text-center min-[992px]:text-left">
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
                  className="caption-fill-row block cursor-pointer pointer-events-auto w-fit max-w-full select-none will-change-[transform,opacity] text-center min-[992px]:text-left whitespace-normal"
                >
                  {renderCaptionChars(lineText)}
                </span>
              ))}
            </h2>
          </div>

          {/* Right Column (Desktop Only >= 992px): Scroll-Linked Experience Milestones Rail */}
          <aside
            ref={milestoneTrackRef}
            aria-label="Experience milestones"
            className="hidden min-[992px]:flex flex-col min-[992px]:w-[27%] xl:w-[26%] min-[992px]:max-w-[340px] pointer-events-auto"
          >
            <span className="font-main font-bold text-[15px] tracking-[0.24em] text-white/45 mb-5">
              how I got here
            </span>

            <div className="relative pl-6">
              {/* Vertical rail track & scroll-driven progress fill */}
              <div className="absolute left-[5px] top-2 bottom-2 w-[2px] bg-white/10 rounded-full overflow-hidden">
                <div
                  ref={milestoneFillRef}
                  className="w-full h-full bg-gradient-to-b from-brand-orange via-brand-yellow to-brand-yellow rounded-full"
                />
              </div>

              <ol className="flex flex-col gap-6">
                {EXPERIENCE_MILESTONES.map((item, idx) => (
                  <li
                    key={item.index}
                    ref={(el) => {
                      milestoneItemRefs.current[idx] = el;
                    }}
                    className="relative"
                  >
                    <span
                      ref={(el) => {
                        milestoneDotRefs.current[idx] = el;
                      }}
                      className="absolute -left-[23px] top-1.5 w-2.5 h-2.5 rounded-full bg-white/25"
                      aria-hidden="true"
                    />
                    <div className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-brand-orange mb-1">
                      {item.index} {"//"} {item.phase}
                    </div>
                    <p className="font-main font-medium text-xs xl:text-sm leading-relaxed text-white/85">
                      {item.summary}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        </div>

        {/* ── Center Stage (Desktop >= 992px & Mobile Portrait < 992px): 3D Particle Bust + My Story CTA ── */}
        <div className="flex flex-col items-center justify-center my-3 min-[992px]:my-0 min-[992px]:absolute min-[992px]:left-1/2 min-[992px]:top-1/2 min-[992px]:-translate-x-1/2 min-[992px]:-translate-y-1/2 z-0 pointer-events-none">
          <ParticleBust />
          <div className="mt-2 pointer-events-auto">
            <button
              id="my-story-btn"
              ref={myStoryBtnRef}
              onClick={openStory}
              className="group rounded-full px-5 py-2.5 min-[992px]:px-7 min-[992px]:py-3.5 bg-brand-orange text-white font-main font-bold text-xs min-[992px]:text-sm tracking-wider min-[992px]:tracking-widest uppercase cursor-pointer shadow-[0_4px_16px_rgba(0,0,0,0.35)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.5)] flex items-center gap-2 min-[992px]:gap-2.5 shrink-0 select-none whitespace-nowrap will-change-transform"
            >
              <span>My story</span>
              <span className="w-4 h-4 min-[992px]:w-6 min-[992px]:h-6 rounded-full bg-white/20 flex items-center justify-center text-[10px] min-[992px]:text-xs group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200">
                ↗
              </span>
            </button>
          </div>
        </div>

        {/* ── Mobile: Toolkit (Middle) & Socials (Bottom) | Desktop: Socials (Bottom-Left) & Toolkit (Bottom-Right) ── */}
        <div className="w-full min-[992px]:flex-none flex flex-col min-[992px]:flex-row items-center min-[992px]:items-end justify-between gap-4 min-[992px]:gap-0 mt-2 min-[992px]:mt-4 pt-2 sm:pt-4 relative z-10 pointer-events-none shrink-0">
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
              About {"//"} My Story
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
              I began my career in digital product and web design, spending over
              a decade crafting interfaces, design systems, and responsive
              layouts across diverse web ecosystems.
            </p>
            <p>
              Driven to engineer the full lifecycle of modern applications, I
              evolved into a React full-stack developer. My core workflow
              centers on architecting scalable frontends using React and
              Next.js, backed by modular Node.js/Express server services and
              RESTful APIs.
            </p>
            <p>
              On the data layer, I work proficiently across both document and
              relational paradigms—designing scalable schemas and aggregation
              pipelines in MongoDB, as well as structured relational models,
              indexes, and optimized queries in PostgreSQL.
            </p>
            <p>
              Bridging a decade of UI/UX discipline with full-stack engineering,
              I build production-grade software that unites clean, maintainable
              backend code with performant, pixel-accurate user experiences.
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
