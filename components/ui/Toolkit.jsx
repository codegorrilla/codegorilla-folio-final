"use client";
import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";

const SPEC_GROUPS = [
  {
    category: "UI design",
    skills: ["Figma", "Illustrator"],
  },
  {
    category: "Front-end",
    skills: ["React", "Tanstack Suite", "Next.js", "TypeScript", "Tailwind CSS"],
  },
  {
    category: "Back-end",
    skills: ["Node.js", "Express.js", "PostgreSQL", "MongoDB", "Supabase", "Prisma"],
  },
  {
    category: "Utilities & tooling",
    skills: ["npm", "Bun", "Git", "GitHub", "GitLab", "TortoiseSVN"],
  },
  {
    category: "Agentic workflow",
    skills: ["Antigravity", "Github Copilot", "Codex"],
  },
];

const Toolkit = ({ className = "" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [portalTarget, setPortalTarget] = useState(null);

  const rootRef = useRef(null);
  const drawerRootRef = useRef(null);
  const panelRef = useRef(null);
  const fillPathRef = useRef(null);
  const borderPathRef = useRef(null);
  const contentWrapRef = useRef(null);
  const itemsRef = useRef([]);
  const curveProxyRef = useRef({ edge: 102, belly: 102 });
  const drawerTlRef = useRef(null);

  const syncCurveSvg = useCallback(() => {
    const { edge, belly } = curveProxyRef.current;
    const e = edge.toFixed(2);
    const b = belly.toFixed(2);
    const fillD = `M 102 0 L ${e} 0 C ${b} 30, ${b} 70, ${e} 100 L 102 100 Z`;
    const borderD = `M ${e} 0 C ${b} 30, ${b} 70, ${e} 100`;

    if (fillPathRef.current) {
      fillPathRef.current.setAttribute("d", fillD);
    }
    if (borderPathRef.current) {
      borderPathRef.current.setAttribute("d", borderD);
    }
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 992px)");

    const resolvePortalTarget = (desktopMode) => {
      if (desktopMode) {
        const aboutSection =
          rootRef.current?.closest("#about-section") ||
          document.getElementById("about-section");
        return aboutSection || document.body;
      }
      return document.body;
    };

    const onMediaChange = (e) => {
      drawerTlRef.current?.kill();
      curveProxyRef.current = { edge: 102, belly: 102 };
      setIsOpen(false);
      setPortalTarget(resolvePortalTarget(e.matches));
    };

    const tid = setTimeout(() => {
      setPortalTarget(resolvePortalTarget(mq.matches));
    }, 0);

    mq.addEventListener("change", onMediaChange);
    return () => {
      clearTimeout(tid);
      mq.removeEventListener("change", onMediaChange);
    };
  }, []);

  // Keep closed initial state synced whenever portal mounts/switches
  useEffect(() => {
    if (!portalTarget) return;
    curveProxyRef.current = { edge: 102, belly: 102 };
    syncCurveSvg();

    if (drawerRootRef.current) {
      gsap.set(drawerRootRef.current, { visibility: "hidden", pointerEvents: "none" });
    }
    if (panelRef.current) {
      gsap.set(panelRef.current, { pointerEvents: "none" });
    }
    if (contentWrapRef.current) {
      gsap.set(contentWrapRef.current, { opacity: 0, x: 24 });
    }
  }, [portalTarget, syncCurveSvg]);

  const openStack = useCallback(() => {
    const drawerRoot = drawerRootRef.current;
    const panel = panelRef.current;
    const contentWrap = contentWrapRef.current;
    const items = itemsRef.current.filter(Boolean);
    if (!drawerRoot) return;

    setIsOpen(true);
    drawerTlRef.current?.kill();
    gsap.killTweensOf([contentWrap, ...items]);

    gsap.set(drawerRoot, { visibility: "visible", pointerEvents: "none" });
    if (panel) gsap.set(panel, { pointerEvents: "auto" });

    const tl = gsap.timeline();
    drawerTlRef.current = tl;

    // 1. Curve bows out gracefully from the right edge across full section height
    tl.to(
      curveProxyRef.current,
      {
        edge: 78,
        belly: -20,
        duration: 0.24,
        ease: "power2.out",
        onUpdate: syncCurveSvg,
      },
      0,
    );

    // 2. Curve springs outward to form a crisp rectangular off-canvas block
    tl.to(
      curveProxyRef.current,
      {
        edge: 0,
        belly: 0,
        duration: 0.68,
        ease: "elastic.out(1, 0.58)",
        onUpdate: syncCurveSvg,
      },
      0.22,
    );

    if (contentWrap) {
      tl.fromTo(
        contentWrap,
        { opacity: 0, x: 26 },
        {
          opacity: 1,
          x: 0,
          duration: 0.34,
          ease: "power3.out",
        },
        0.26,
      );
    }

    if (items.length) {
      tl.fromTo(
        items,
        { x: 20, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          stagger: 0.045,
          duration: 0.34,
          ease: "power2.out",
        },
        0.3,
      );
    }
  }, [syncCurveSvg]);

  const closeStack = useCallback(() => {
    const drawerRoot = drawerRootRef.current;
    const panel = panelRef.current;
    const contentWrap = contentWrapRef.current;
    const items = itemsRef.current.filter(Boolean);
    if (!drawerRoot) {
      setIsOpen(false);
      return;
    }

    drawerTlRef.current?.kill();
    gsap.killTweensOf([contentWrap, ...items]);
    if (panel) gsap.set(panel, { pointerEvents: "none" });

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(drawerRoot, { visibility: "hidden", pointerEvents: "none" });
        setIsOpen(false);
      },
    });
    drawerTlRef.current = tl;

    if (contentWrap) {
      tl.to(
        contentWrap,
        {
          opacity: 0,
          x: 20,
          duration: 0.2,
          ease: "power2.in",
        },
        0,
      );
    }

    // Pull rectangular edge into a slight curve before collapsing back to the right edge
    tl.to(
      curveProxyRef.current,
      {
        edge: 68,
        belly: -8,
        duration: 0.16,
        ease: "power2.in",
        onUpdate: syncCurveSvg,
      },
      0.06,
    );

    tl.to(
      curveProxyRef.current,
      {
        edge: 102,
        belly: 102,
        duration: 0.24,
        ease: "power3.in",
        onUpdate: syncCurveSvg,
      },
      0.22,
    );
  }, [syncCurveSvg]);

  const toggleToolkit = () => {
    if (isOpen) {
      closeStack();
    } else {
      openStack();
    }
  };

  // Close on Escape key or outside click
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") closeStack();
    };

    const handleClickOutside = (e) => {
      if (e.target.closest("#my-toolkit-trigger")) return;
      if (!panelRef.current?.contains(e.target)) {
        closeStack();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pointerdown", handleClickOutside);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", handleClickOutside);
    };
  }, [isOpen, closeStack]);

  const isInsideAboutSection = portalTarget?.id === "about-section";
  const rootPosClass = isInsideAboutSection
    ? "absolute inset-0 z-[80]"
    : "fixed inset-0 z-[110]";

  return (
    <div ref={rootRef} className={`relative select-none ${className}`}>
      {/* ── Off-Canvas Curve-to-Rectangle Right Drawer (Full About Height) ── */}
      {portalTarget &&
        createPortal(
          <div
            ref={drawerRootRef}
            style={{ visibility: "hidden" }}
            className={`${rootPosClass} pointer-events-none select-none overflow-hidden`}
          >
            {/* Right-anchored full-height off-canvas panel */}
            <aside
              ref={panelRef}
              aria-label="My Toolkit"
              className="absolute top-0 right-0 bottom-0 w-[min(86vw,380px)] min-[992px]:w-[min(430px,36vw)] pointer-events-none flex flex-col"
            >
              {/* Morphing SVG Curve -> Rectangle Backdrop (#231D47 matching MY STORY modal) */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
                aria-hidden="true"
              >
                <path ref={fillPathRef} fill="#231D47" />
                <path
                  ref={borderPathRef}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.22)"
                  strokeWidth="1.2"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>

              {/* Drawer Header & Clean Unboxed Skills List */}
              <div
                ref={contentWrapRef}
                className="relative z-10 flex flex-col h-full p-6 sm:p-8 min-[992px]:p-10 text-white"
              >
                <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/15 shrink-0">
                  <span className="font-main font-bold text-white text-lg sm:text-xl tracking-wide lowercase">
                    my toolkit
                  </span>
                  <button
                    onClick={closeStack}
                    className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-all cursor-pointer text-xs font-bold"
                    aria-label="Close toolkit"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex flex-col gap-5 overflow-y-auto pr-1">
                  {SPEC_GROUPS.map((group, index) => (
                    <div
                      key={group.category}
                      ref={(el) => {
                        itemsRef.current[index] = el;
                      }}
                      className="flex flex-col gap-1.5"
                    >
                      <span className="font-main font-semibold text-sm sm:text-[15px] text-brand-yellow">
                        {group.category}
                      </span>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm sm:text-[15px] text-white/90">
                        {group.skills.map((skill, sIdx) => (
                          <React.Fragment key={skill}>
                            <span className="font-main font-normal text-white/90 hover:text-brand-yellow transition-colors duration-150 whitespace-nowrap">
                              {skill}
                            </span>
                            {sIdx < group.skills.length - 1 && (
                              <span className="opacity-35 text-xs select-none">·</span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </div>,
          portalTarget,
        )}

      {/* ── Clickable Trigger Link ── */}
      <button
        id="my-toolkit-trigger"
        onClick={toggleToolkit}
        className="group flex items-center gap-2.5 font-main font-black text-2xl sm:text-3xl xl:text-4xl lowercase text-brand-yellow hover:opacity-80 transition-opacity duration-200 cursor-pointer pointer-events-auto select-none"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span>my toolkit</span>
        <span
          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-brand-yellow/20 text-brand-yellow group-hover:bg-brand-yellow group-hover:text-black flex items-center justify-center text-sm font-bold transition-all duration-300 ${
            isOpen
              ? "rotate-45 bg-brand-yellow text-black"
              : "group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          }`}
        >
          ↗
        </span>
      </button>
    </div>
  );
};

export default Toolkit;
