"use client";
import React, { useRef, useState } from "react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(Flip, SplitText);

export const PRELOADER_TIMING = {
  outroStart: 4.85,
  heroRevealDelay: 5.6,
  headerDesktopDelay: 6.35,
  headerHoverDelay: 6.4,
  headerMobileDelay: 5.6,
};

/**
 * Adds a parabolic ball-bounce sequence (up with gravity decel, down with gravity accel)
 * with subtle squash-and-stretch on impact.
 */
function addParabolicBounces(tl, target, bounces, startLabel) {
  let offset = 0;
  bounces.forEach(({ peak, halfDuration, squashX = 1.2, squashY = 0.8 }) => {
    const at = offset === 0 ? startLabel : `${startLabel}+=${offset}`;
    const apexAt = `${startLabel}+=${offset + halfDuration}`;

    // Impact squash right before rebound
    if (squashX !== 1 || squashY !== 1) {
      tl.to(
        target,
        {
          scaleX: squashX,
          scaleY: squashY,
          duration: 0.04,
          ease: "power1.out",
        },
        at,
      ).to(
        target,
        {
          scaleX: 1,
          scaleY: 1,
          duration: Math.max(0.08, halfDuration * 0.6),
          ease: "power2.out",
        },
        `${startLabel}+=${offset + 0.04}`,
      );
    }

    tl.to(
      target,
      {
        y: -peak,
        duration: halfDuration,
        ease: "power2.out",
      },
      at,
    ).to(
      target,
      {
        y: 0,
        duration: halfDuration,
        ease: "power2.in",
      },
      apexAt,
    );

    offset += halfDuration * 2;
  });
}

