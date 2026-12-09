"use client";
import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";

const SPEC_GROUPS = [
  {
    index: "01",
    category: "UI DESIGN",
    skills: ["Figma", "Illustrator"],
  },
  {
    index: "02",
    category: "FRONT-END",
    skills: ["React", "Next.js", "TypeScript", "Tailwind CSS"],
  },
  {
    index: "03",
    category: "BACK-END",
    skills: ["Node.js", "Express.js", "MongoDB"],
  },
  {
    index: "04",
    category: "UTILITIES & TOOLING",
    skills: ["npm", "Bun", "Git", "GitHub", "GitLab", "TortoiseSVN"],
  },
  {
    index: "05",
    category: "AGENTIC WORKFLOW",
    skills: ["Antigravity", "LM Studio", "Codex"],
  },
];

const Toolkit = ({ className = "" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);
  const [canPortal, setCanPortal] = useState(false);

  // Desktop popup refs
  const stackContainerRef = useRef(null);
  const itemsRef = useRef([]);

  // Mobile off-canvas drawer refs
  const drawerBackdropRef = useRef(null);
  const drawerPanelRef = useRef(null);
  const drawerItemsRef = useRef([]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 992px)");
    const syncViewport = () => {
      setIsDesktop(mq.matches);
    };

    const onMediaChange = (e) => {
      setIsDesktop(e.matches);
      setIsOpen(false);
    };

    const tid = setTimeout(() => {
      setCanPortal(true);
      syncViewport();
    }, 0);

    mq.addEventListener("change", onMediaChange);
    return () => {
      clearTimeout(tid);
      mq.removeEventListener("change", onMediaChange);
    };
  }, []);

  // Initialize mobile off-canvas drawer off-screen to the right
  useEffect(() => {
    if (!canPortal || isDesktop) return;
    const panel = drawerPanelRef.current;
    const backdrop = drawerBackdropRef.current;
    if (panel) {
      gsap.set(panel, { xPercent: 100, pointerEvents: "none" });
    }
    if (backdrop) {
      gsap.set(backdrop, { opacity: 0, pointerEvents: "none" });
    }
  }, [canPortal, isDesktop]);

  const openStack = useCallback(() => {
    setIsOpen(true);

    if (window.innerWidth < 992) {
      const panel = drawerPanelRef.current;
      const backdrop = drawerBackdropRef.current;
      const items = drawerItemsRef.current.filter(Boolean);
      if (!panel) return;

      gsap.killTweensOf([panel, backdrop, ...items]);

      if (backdrop) {
        gsap.to(backdrop, {
          opacity: 1,
          duration: 0.3,
          ease: "power2.out",
          pointerEvents: "auto",
        });
      }

      gsap.fromTo(
        panel,
        { xPercent: 100, pointerEvents: "auto" },
        {
          xPercent: 0,
          pointerEvents: "auto",
          duration: 0.45,
          ease: "power3.out",
        },
      );

      if (items.length) {
        gsap.fromTo(
          items,
          { x: 24, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            stagger: 0.045,
            duration: 0.35,
            delay: 0.12,
            ease: "power2.out",
          },
        );
      }
      return;
    }

    const container = stackContainerRef.current;
    const items = itemsRef.current.filter(Boolean);
    if (!container) return;

    gsap.killTweensOf([container, ...items]);
    gsap.set(container, { display: "block", opacity: 1, pointerEvents: "auto" });

    gsap.fromTo(
      items,
      {
        y: 28,
        opacity: 0,
        scale: 0.94,
      },
      {
        y: 0,
        opacity: 1,
        scale: 1,
        stagger: 0.06,
        duration: 0.45,
        ease: "back.out(1.3)",
      },
    );
  }, []);

  const closeStack = useCallback(() => {
    if (window.innerWidth < 992) {
      const panel = drawerPanelRef.current;
      const backdrop = drawerBackdropRef.current;
      const items = drawerItemsRef.current.filter(Boolean);
      if (!panel) {
        setIsOpen(false);
        return;
      }

      gsap.killTweensOf([panel, backdrop, ...items]);

      if (backdrop) {
        gsap.to(backdrop, {
          opacity: 0,
          duration: 0.28,
          ease: "power2.in",
          pointerEvents: "none",
        });
      }

      gsap.to(panel, {
        xPercent: 100,
        duration: 0.35,
        ease: "power3.in",
        pointerEvents: "none",
        onComplete: () => {
          setIsOpen(false);
        },
      });
      return;
    }

    const container = stackContainerRef.current;
    const items = itemsRef.current.filter(Boolean);
    if (!container) return;

    gsap.killTweensOf([container, ...items]);
    gsap.to(items, {
      y: 18,
      opacity: 0,
      scale: 0.96,
      stagger: 0.03,
      duration: 0.25,
      ease: "power2.in",
      onComplete: () => {
        gsap.set(container, { display: "none", opacity: 0, pointerEvents: "none" });
        setIsOpen(false);
      },
    });
  }, []);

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
      const clickedDesktopPanel = stackContainerRef.current?.contains(e.target);
      const clickedMobileDrawer = drawerPanelRef.current?.contains(e.target);
      if (!clickedDesktopPanel && !clickedMobileDrawer) {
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

  const renderPanelContent = (itemRefs) => (
    <>
      {/* Stack Header */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/15 shrink-0">
        <div className="flex flex-col">
          <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-brand-orange">
            spec {"//"} arsenal
          </span>
          <span className="font-main font-bold text-white text-sm sm:text-base tracking-wide lowercase">
            my toolkit
          </span>
        </div>
        <button
          onClick={closeStack}
          className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/25 text-white/80 hover:text-white flex items-center justify-center transition-all cursor-pointer text-xs"
          aria-label="Close toolkit"
        >
          ✕
        </button>
      </div>

      {/* Stacked Format Cards */}
      <div className="flex flex-col gap-2 overflow-y-auto">
        {SPEC_GROUPS.map((group, index) => (
          <div
            key={group.index}
            ref={(el) => {
              itemRefs.current[index] = el;
            }}
            className="toolkit-stack-item rounded-xl p-3 bg-white/[0.04] border border-white/10 hover:border-brand-yellow/40 hover:bg-white/[0.08] transition-all duration-200"
          >
            <div className="flex items-center justify-between mb-1 font-mono text-[10px] uppercase tracking-widest text-brand-orange">
              <span>
                {group.index} {"//"} {group.category}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-[13px] text-white">
              {group.skills.map((skill, sIdx) => (
                <React.Fragment key={skill}>
                  <span className="font-main font-medium text-white/90 hover:text-brand-yellow transition-colors duration-150 whitespace-nowrap">
                    {skill}
                  </span>
                  {sIdx < group.skills.length - 1 && (
                    <span className="opacity-30 text-[10px] select-none">·</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );

  return (
    <div className={`relative select-none ${className}`}>
      {/* ── Desktop Panel (>= 992px): Expands upwards from bottom right ── */}
      {isDesktop && (
        <div
          ref={stackContainerRef}
          style={{ display: "none" }}
          className="absolute bottom-full right-0 mb-3 w-[min(380px,90vw)] sm:w-[420px] bg-[#121418]/95 backdrop-blur-xl border border-white/20 rounded-2xl shadow-[0_25px_60px_rgba(0,0,0,0.85)] p-4 sm:p-5 z-50 pointer-events-none"
        >
          {renderPanelContent(itemsRef)}
        </div>
      )}

      {/* ── Mobile Off-Canvas Slide-In Drawer (< 992px): Slides in/out from right ── */}
      {canPortal &&
        !isDesktop &&
        createPortal(
          <>
            <div
              ref={drawerBackdropRef}
              onClick={closeStack}
              className="fixed inset-0 z-[105] bg-black/60 backdrop-blur-sm pointer-events-none opacity-0"
              aria-hidden="true"
            />
            <aside
              ref={drawerPanelRef}
              aria-label="My Toolkit"
              className="fixed top-0 right-0 bottom-0 z-[110] w-[min(86vw,360px)] bg-[#121418]/98 backdrop-blur-xl border-l border-white/15 shadow-[-20px_0_60px_rgba(0,0,0,0.85)] p-5 flex flex-col pointer-events-none select-none"
            >
              {renderPanelContent(drawerItemsRef)}
            </aside>
          </>,
          document.body,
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
