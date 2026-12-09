// components/Header.jsx
"use client";
import React, { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { PRELOADER_TIMING } from "@/components/anim/Preloader";

gsap.registerPlugin(SplitText, ScrollTrigger);

const Header = ({ variant = "hero", triggerRef }) => {
  const headerRef = useRef(null);
  const logoRef = useRef(null);

  useGSAP(
    () => {
      let split;
      let handleMouseEnter;
      let handleMouseLeave;
      let onPreloaderComplete;
      let fallbackCall;
      let heroMm;
      const logoEl = logoRef.current;

      const initHoverEffect = (lazy = false) => {
        if (!logoEl) return;

        const ensureSplit = () => {
          if (!split) {
            split = new SplitText(logoEl, { type: "chars" });
            gsap.set(logoEl, { perspective: 400 });
          }
        };

        if (!lazy) {
          ensureSplit();
        }

        handleMouseEnter = () => {
          ensureSplit();
          if (!split) return;
          gsap.to(split.chars, {
            rotationX: 360,
            duration: 1.0,
            stagger: 0.04,
            ease: "back.out(1.7)",
            overwrite: "auto",
          });
        };

        handleMouseLeave = () => {
          if (!split) return;
          gsap.to(split.chars, {
            rotationX: 0,
            duration: 0.8,
            stagger: 0.04,
            ease: "power3.out",
            overwrite: "auto",
          });
        };

        logoEl.addEventListener("mouseenter", handleMouseEnter);
        logoEl.addEventListener("mouseleave", handleMouseLeave);
      };

      if (variant === "hero") {
        const setupScrollTrigger = () => {
          gsap.to(headerRef.current, {
            y: -100,
            opacity: 0,
            duration: 0.6,
            ease: "power3.inOut",
            scrollTrigger: {
              trigger: document.body,
              start: "150px top",
              toggleActions: "play none none reverse",
            },
          });
        };

        heroMm = gsap.matchMedia();

        heroMm.add("(min-width: 992px)", () => {
          let revealed = false;
          const revealDesktopHeader = () => {
            if (revealed || !headerRef.current) return;
            revealed = true;
            gsap.set(headerRef.current, {
              opacity: 1,
              onComplete: setupScrollTrigger,
            });
          };

          onPreloaderComplete = revealDesktopHeader;
          window.addEventListener("preloader:complete", onPreloaderComplete, {
            once: true,
          });
          fallbackCall = gsap.delayedCall(
            PRELOADER_TIMING.headerDesktopDelay + 0.25,
            revealDesktopHeader,
          );
        });

        heroMm.add("(max-width: 991px)", () => {
          gsap.fromTo(
            headerRef.current,
            { opacity: 0 },
            {
              opacity: 1,
              delay: PRELOADER_TIMING.headerMobileDelay,
              duration: 1.2,
              ease: "power2.out",
              onComplete: setupScrollTrigger,
            },
          );
        });

        // Lazy-split on first hover so #header-logo's layout never shifts after preloader handoff
        initHoverEffect(true);
      } else if (variant === "about") {
        const mm = gsap.matchMedia();

        mm.add("(min-width: 1200px)", () => {
          const trigger = triggerRef?.current || headerRef.current?.parentElement;
          const workCard = document.querySelector(".sticky-card:last-child");

          gsap.fromTo(
            headerRef.current,
            { x: 150, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 1.2,
              ease: "power3.out",
              scrollTrigger: {
                trigger: trigger,
                start: "top 60%",
                toggleActions: "play none none reverse",
              },
            },
          );

          // Slide out ONLY when Work section actually enters the viewport
          if (workCard && workCard !== trigger) {
            gsap.to(headerRef.current, {
              y: -100,
              opacity: 0,
              ease: "power3.in",
              scrollTrigger: {
                trigger: workCard,
                start: "top 10%",
                end: "top top",
                scrub: true,
              },
            });
          }

          initHoverEffect();
        });
      } else if (variant === "work") {
        // Fallback if triggerRef is not yet assigned
        const trigger = triggerRef?.current || headerRef.current?.parentElement;

        // Slide up and fade in reveal
        gsap.fromTo(
          headerRef.current,
          { y: 150, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 1.2,
            ease: "power3.out",
            scrollTrigger: {
              trigger: trigger,
              start: "top 80%",
              toggleActions: "play reverse play reverse",
            },
          },
        );

        initHoverEffect();
      }

      return () => {
        if (onPreloaderComplete) {
          window.removeEventListener("preloader:complete", onPreloaderComplete);
        }
        if (fallbackCall) fallbackCall.kill();
        if (heroMm) heroMm.revert();
        if (handleMouseEnter && logoEl) {
          logoEl.removeEventListener("mouseenter", handleMouseEnter);
          logoEl.removeEventListener("mouseleave", handleMouseLeave);
        }
        if (split) split.revert();
      };
    },
    { scope: headerRef },
  );

  return (
    <header
      ref={headerRef}
      className={`w-full absolute top-0 right-0 z-20 ${
        variant === "about" ? "hidden min-[1200px]:flex" : "flex"
      } justify-center lg:justify-end items-center p-6 sm:p-10 font-main font-black text-white text-[clamp(1.75rem,5vw,2.5rem)] tracking-tighter opacity-0 box-border`}
    >
      <Link
        id={variant === "hero" ? "header-logo" : undefined}
        href="/"
        ref={logoRef}
        className="inline-block lowercase leading-none"
        style={{ fontKerning: "none" }}
      >
        code.gorrilla
      </Link>
    </header>
  );
};

export default Header;
