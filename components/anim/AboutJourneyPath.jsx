"use client";
import React, { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, MotionPathPlugin);

// Smooth C1-continuous Bezier path across 1440x900:
// Starts top-left (10px below top), weaves past center portrait, and ends bottom-right.
const JOURNEY_PATH_D =
  "M -4 10 C 145 14, 290 120, 460 130 C 605 138, 585 395, 720 425 C 855 454, 945 330, 1085 340 C 1235 350, 1065 505, 1160 615 C 1255 720, 1345 830, 1444 892";

export const JOURNEY_MILESTONES = [
  {
    id: "ui-design",
    step: "01",
    label: "UI Design",
    accent: "#ffbf00",
    dotColor: "bg-brand-yellow",
    ringColor: "border-brand-yellow/60",
    x: 460,
    y: 130,
    scrollAt: 0.23,
    keywords: ["UI Flows", "Prototyping", "Design Systems", "Micro-Interactions"],
  },
  {
    id: "react-dev",
    step: "02",
    label: "React",
    accent: "#f0493a",
    dotColor: "bg-brand-orange",
    ringColor: "border-brand-orange/70",
    x: 1085,
    y: 340,
    scrollAt: 0.63,
    keywords: ["App Router", "Hooks & State", "Motion Systems", "Web Performance"],
  },
  {
    id: "node-stack",
    step: "03",
    label: "Node.js",
    accent: "#ffffff",
    dotColor: "bg-white",
    ringColor: "border-white/70",
    x: 1160,
    y: 615,
    scrollAt: 0.79,
    keywords: ["Express REST APIs", "PostgreSQL", "MongoDB", "Schema & Indexing"],
  },
];