const Preloader = ({ onComplete }) => {
  const container = useRef(null);
  const textRef = useRef(null);
  const exactTextRef = useRef(null);
  const animatedLayerRef = useRef(null);
  const codeGroupRef = useRef(null);
  const gorrillaGroupRef = useRef(null);
  const dotSlotRef = useRef(null);
  const dotBaselineProbeRef = useRef(null);
  const dotRef = useRef(null);
  const [isMounted, setIsMounted] = useState(true);

  useGSAP(
    () => {
      const dotEl = dotRef.current;
      const dotSlotEl = dotSlotRef.current;
      const dotBaselineProbeEl = dotBaselineProbeRef.current;
      const exactTextEl = exactTextRef.current;
      const animatedLayerEl = animatedLayerRef.current;
      const codeGroupEl = codeGroupRef.current;
      const gorrillaGroupEl = gorrillaGroupRef.current;

      if (
        !dotEl ||
        !dotSlotEl ||
        !dotBaselineProbeEl ||
        !exactTextEl ||
        !animatedLayerEl ||
        !codeGroupEl ||
        !gorrillaGroupEl
      ) {
        return;
      }

      // Split 'code' and 'gorrilla' via SplitText to preserve exact Satoshi glyph metrics
      // Note: SplitText skips display:inline-block when tag:"span" unless charsClass sets it
      const codeSplit = new SplitText(codeGroupEl, {
        type: "chars",
        tag: "span",
        charsClass: "inline-block relative",
      });
      const gorrillaSplit = new SplitText(gorrillaGroupEl, {
        type: "chars",
        tag: "span",
        charsClass: "inline-block relative",
      });
      const allLetters = [...codeSplit.chars, ...gorrillaSplit.chars];

      if (allLetters.length === 0) {
        codeSplit.revert();
        gorrillaSplit.revert();
        return;
      }

      // Align dot's bottom edge precisely to the alphabetic baseline inside dotSlotEl
      const baselineY = dotBaselineProbeEl.offsetTop;
      const dotHeight = dotEl.offsetHeight;
      dotEl.style.top = `${baselineY - dotHeight}px`;

      const vw = window.innerWidth;
      const vh = window.innerHeight;

      // Measure resting positions before applying initial animation offsets
      const dotRect = dotEl.getBoundingClientRect();
      const slotRect = dotSlotEl.getBoundingClientRect();
      const dotCenterX = dotRect.left + dotRect.width / 2;

      const startX = -(dotCenterX + dotRect.width + 24);
      const rightPadding = Math.max(28, vw * 0.06);
      const rightEdgeX = vw - rightPadding - dotRect.width / 2 - dotCenterX;
      const slotHalfWidth = slotRect.width / 2;

      const entryPeak = Math.min(vh * 0.3, 260);
      const bounceScale = Math.min(1.15, Math.max(0.65, vh / 820));

      // Approximate ratio of Satoshi's period glyph to the larger 0.24em preloader dot
      const targetDotScale = 0.72;

      // Initial state: words invisible & pushed together (no space between 'code' and 'gorrilla')
      gsap.set(exactTextEl, { opacity: 0 });
      gsap.set(animatedLayerEl, { opacity: 1 });
      gsap.set(codeGroupEl, { x: slotHalfWidth });
      gsap.set(gorrillaGroupEl, { x: -slotHalfWidth });
      gsap.set(dotEl, {
        x: startX,
        y: -entryPeak,
        scaleX: 1,
        scaleY: 1,
        transformOrigin: "center bottom",
      });

      allLetters.forEach((letter, idx) => {
        const dir = idx % 2 === 0 ? 1 : -1;
        gsap.set(letter, {
          opacity: 0,
          y: 125,
          x: 0,
          scaleX: 0.62,
          scaleY: 0.62,
          rotation: -dir * 22,
          skewX: -dir * 10,
          transformOrigin: "center center",
        });
      });

      const tl = gsap.timeline({
        onComplete: () => {
          window.dispatchEvent(new CustomEvent("preloader:complete"));
          setIsMounted(false);
          onComplete?.();
        },
      });

      // ── 1. Ball enters from left edge with prominent, readable bounce animation ──
      const entryDropDuration = 0.26;
      const travelBounces = [
        { peak: 215 * bounceScale, halfDuration: 0.28, squashX: 1.36, squashY: 0.68 },
        { peak: 165 * bounceScale, halfDuration: 0.25, squashX: 1.3, squashY: 0.74 },
        { peak: 120 * bounceScale, halfDuration: 0.22, squashX: 1.24, squashY: 0.79 },
      ];
      const travelTotalDuration =
        entryDropDuration +
        travelBounces.reduce((sum, b) => sum + b.halfDuration * 2, 0);

      tl.to(
        dotEl,
        {
          x: rightEdgeX,
          duration: travelTotalDuration,
          ease: "power1.out",
        },
        0,
      );

      // Initial drop from mid-air left entry onto the baseline
      tl.to(
        dotEl,
        {
          y: 0,
          duration: entryDropDuration,
          ease: "power2.in",
        },
        0,
      );

      tl.addLabel("firstHit", entryDropDuration);
      addParabolicBounces(tl, dotEl, travelBounces, "firstHit");

      // ── 2 & 3. Ball reaches right edge -> letters float up like balloons; ball damps ──
      tl.addLabel("lettersStart", travelTotalDuration);

      // In-place bouncing with gradually reducing height and bounce rate
      addParabolicBounces(
        tl,
        dotEl,
        [
          { peak: 102 * bounceScale, halfDuration: 0.17, squashX: 1.24, squashY: 0.78 },
          { peak: 68 * bounceScale, halfDuration: 0.2, squashX: 1.18, squashY: 0.84 },
          { peak: 38 * bounceScale, halfDuration: 0.23, squashX: 1.12, squashY: 0.89 },
          { peak: 16 * bounceScale, halfDuration: 0.26, squashX: 1.07, squashY: 0.94 },
        ],
        "lettersStart",
      );

      // Staggered balloon-float + pronounced jiggly bounce for 'code' followed by 'gorrilla'
      const letterStagger = 0.07;
      const letterAnimDuration = 0.9;
      allLetters.forEach((letter, idx) => {
        const dir = idx % 2 === 0 ? 1 : -1;
        const startAt = `lettersStart+=${idx * letterStagger}`;

        const letterTl = gsap.timeline();
        letterTl
          .to(
            letter,
            {
              opacity: 1,
              duration: 0.16,
              ease: "power1.out",
            },
            0,
          )
          .to(
            letter,
            {
              y: -32,
              x: dir * 11,
              rotation: dir * 18,
              skewX: dir * 12,
              scaleX: 0.84,
              scaleY: 1.2,
              duration: 0.22,
              ease: "power2.out",
            },
            0,
          )
          .to(letter, {
            y: 15,
            x: -dir * 9,
            rotation: -dir * 14,
            skewX: -dir * 11,
            scaleX: 1.18,
            scaleY: 0.84,
            duration: 0.16,
            ease: "sine.inOut",
          })
          .to(letter, {
            y: -11,
            x: dir * 6,
            rotation: dir * 10,
            skewX: dir * 8,
            scaleX: 0.9,
            scaleY: 1.12,
            duration: 0.15,
            ease: "sine.inOut",
          })
          .to(letter, {
            y: 5,
            x: -dir * 4,
            rotation: -dir * 5,
            skewX: -dir * 4,
            scaleX: 1.07,
            scaleY: 0.94,
            duration: 0.13,
            ease: "sine.inOut",
          })
          .to(letter, {
            y: -2,
            x: dir * 2,
            rotation: dir * 2.5,
            skewX: dir * 2,
            scaleX: 0.97,
            scaleY: 1.03,
            duration: 0.12,
            ease: "sine.inOut",
          })
          .to(letter, {
            y: 0,
            x: 0,
            rotation: 0,
            skewX: 0,
            scaleX: 1,
            scaleY: 1,
            duration: 0.12,
            ease: "power2.out",
          });

        tl.add(letterTl, startAt);
      });

      // ── 4. Wait 5ms after all letters stand straight, then gently spring 'code' & 'gorrilla' apart ──
      const lettersFinishTime =
        travelTotalDuration + (allLetters.length - 1) * letterStagger + letterAnimDuration;
      tl.addLabel("lettersEnd", lettersFinishTime);
      tl.addLabel("pushApart", "lettersEnd+=0.005");

      const pushOvershoot = Math.max(4, slotHalfWidth * 0.25);

      tl.to(
        codeGroupEl,
        {
          x: -pushOvershoot,
          duration: 0.22,
          ease: "power2.out",
        },
        "pushApart",
      )
        .to(
          gorrillaGroupEl,
          {
            x: pushOvershoot,
            duration: 0.22,
            ease: "power2.out",
          },
          "pushApart",
        )
        .to(
          codeGroupEl,
          {
            x: 0,
            duration: 0.62,
            ease: "elastic.out(1, 0.28)",
          },
          "pushApart+=0.22",
        )
        .to(
          gorrillaGroupEl,
          {
            x: 0,
            duration: 0.62,
            ease: "elastic.out(1, 0.28)",
          },
          "pushApart+=0.22",
        );

      // ── 5. White dot dashes into the opened space, aligned with the word baseline ──
      tl.addLabel("dotDash", "pushApart+=0.42");
      tl.to(
        dotEl,
        {
          x: rightEdgeX + 14,
          y: 0,
          scaleX: 0.82,
          scaleY: 1.2,
          duration: 0.11,
          ease: "power2.out",
        },
        "dotDash",
      )
        .to(dotEl, {
          x: rightEdgeX * 0.35,
          scaleX: 1.42,
          scaleY: 0.74,
          duration: 0.26,
          ease: "power2.in",
        })
        .to(dotEl, {
          x: 0,
          scaleX: 0.86,
          scaleY: 1.15,
          duration: 0.2,
          ease: "power2.out",
        })
        .to(dotEl, {
          scaleX: 1,
          scaleY: 1,
          duration: 0.18,
          ease: "elastic.out(1, 0.48)",
        });

      const mm = gsap.matchMedia();

      // ── 6. Outro & Flip Text Handoff to Header Logo ──
      tl.addLabel("outro", PRELOADER_TIMING.outroStart);

      tl.to(
        container.current,
        {
          backgroundColor: "rgba(255, 255, 255, 0)",
          duration: 1.2,
          ease: "power2.inOut",
        },
        "outro",
      );

      mm.add("(min-width: 992px)", () => {
        const isWorkReturn =
          typeof window !== "undefined" &&
          (window.location.hash === "#work" ||
            window.location.search.includes("card="));

        const headerLogo = document.querySelector("#header-logo");

        if (headerLogo && !isWorkReturn) {
          // Morph dot size & cross-fade smoothly into exact 'code.gorrilla' text mid-flight
          // so Flip.fit lands pixel-identically on #header-logo with zero snap
          tl.to(
            dotEl,
            {
              scaleX: targetDotScale,
              scaleY: targetDotScale,
              duration: 0.4,
              ease: "power2.inOut",
            },
            "outro+=0.1",
          )
            .to(
              exactTextEl,
              {
                opacity: 1,
                duration: 0.25,
                ease: "power1.inOut",
              },
              "outro+=0.25",
            )
            .to(
              animatedLayerEl,
              {
                opacity: 0,
                duration: 0.25,
                ease: "power1.inOut",
              },
              "outro+=0.4",
            );

          // Desktop Fresh Landing: Text physically fits itself over header logo using Flip
          tl.add(
            Flip.fit(textRef.current, headerLogo, {
              duration: 1.5,
              ease: "power3.inOut",
              scale: true,
            }),
            "outro",
          );
        } else {
          // Desktop Work Return: Smooth upward float & fade out directly revealing Work section
          tl.to(
            textRef.current,
            {
              scale: 0.7,
              y: -60,
              opacity: 0,
              duration: 1.2,
              ease: "power3.inOut",
            },
            "outro",
          );
        }
      });

      mm.add("(max-width: 991px)", () => {
        tl.to(
          textRef.current,
          {
            y: -80,
            scale: 0.5,
            opacity: 0,
            duration: 1.2,
            ease: "power3.inOut",
          },
          "outro",
        );
      });

      return () => {
        mm.revert();
        codeSplit.revert();
        gorrillaSplit.revert();
      };
    },
    { scope: container },
  );

  if (!isMounted) return null;

  return (
    <div
      ref={container}
      className="fixed inset-0 z-[100] bg-brand-blue flex flex-col md:flex-row justify-center items-center pointer-events-none overflow-hidden"
    >
      <div
        ref={textRef}
        className="relative text-[12vw] sm:text-[10vw] md:text-[8rem] font-main font-black tracking-tighter lowercase leading-none whitespace-nowrap w-max max-w-none text-white select-none"
        style={{ fontKerning: "none" }}
      >
        {/* Exact un-split reference ensures textRef matches #header-logo's exact aspect ratio */}
        <span
          ref={exactTextRef}
          aria-hidden="true"
          className="inline-block opacity-0 pointer-events-none"
        >
          code.gorrilla
        </span>

        {/* Animated layer overlaid on the exact same baseline */}
        <span
          ref={animatedLayerRef}
          className="absolute inset-0 inline-block whitespace-nowrap"
        >
          <span ref={codeGroupRef} className="inline-block">
            code
          </span>

          <span
            ref={dotSlotRef}
            aria-hidden="true"
            className="relative inline-block"
          >
            <span className="opacity-0 select-none">.</span>
            <span
              ref={dotBaselineProbeRef}
              className="inline-block w-0 h-0 align-baseline"
            />
            <span
              ref={dotRef}
              className="block absolute left-0 right-0 mx-auto w-[0.24em] h-[0.24em] rounded-full bg-white"
            />
          </span>

          <span ref={gorrillaGroupRef} className="inline-block">
            gorrilla
          </span>
        </span>
      </div>
    </div>
  );
};

export default Preloader;
