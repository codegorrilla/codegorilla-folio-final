"use client";
import React, { useRef, useState } from "react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(Flip);

const CODE_CHARS = ["c", "o", "d", "e"];
const GORRILLA_CHARS = ["g", "o", "r", "r", "i", "l", "l", "a"];

export const PRELOADER_TIMING = {
  outroStart: 3.7,
  heroRevealDelay: 4.45,
  headerDesktopDelay: 5.2,
  headerHoverDelay: 5.25,
  headerMobileDelay: 4.45,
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
  const codeGroupRef = useRef(null);
  const gorrillaGroupRef = useRef(null);
  const dotSlotRef = useRef(null);
  const dotRef = useRef(null);
  const codeLetterRefs = useRef([]);
  const gorrillaLetterRefs = useRef([]);
  const [isMounted, setIsMounted] = useState(true);

  useGSAP(
    () => {
      const dotEl = dotRef.current;
      const dotSlotEl = dotSlotRef.current;
      const codeGroupEl = codeGroupRef.current;
      const gorrillaGroupEl = gorrillaGroupRef.current;
      const allLetters = [
        ...codeLetterRefs.current,
        ...gorrillaLetterRefs.current,
      ].filter(Boolean);

      if (
        !dotEl ||
        !dotSlotEl ||
        !codeGroupEl ||
        !gorrillaGroupEl ||
        allLetters.length === 0
      ) {
        return;
      }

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

      const entryPeak = Math.min(vh * 0.2, 165);
      const bounceScale = Math.min(1, Math.max(0.55, vw / 1100));

      // Initial state: words invisible & pushed together (no space between 'code' and 'gorrilla')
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
          y: 115,
          x: 0,
          scaleX: 0.72,
          scaleY: 0.72,
          rotation: -dir * 15,
          transformOrigin: "center center",
        });
      });

      const tl = gsap.timeline({
        onComplete: () => {
          setIsMounted(false);
          onComplete?.();
        },
      });

      // ── 1. Ball enters from left edge with bounce animation across viewport ──
      const entryDropDuration = 0.16;
      const travelBounces = [
        { peak: 135 * bounceScale, halfDuration: 0.16, squashX: 1.24, squashY: 0.78 },
        { peak: 98 * bounceScale, halfDuration: 0.15, squashX: 1.2, squashY: 0.82 },
        { peak: 72 * bounceScale, halfDuration: 0.14, squashX: 1.16, squashY: 0.86 },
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
          { peak: 56 * bounceScale, halfDuration: 0.13, squashX: 1.14, squashY: 0.87 },
          { peak: 34 * bounceScale, halfDuration: 0.16, squashX: 1.1, squashY: 0.91 },
          { peak: 18 * bounceScale, halfDuration: 0.2, squashX: 1.06, squashY: 0.95 },
          { peak: 8 * bounceScale, halfDuration: 0.25, squashX: 1.03, squashY: 0.97 },
        ],
        "lettersStart",
      );

      // Staggered balloon-float + jiggly bounce for 'code' followed by 'gorrilla'
      const letterStagger = 0.075;
      allLetters.forEach((letter, idx) => {
        const dir = idx % 2 === 0 ? 1 : -1;
        const startAt = `lettersStart+=${idx * letterStagger}`;

        const letterTl = gsap.timeline();
        letterTl
          .to(
            letter,
            {
              opacity: 1,
              duration: 0.18,
              ease: "power1.out",
            },
            0,
          )
          .to(
            letter,
            {
              y: -24,
              x: dir * 7,
              rotation: dir * 11,
              scaleX: 0.91,
              scaleY: 1.12,
              duration: 0.26,
              ease: "power2.out",
            },
            0,
          )
          .to(letter, {
            y: 10,
            x: -dir * 5,
            rotation: -dir * 8,
            scaleX: 1.09,
            scaleY: 0.91,
            duration: 0.18,
            ease: "sine.inOut",
          })
          .to(letter, {
            y: -6,
            x: dir * 3,
            rotation: dir * 4,
            scaleX: 0.96,
            scaleY: 1.04,
            duration: 0.16,
            ease: "sine.inOut",
          })
          .to(letter, {
            y: 0,
            x: 0,
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
            duration: 0.14,
            ease: "power2.out",
          });

        tl.add(letterTl, startAt);
      });

      // ── 4. Wait 5ms after all letters stand straight, then push 'code' & 'gorrilla' apart ──
      const lettersFinishTime =
        travelTotalDuration + (allLetters.length - 1) * letterStagger + 0.74;
      tl.addLabel("lettersEnd", lettersFinishTime);
      tl.addLabel("pushApart", "lettersEnd+=0.005");

      tl.to(
        codeGroupEl,
        {
          x: 0,
          duration: 0.44,
          ease: "back.out(2.3)",
        },
        "pushApart",
      ).to(
        gorrillaGroupEl,
        {
          x: 0,
          duration: 0.44,
          ease: "back.out(2.3)",
        },
        "pushApart",
      );

      // ── 5. White dot dashes into the opened space, aligned with the word baseline ──
      tl.addLabel("dotDash", "pushApart+=0.38");
      tl.to(
        dotEl,
        {
          x: rightEdgeX + 10,
          y: 0,
          scaleX: 0.82,
          scaleY: 1.18,
          duration: 0.06,
          ease: "power2.out",
        },
        "dotDash",
      )
        .to(dotEl, {
          x: rightEdgeX * 0.22,
          scaleX: 1.55,
          scaleY: 0.68,
          duration: 0.2,
          ease: "power3.in",
        })
        .to(dotEl, {
          x: 0,
          scaleX: 0.86,
          scaleY: 1.14,
          duration: 0.12,
          ease: "power2.out",
        })
        .to(dotEl, {
          scaleX: 1,
          scaleY: 1,
          duration: 0.12,
          ease: "elastic.out(1, 0.5)",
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

      return () => mm.revert();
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
        <span ref={codeGroupRef} className="inline-block">
          {CODE_CHARS.map((char, idx) => (
            <span
              key={`code-${idx}`}
              ref={(el) => {
                codeLetterRefs.current[idx] = el;
              }}
              className="inline-block"
            >
              {char}
            </span>
          ))}
        </span>

        {/* Empty inline-block aligns bottom edge precisely with alphabetic baseline */}
        <span
          ref={dotSlotRef}
          aria-hidden="true"
          className="relative inline-block align-baseline w-[0.25em] h-[0.19em]"
        >
          <span
            ref={dotRef}
            className="block absolute bottom-0 left-0 right-0 mx-auto w-[0.19em] h-[0.19em] rounded-full bg-white"
          />
        </span>

        <span ref={gorrillaGroupRef} className="inline-block">
          {GORRILLA_CHARS.map((char, idx) => (
            <span
              key={`gorrilla-${idx}`}
              ref={(el) => {
                gorrillaLetterRefs.current[idx] = el;
              }}
              className="inline-block"
            >
              {char}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
};

export default Preloader;
