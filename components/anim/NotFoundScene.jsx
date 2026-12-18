"use client";
import React, { useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { navigateWithVerticalCurtain } from "@/components/anim/VerticalCurtainTransition";

export const NotFoundScene = () => {
  const router = useRouter();
  const rootRef = useRef(null);
  const curvePathRef = useRef(null);
  const digitsRef = useRef([]);
  const copyWrapRef = useRef(null);
  const ctaWrapRef = useRef(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      const curvePath = curvePathRef.current;
      const digits = digitsRef.current.filter(Boolean);
      const copyWrap = copyWrapRef.current;
      const ctaWrap = ctaWrapRef.current;

      if (!root || !curvePath) return;

      const SLIM_Y = 98.4;
      const curveProxy = { edgeY: SLIM_Y, bellyY: SLIM_Y };

      const applyCurve = () => {
        const e = curveProxy.edgeY.toFixed(2);
        const b = curveProxy.bellyY.toFixed(2);
        curvePath.setAttribute(
          "d",
          `M -1 102 L -1 ${e} C 30 ${b}, 70 ${b}, 101 ${e} L 101 102 Z`,
        );
      };

      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reducedMotion) {
        curveProxy.edgeY = 38;
        curveProxy.bellyY = -4;
        applyCurve();
        gsap.set([...digits, copyWrap, ctaWrap], { opacity: 1, y: 0, scale: 1 });
        return;
      }

      applyCurve();
      gsap.set(digits, { y: 48, scale: 0.84, opacity: 0 });
      if (copyWrap) gsap.set(copyWrap, { y: 24, opacity: 0 });
      if (ctaWrap) gsap.set(ctaWrap, { y: 68, scale: 0.9, opacity: 0 });

      const tl = gsap.timeline({ delay: 0.12 });

      // Matching Footer SVG loading transition: slim bottom straight line jumps up into curved drawer
      tl.to(
        curveProxy,
        {
          edgeY: 46,
          bellyY: -14,
          duration: 0.26,
          ease: "power2.out",
          onUpdate: applyCurve,
        },
        0,
      ).to(
        curveProxy,
        {
          edgeY: 38,
          bellyY: -4,
          duration: 0.82,
          ease: "elastic.out(1, 0.52)",
          onUpdate: applyCurve,
        },
        0.26,
      );

      // Bouncy 404 digits staggered alongside the rising orange curve
      if (digits.length) {
        tl.to(
          digits,
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.9,
            stagger: 0.09,
            ease: "elastic.out(1, 0.56)",
          },
          0.08,
        );
      }

      if (copyWrap) {
        tl.to(
          copyWrap,
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: "power3.out",
          },
          0.26,
        );
      }

      if (ctaWrap) {
        tl.to(
          ctaWrap,
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.92,
            ease: "elastic.out(1, 0.58)",
          },
          0.22,
        );
      }

      // Subtle pointer flex on the orange curve horizon (desktop)
      const mm = gsap.matchMedia();
      mm.add("(min-width: 992px)", () => {
        const settleCurve = gsap.quickTo(curveProxy, "bellyY", {
          duration: 0.7,
          ease: "elastic.out(1, 0.48)",
          onUpdate: applyCurve,
        });

        const handleMove = (e) => {
          if (tl.isActive()) return;
          const ny = (e.clientY / window.innerHeight - 0.5) * 2;
          settleCurve(-4 + ny * 6);
        };

        const handleLeave = () => {
          if (!tl.isActive()) settleCurve(-4);
        };

        window.addEventListener("mousemove", handleMove, { passive: true });
        document.addEventListener("mouseleave", handleLeave);

        return () => {
          window.removeEventListener("mousemove", handleMove);
          document.removeEventListener("mouseleave", handleLeave);
        };
      });

      return () => {
        tl.kill();
        mm.revert();
      };
    },
    { scope: rootRef },
  );

  const handleGoHome = (e) => {
    e.preventDefault();
    navigateWithVerticalCurtain(router, "/", e, {
      title: "CODE.GORRILLA",
      category: "PORTFOLIO",
    });
  };

  const handleGoWork = (e) => {
    e.preventDefault();
    navigateWithVerticalCurtain(router, "/projects", e, {
      title: "SELECTED WORK",
      category: "PROJECTS",
    });
  };

  return (
    <main
      ref={rootRef}
      className="relative min-h-screen w-full overflow-hidden bg-brand-blue text-white flex flex-col justify-between select-none"
    >
      {/* Top Brand Header */}
      <header className="relative z-20 w-full flex items-center justify-between px-6 sm:px-10 md:px-14 pt-6 sm:pt-8">
        <Link
          href="/"
          onClick={handleGoHome}
          className="font-main font-black lowercase text-xl sm:text-2xl tracking-tighter text-white hover:text-brand-yellow transition-colors"
        >
          code.gorrilla
        </Link>
        <span className="font-mono text-[10px] sm:text-xs uppercase tracking-[0.25em] text-white/60">
          error 404
        </span>
      </header>

      {/* Center Display 404 & Copy */}
      <section className="relative z-20 flex-1 flex flex-col items-center justify-center px-6 text-center -mt-6 sm:-mt-10">
        <div
          className="flex items-center justify-center gap-2 sm:gap-4 font-accent uppercase leading-[0.82] tracking-tight text-[clamp(6.2rem,24vw,16.5rem)]"
          aria-label="404"
        >
          {["4", "0", "4"].map((char, idx) => (
            <span
              key={idx}
              ref={(el) => {
                digitsRef.current[idx] = el;
              }}
              className={`inline-block will-change-transform ${
                idx === 1 ? "text-brand-yellow" : "text-white"
              }`}
            >
              {char}
            </span>
          ))}
        </div>

        <div ref={copyWrapRef} className="mt-4 sm:mt-6 max-w-md space-y-2 will-change-transform">
          <h1 className="font-main font-bold text-xl sm:text-2xl lowercase tracking-tight text-white">
            looks like this route slipped off the stack.
          </h1>
          <p className="font-main text-sm sm:text-[15px] text-white/75 leading-relaxed">
            The page you requested could not be found or may have been moved.
          </p>
        </div>
      </section>

      {/* Bottom Brand-Orange Horizontal Line -> Curve Stage */}
      <div className="relative w-full pt-20 pb-10 sm:pt-24 sm:pb-12 flex flex-col items-center justify-end">
        <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="w-full h-full block overflow-visible"
          >
            <path ref={curvePathRef} fill="#f0493a" />
          </svg>
        </div>

        <div
          ref={ctaWrapRef}
          className="relative z-20 flex flex-wrap items-center justify-center gap-3 sm:gap-4 px-6 will-change-transform"
        >
          <Link
            href="/"
            onClick={handleGoHome}
            className="group rounded-full px-6 py-3 sm:px-8 sm:py-3.5 bg-[#151722] hover:bg-black text-white font-main font-bold text-xs sm:text-sm tracking-wider uppercase shadow-[0_12px_32px_rgba(0,0,0,0.35)] flex items-center gap-2.5 transition-transform duration-200 hover:scale-[1.03]"
          >
            <span>Back to home</span>
            <span className="w-5 h-5 rounded-full bg-white/15 flex items-center justify-center text-xs group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200">
              ↗
            </span>
          </Link>

          <Link
            href="/projects"
            onClick={handleGoWork}
            className="rounded-full px-6 py-3 sm:px-7 sm:py-3.5 border border-white/40 bg-white/10 hover:bg-white/20 text-white font-main font-bold text-xs sm:text-sm tracking-wider uppercase backdrop-blur-sm transition-colors duration-200"
          >
            Browse projects
          </Link>
        </div>
      </div>
    </main>
  );
};

export default NotFoundScene;