export const AboutJourneyPath = ({ onHoverMilestone }) => {
  const wrapperRef = useRef(null);
  const svgRef = useRef(null);
  const activePathRef = useRef(null);
  const sparkRef = useRef(null);
  const nodeRefs = useRef([]);

  const [hoveredIdx, setHoveredIdx] = useState(null);

  useGSAP(
    () => {
      const wrapper = wrapperRef.current;
      const activePath = activePathRef.current;
      const spark = sparkRef.current;
      const nodes = nodeRefs.current.slice(0, JOURNEY_MILESTONES.length);

      if (!wrapper || !activePath || !spark) return;
      const aboutCard = wrapper.closest(".sticky-card");
      if (!aboutCard) return;

      const mm = gsap.matchMedia();

      // ── Desktop (>= 992px): Scroll-bound DrawSVG curve + MotionPath spark + Node pops ──
      mm.add("(min-width: 992px)", () => {
        gsap.set(activePath, { drawSVG: "0%" });
        gsap.set(spark, { opacity: 0 });
        nodes.forEach((el) => {
          if (el) gsap.set(el, { scale: 0, opacity: 0, pointerEvents: "none" });
        });

        let currentVelocity = 0;

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: aboutCard,
            start: "top 75%",
            end: "+=2450",
            scrub: 0.45,
            onUpdate: (self) => {
              // Modulate tip spark glow by live scroll speed
              currentVelocity = Math.min(1, Math.abs(self.getVelocity()) / 1800);
              const showSpark = self.progress > 0.01 && self.progress < 0.995 ? 1 : 0;
              gsap.set(spark, {
                opacity: showSpark * (0.65 + currentVelocity * 0.35),
                scale: 1 + currentVelocity * 0.55,
              });
            },
          },
        });

        // Slim white path draws forward and reverses with scroll direction & speed
        tl.to(
          activePath,
          {
            drawSVG: "100%",
            ease: "none",
            duration: 1,
          },
          0,
        );

        // Leading spark travels along the exact same Bezier curve via MotionPathPlugin
        tl.to(
          spark,
          {
            motionPath: {
              path: activePath,
              align: activePath,
              alignOrigin: [0.5, 0.5],
            },
            ease: "none",
            duration: 1,
          },
          0,
        );

        // Pop each milestone node cleanly as the drawing reaches its coordinates
        JOURNEY_MILESTONES.forEach((m, i) => {
          const el = nodes[i];
          if (!el) return;
          tl.to(
            el,
            {
              scale: 1,
              opacity: 1,
              pointerEvents: "auto",
              duration: 0.075,
              ease: "back.out(2.1)",
            },
            m.scrollAt,
          );
        });
      });

      return () => mm.revert();
    },
    { scope: wrapperRef },
  );

  const handleEnter = (idx) => {
    setHoveredIdx(idx);
    onHoverMilestone?.(idx);
  };

  const handleLeave = () => {
    setHoveredIdx(null);
    onHoverMilestone?.(null);
  };

  const hoveredIdxState = hoveredIdx;
  const milestonePillsLayer = (
    <div className="hidden min-[992px]:block absolute -inset-6 sm:-inset-8 md:-inset-12 xl:-inset-14 pointer-events-none z-[25]">
      {JOURNEY_MILESTONES.map((node, idx) => {
        const isHovered = hoveredIdxState === idx;
        const leftPct = `${(node.x / 1440) * 100}%`;
        const topPct = `${(node.y / 900) * 100}%`;

        return (
          <div
            key={node.id}
            ref={(el) => {
              nodeRefs.current[idx] = el;
            }}
            style={{ left: leftPct, top: topPct }}
            className="absolute -translate-x-1/2 -translate-y-1/2 will-change-transform"
          >
            <div
              className="relative flex items-center justify-center"
              onMouseEnter={() => handleEnter(idx)}
              onMouseLeave={handleLeave}
            >
              {/* Hover Tooltip above node */}
              <div
                role="tooltip"
                className={`absolute bottom-full mb-3 left-1/2 -translate-x-1/2 w-max max-w-[270px] rounded-2xl border border-white/20 bg-[#181533]/95 backdrop-blur-md px-3.5 py-2.5 shadow-[0_14px_34px_rgba(0,0,0,0.45)] transition-all duration-200 pointer-events-none ${
                  isHovered
                    ? "opacity-100 translate-y-0 scale-100"
                    : "opacity-0 translate-y-2 scale-95"
                }`}
              >
                <div className="flex flex-wrap gap-1.5">
                  {node.keywords.map((kw) => (
                    <span
                      key={kw}
                      className="inline-block rounded-full bg-white/10 border border-white/10 px-2 py-0.5 font-mono text-[10px] font-medium text-white tracking-wide whitespace-nowrap"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
                <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 bg-[#181533]/95 border-r border-b border-white/20" />
              </div>

              {/* Interactive Pill / Circular Node */}
              <button
                type="button"
                onFocus={() => handleEnter(idx)}
                onBlur={handleLeave}
                aria-label={`${node.label} skills: ${node.keywords.join(", ")}`}
                className={`group flex items-center gap-2 rounded-full border ${node.ringColor} bg-[#1e1745]/85 backdrop-blur-md px-3 py-1.5 text-white shadow-[0_6px_20px_rgba(0,0,0,0.35)] transition-transform duration-200 cursor-pointer pointer-events-auto ${
                  isHovered ? "scale-110 bg-[#261d58]" : "scale-100"
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${node.dotColor} shrink-0`} />
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider whitespace-nowrap">
                  {node.label}
                </span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div ref={wrapperRef} className="contents">
      {/* ── Desktop Full-Bleed Curvy Path Layer (Strictly Behind Content) ── */}
      <div
        className="hidden min-[992px]:block absolute -inset-6 sm:-inset-8 md:-inset-12 xl:-inset-14 pointer-events-none z-0 overflow-hidden"
        aria-hidden="true"
      >
        <svg
          ref={svgRef}
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          className="w-full h-full block"
        >
          <defs>
            <filter id="journey-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle ghost rail guiding the eye */}
          <path
            d={JOURNEY_PATH_D}
            fill="none"
            stroke="rgba(255, 255, 255, 0.14)"
            strokeWidth="1.2"
            strokeDasharray="4 6"
          />

          {/* Active scroll-drawn slim white curvy line */}
          <path
            ref={activePathRef}
            d={JOURNEY_PATH_D}
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.75"
            strokeLinecap="round"
            filter="url(#journey-glow)"
          />

          {/* Leading tip spark driven by MotionPathPlugin */}
          <circle
            ref={sparkRef}
            cx="0"
            cy="0"
            r="4.5"
            fill="#ffbf00"
            stroke="#ffffff"
            strokeWidth="1.5"
          />
        </svg>
      </div>

      {/* ── Desktop Interactive Milestone Nodes & Tooltips ───────────────── */}
      {milestonePillsLayer}
    </div>
  );
};

export default AboutJourneyPath;
