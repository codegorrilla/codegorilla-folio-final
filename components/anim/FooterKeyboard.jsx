"use client";
import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const MAX_POOL_KEYS = 12;

// Exact canonical display words mapped from normalized user input
const STACK_DICTIONARY = {
  react: "React",
  tanstack: "Tanstack",
  tanstacksuite: "Tanstack",
  tanstackquery: "Tanstack",
  typescript: "Typescript",
  ts: "Typescript",
  nodejs: "Node",
  "node.js": "Node",
  nextjs: "Next.js",
  "next.js": "Next.js",
  tailwindcss: "Tailwind",
  expressjs: "Express",
  postgresql: "PostgreSQL",
  mongodb: "MongoDB",
  gsap: "GSAP",
  figma: "Figma",
  illustrator: "Illustrator",
  bun: "Bun",
  github: "GitHub",
  gitlab: "GitLab",
  prisma: "Prisma",
  supabase: "Supabase",
  lenis: "Lenis",
};

// Prefix words wait briefly (450ms pause or Enter) so longer names like "GitHub" / "MongoDB" aren't cut short
const PREFIX_STACK_DICTIONARY = {
  node: "Node",
  next: "Next.js",
  tailwind: "Tailwind",
  express: "Express",
  postgres: "PostgreSQL",
  mongo: "MongoDB",
  git: "Git",
};

const QUICK_CHIPS = [
  { label: "React", word: "React" },
  { label: "TanStack", word: "Tanstack" },
  { label: "TypeScript", word: "Typescript" },
  { label: "Node", word: "Node" },
];

// Compact 4-row QWERTY keyboard geometry inside SVG coordinate space (1000 x 325)
const KEYBOARD_ROWS = [
  {
    y: 26,
    keys: [
      { id: "Q", label: "Q", x: 35, w: 84 },
      { id: "W", label: "W", x: 129, w: 84 },
      { id: "E", label: "E", x: 223, w: 84 },
      { id: "R", label: "R", x: 317, w: 84 },
      { id: "T", label: "T", x: 411, w: 84 },
      { id: "Y", label: "Y", x: 505, w: 84 },
      { id: "U", label: "U", x: 599, w: 84 },
      { id: "I", label: "I", x: 693, w: 84 },
      { id: "O", label: "O", x: 787, w: 84 },
      { id: "P", label: "P", x: 881, w: 84 },
    ],
  },
  {
    y: 100,
    keys: [
      { id: "A", label: "A", x: 74, w: 84 },
      { id: "S", label: "S", x: 168, w: 84 },
      { id: "D", label: "D", x: 262, w: 84 },
      { id: "F", label: "F", x: 356, w: 84 },
      { id: "G", label: "G", x: 450, w: 84 },
      { id: "H", label: "H", x: 544, w: 84 },
      { id: "J", label: "J", x: 638, w: 84 },
      { id: "K", label: "K", x: 732, w: 84 },
      { id: "L", label: "L", x: 826, w: 84 },
    ],
  },
  {
    y: 174,
    keys: [
      { id: "SHIFT", label: "↑", x: 32, w: 100, util: true },
      { id: "Z", label: "Z", x: 142, w: 78 },
      { id: "X", label: "X", x: 230, w: 78 },
      { id: "C", label: "C", x: 318, w: 78 },
      { id: "V", label: "V", x: 406, w: 78 },
      { id: "B", label: "B", x: 494, w: 78 },
      { id: "N", label: "N", x: 582, w: 78 },
      { id: "M", label: "M", x: 670, w: 78 },
      { id: "COMMA", label: ",", x: 758, w: 56, util: true },
      { id: "DOT", label: ".", x: 824, w: 56, util: true },
      { id: "ENTER", label: "↵", x: 890, w: 78, util: true },
    ],
  },
  {
    y: 250,
    keys: [{ id: "SPACE", label: "", x: 245, w: 510, util: true }],
  },
];

const charToKeyId = (ch) => {
  if (ch === ".") return "DOT";
  if (ch === ",") return "COMMA";
  if (ch === " ") return "SPACE";
  return ch.toUpperCase();
};

const normalizeStackQuery = (raw) => raw.trim().toLowerCase().replace(/\s+/g, "");

export const FooterKeyboard = ({ footerRef }) => {
  const uid = useId().replace(/:/g, "");
  const rootRef = useRef(null);
  const orangeCurvePathRef = useRef(null);
  const keyboardWrapRef = useRef(null);
  const promptWrapRef = useRef(null);
  const inputBoxRef = useRef(null);
  const inputElRef = useRef(null);
  const keySlotRefs = useRef({});
  const keyGlowRefs = useRef({});
  const poolOuterRefs = useRef([]);
  const poolInnerRefs = useRef([]);
  const poolCharRefs = useRef([]);

  const activeTlRef = useRef(null);
  const prefixTimerRef = useRef(null);
  const matchDelayRef = useRef(null);
  const isPlayingWordRef = useRef(false);
  const isFooterVisibleRef = useRef(false);
  const lastLiveGlowsRef = useRef({});

  const [inputValue, setInputValue] = useState("");
  const [matchState, setMatchState] = useState("idle"); // "idle" | "matched" | "error"
  const [isLocked, setIsLocked] = useState(false);

  const setSocketGlow = useCallback((keyId, active) => {
    const glowEl = keyGlowRefs.current[keyId];
    const slotEl = keySlotRefs.current[keyId];
    if (glowEl) {
      gsap.to(glowEl, {
        opacity: active ? 1 : 0,
        duration: active ? 0.16 : 0.28,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
    if (slotEl) {
      gsap.to(slotEl, {
        y: active ? 2.5 : 0,
        duration: 0.14,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
  }, []);

  const clearAllGlows = useCallback(() => {
    lastLiveGlowsRef.current = {};
    Object.keys(keyGlowRefs.current).forEach((k) => {
      const glowEl = keyGlowRefs.current[k];
      const slotEl = keySlotRefs.current[k];
      if (glowEl) gsap.set(glowEl, { opacity: 0 });
      if (slotEl) gsap.set(slotEl, { y: 0 });
    });
  }, []);

  // Sync live typing highlights onto the 3D QWERTY keyboard sockets
  const syncLiveTypingGlow = useCallback(
    (text) => {
      const nextCounts = {};
      for (const ch of text) {
        const keyId = charToKeyId(ch);
        if (keyGlowRefs.current[keyId]) {
          nextCounts[keyId] = (nextCounts[keyId] || 0) + 1;
        }
      }

      const prevCounts = lastLiveGlowsRef.current;
      const allKeys = new Set([...Object.keys(prevCounts), ...Object.keys(nextCounts)]);
      allKeys.forEach((keyId) => {
        const wasLit = (prevCounts[keyId] || 0) > 0;
        const isLit = (nextCounts[keyId] || 0) > 0;
        if (wasLit !== isLit) {
          setSocketGlow(keyId, isLit);
        }
      });
      lastLiveGlowsRef.current = nextCounts;
    },
    [setSocketGlow],
  );

  const showPrompt = useCallback((immediate = false) => {
    const promptWrap = promptWrapRef.current;
    if (!promptWrap) return;
    gsap.killTweensOf(promptWrap);

    if (immediate) {
      gsap.set(promptWrap, {
        y: 0,
        scale: 1,
        opacity: 1,
        pointerEvents: "auto",
      });
      return;
    }

    gsap.fromTo(
      promptWrap,
      { y: 68, scale: 0.9, opacity: 0, pointerEvents: "auto" },
      {
        y: 0,
        scale: 1,
        opacity: 1,
        pointerEvents: "auto",
        duration: 0.9,
        ease: "elastic.out(1, 0.62)",
      },
    );
  }, []);

  const hidePromptDown = useCallback(() => {
    const promptWrap = promptWrapRef.current;
    if (!promptWrap) return;
    gsap.killTweensOf(promptWrap);
    gsap.to(promptWrap, {
      y: 68,
      scale: 0.92,
      opacity: 0,
      pointerEvents: "none",
      duration: 0.35,
      ease: "power2.in",
    });
  }, []);

  // Trigger the full keyboard bubble sequence for a matched tech word
  const launchWordAnimation = useCallback(
    (displayWord) => {
      const footer = footerRef?.current;
      const promptWrap = promptWrapRef.current;
      const outers = poolOuterRefs.current.slice(0, MAX_POOL_KEYS);
      const inners = poolInnerRefs.current.slice(0, MAX_POOL_KEYS);
      const chars = poolCharRefs.current.slice(0, MAX_POOL_KEYS);

      if (
        !footer ||
        !promptWrap ||
        outers.some((el) => !el) ||
        inners.some((el) => !el) ||
        chars.some((el) => !el)
      ) {
        return;
      }

      clearTimeout(prefixTimerRef.current);
      matchDelayRef.current?.kill();
      activeTlRef.current?.kill();

      isPlayingWordRef.current = true;
      setIsLocked(true);
      setMatchState("matched");
      syncLiveTypingGlow(displayWord);

      const getKeyOriginInFooter = (keyId) => {
        const footerRect = footer.getBoundingClientRect();
        const keyEl = keySlotRefs.current[keyId];
        if (!keyEl || footerRect.width <= 0) {
          return { x: footerRect.width / 2, y: footerRect.height - 90 };
        }
        const keyRect = keyEl.getBoundingClientRect();
        return {
          x: keyRect.left - footerRect.left + keyRect.width / 2,
          y: keyRect.top - footerRect.top + keyRect.height / 2,
        };
      };

      // Step 1: Turn input emerald green briefly, then vanish with spring effect
      matchDelayRef.current = gsap.delayedCall(0.24, () => {
        gsap.to(promptWrap, {
          scale: 0,
          y: 16,
          opacity: 0,
          pointerEvents: "none",
          duration: 0.42,
          ease: "back.in(1.8)",
          onComplete: () => {
            setInputValue("");
            setMatchState("idle");
            clearAllGlows();

            if (keyboardWrapRef.current) {
              gsap.set(keyboardWrapRef.current, { yPercent: 0, scale: 1, opacity: 1 });
            }

            const footerRect = footer.getBoundingClientRect();
            const letters = displayWord.split("").slice(0, MAX_POOL_KEYS);
            const count = letters.length;

            const spacing = Math.min(
              68,
              Math.max(48, (footerRect.width * 0.58) / Math.max(5, count)),
            );
            const totalW = (count - 1) * spacing;
            const startWordX = footerRect.width / 2 - totalW / 2;
            const midY = footerRect.height * 0.5;
            const ceilingY = 26;

            const origins = letters.map((ch) => getKeyOriginInFooter(charToKeyId(ch)));
            const airborneCounts = {};

            const bumpAirborneGlow = (keyId, delta) => {
              airborneCounts[keyId] = Math.max(0, (airborneCounts[keyId] || 0) + delta);
              setSocketGlow(keyId, airborneCounts[keyId] > 0);
            };

            for (let i = 0; i < MAX_POOL_KEYS; i += 1) {
              gsap.killTweensOf([outers[i], inners[i]]);
              gsap.set(inners[i], { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 });
              if (i < count) {
                chars[i].textContent = letters[i];
                gsap.set(outers[i], {
                  x: origins[i].x,
                  y: origins[i].y,
                  scale: 0.72,
                  rotationX: 46,
                  opacity: 0,
                  transformPerspective: 650,
                });
              } else {
                gsap.set(outers[i], { opacity: 0 });
              }
            }

            const tl = gsap.timeline({
              onComplete: () => {
                clearAllGlows();
                isPlayingWordRef.current = false;
                setIsLocked(false);
                if (isFooterVisibleRef.current) {
                  showPrompt(false);
                }
              },
            });
            activeTlRef.current = tl;

            const riseDuration = 0.92;
            const launchGap = 0.4; // Exact 0.4s staggered key launch
            const wordFormedTime = (count - 1) * launchGap + riseDuration;
            const holdDuration = 3.6; // Stays formed 3.6s (within 3s–5s requirement)
            const riseOutStart = wordFormedTime + holdDuration;

            // Phase A: Staggered launch from keyboard slots -> middle formed word
            letters.forEach((ch, i) => {
              const keyId = charToKeyId(ch);
              const launchAt = i * launchGap;
              const origin = origins[i];
              const targetX = startWordX + i * spacing;
              const driftX = (i % 2 === 0 ? -1 : 1) * 22;

              tl.call(() => bumpAirborneGlow(keyId, 1), null, launchAt);

              tl.to(
                outers[i],
                {
                  keyframes: [
                    {
                      x: origin.x + driftX,
                      y: origin.y - (origin.y - midY) * 0.48,
                      rotationX: 16,
                      scale: 0.92,
                      opacity: 1,
                      duration: riseDuration * 0.46,
                      ease: "power1.out",
                    },
                    {
                      x: targetX,
                      y: midY,
                      rotationX: 0,
                      scale: 1,
                      opacity: 1,
                      duration: riseDuration * 0.54,
                      ease: "back.out(1.2)",
                    },
                  ],
                },
                launchAt,
              );
            });

            // Phase B: Inter-bubble friction hold while word stays formed
            const frictionProxy = { phase: 0 };
            tl.to(
              frictionProxy,
              {
                phase: holdDuration,
                duration: holdDuration,
                ease: "none",
                onUpdate: () => {
                  const t = frictionProxy.phase;
                  const fadeEnv =
                    t < 0.35
                      ? t / 0.35
                      : t > holdDuration - 0.35
                        ? Math.max(0, (holdDuration - t) / 0.35)
                        : 1;

                  for (let i = 0; i < count; i += 1) {
                    const dx = Math.sin(t * 3.6 + i * 2.15) * 4.2 * fadeEnv;
                    const dy = Math.cos(t * 4.4 + i * 1.7) * 5.2 * fadeEnv;
                    const rot = Math.sin(t * 3.0 + i * 2.5) * 3.8 * fadeEnv;
                    const squish = Math.sin(t * 5.0 + i * 1.9) * 0.035 * fadeEnv;

                    gsap.set(inners[i], {
                      x: dx,
                      y: dy,
                      rotation: rot,
                      scaleX: 1 + squish,
                      scaleY: 1 - squish,
                    });
                  }
                },
                onComplete: () => {
                  for (let i = 0; i < count; i += 1) {
                    gsap.set(inners[i], { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 });
                  }
                },
              },
              wordFormedTime,
            );

            // Phase C: Float to top of footer -> bounce away -> immerse back into keyboard
            letters.forEach((ch, i) => {
              const keyId = charToKeyId(ch);
              const origin = origins[i];
              const targetX = startWordX + i * spacing;
              const topX = targetX + (i - (count - 1) / 2) * 14;
              const t0 = riseOutStart + i * 0.11;

              tl.to(
                outers[i],
                {
                  x: topX,
                  y: ceilingY,
                  scale: 1.04,
                  duration: 0.78,
                  ease: "power2.in",
                },
                t0,
              );

              tl.to(
                inners[i],
                {
                  keyframes: [
                    { scaleX: 1.22, scaleY: 0.76, duration: 0.11, ease: "power2.out" },
                    { scaleX: 0.94, scaleY: 1.08, duration: 0.15, ease: "power2.out" },
                    { scaleX: 1, scaleY: 1, duration: 0.2, ease: "sine.out" },
                  ],
                },
                t0 + 0.76,
              );

              tl.to(
                outers[i],
                {
                  x: topX + (i % 2 === 0 ? -24 : 24),
                  y: ceilingY + 72,
                  rotation: i % 2 === 0 ? -12 : 12,
                  duration: 0.34,
                  ease: "power2.out",
                },
                t0 + 0.78,
              );

              tl.to(
                outers[i],
                {
                  x: origin.x,
                  y: origin.y,
                  rotation: 0,
                  rotationX: 46,
                  scale: 0.7,
                  opacity: 0,
                  duration: 0.92,
                  ease: "power2.inOut",
                  onComplete: () => bumpAirborneGlow(keyId, -1),
                },
                t0 + 1.12,
              );
            });
          },
        });
      });
    },
    [clearAllGlows, footerRef, setSocketGlow, showPrompt, syncLiveTypingGlow],
  );

  // ScrollTrigger gates prompt, keyboard pop-up, orange wave entrance & velocity curve bend (>= 992px)
  useEffect(() => {
    const root = rootRef.current;
    const footer = footerRef?.current;
    const orangeCurvePath = orangeCurvePathRef.current;
    const keyboardWrap = keyboardWrapRef.current;
    const promptWrap = promptWrapRef.current;
    if (!root || !footer || !promptWrap) return;

    const mm = gsap.matchMedia();

    mm.add("(min-width: 992px)", () => {
      const SLIM_Y = 98.4;
      const curveProxy = { edgeY: SLIM_Y, bellyY: SLIM_Y };
      let stageCurveTl = null;

      const applyCurve = () => {
        if (!orangeCurvePath) return;
        const e = curveProxy.edgeY.toFixed(2);
        const b = curveProxy.bellyY.toFixed(2);
        orangeCurvePath.setAttribute(
          "d",
          `M -1 102 L -1 ${e} C 30 ${b}, 70 ${b}, 101 ${e} L 101 102 Z`,
        );
      };
      applyCurve();

      const settleCurveVel = () => {
        if (!isFooterVisibleRef.current) return;
        gsap.to(curveProxy, {
          edgeY: 38,
          bellyY: -4,
          duration: 0.75,
          ease: "elastic.out(1, 0.48)",
          overwrite: "auto",
          onUpdate: applyCurve,
        });
      };

      const curveSt = ScrollTrigger.create({
        trigger: footer,
        start: "top 24%",
        end: "bottom top",
        onUpdate: (self) => {
          if (!isFooterVisibleRef.current || stageCurveTl?.isActive()) return;
          const vel = self.getVelocity();
          const bend = Math.max(-14, Math.min(16, vel / 75));
          curveProxy.bellyY = -4 - bend;
          applyCurve();
          settleCurveVel();
        },
      });

      const showStage = (immediate = false) => {
        stageCurveTl?.kill();
        if (keyboardWrap) gsap.killTweensOf(keyboardWrap);

        if (immediate) {
          curveProxy.edgeY = 38;
          curveProxy.bellyY = -4;
          applyCurve();
          if (keyboardWrap) {
            gsap.set(keyboardWrap, { yPercent: 0, scale: 1, opacity: 1 });
          }
          return;
        }

        // Synchronized 1.0s spring timeline: slim bottom line jumps up into curved drawer
        // in exact lockstep with the keyboard popping up from the bottom.
        const tl = gsap.timeline();
        stageCurveTl = tl;

        tl.to(
          curveProxy,
          {
            edgeY: 46,
            bellyY: -16,
            duration: 0.24,
            ease: "power2.out",
            onUpdate: applyCurve,
          },
          0,
        ).to(
          curveProxy,
          {
            edgeY: 38,
            bellyY: -4,
            duration: 0.76,
            ease: "elastic.out(1, 0.52)",
            onUpdate: applyCurve,
          },
          0.24,
        );

        if (keyboardWrap) {
          tl.to(
            keyboardWrap,
            {
              yPercent: 0,
              scale: 1,
              opacity: 1,
              duration: 1.0,
              ease: "elastic.out(1, 0.52)",
              overwrite: "auto",
            },
            0,
          );
        }
      };

      const hideStage = () => {
        stageCurveTl?.kill();
        const tl = gsap.timeline();
        stageCurveTl = tl;

        tl.to(
          curveProxy,
          {
            edgeY: SLIM_Y,
            bellyY: SLIM_Y,
            duration: 0.36,
            ease: "power2.in",
            onUpdate: applyCurve,
          },
          0,
        );

        if (keyboardWrap) {
          tl.to(
            keyboardWrap,
            {
              yPercent: 100,
              scale: 0.92,
              opacity: 0,
              duration: 0.36,
              ease: "power2.in",
              overwrite: "auto",
            },
            0,
          );
        }
      };

      gsap.set(promptWrap, { y: 68, scale: 0.9, opacity: 0, pointerEvents: "none" });
      if (keyboardWrap) {
        gsap.set(keyboardWrap, {
          yPercent: 100,
          scale: 0.92,
          opacity: 0,
          transformOrigin: "bottom center",
        });
      }

      const st = ScrollTrigger.create({
        trigger: footer,
        start: "top 24%",
        end: "bottom top",
        onEnter: () => {
          isFooterVisibleRef.current = true;
          showStage(false);
          if (!isPlayingWordRef.current) showPrompt(false);
          else activeTlRef.current?.play();
        },
        onEnterBack: () => {
          isFooterVisibleRef.current = true;
          showStage(false);
          if (!isPlayingWordRef.current) showPrompt(false);
          else activeTlRef.current?.play();
        },
        onLeave: () => {
          isFooterVisibleRef.current = false;
          activeTlRef.current?.pause();
          if (!isPlayingWordRef.current) {
            hidePromptDown();
            hideStage();
          }
        },
        onLeaveBack: () => {
          isFooterVisibleRef.current = false;
          activeTlRef.current?.pause();
          if (!isPlayingWordRef.current) {
            hidePromptDown();
            hideStage();
          }
        },
      });

      if (st.isActive) {
        isFooterVisibleRef.current = true;
        showStage(true);
        showPrompt(true);
      }

      return () => {
        isFooterVisibleRef.current = false;
        stageCurveTl?.kill();
        curveSt.kill();
        st.kill();
        gsap.killTweensOf([curveProxy, keyboardWrap]);
        clearTimeout(prefixTimerRef.current);
        matchDelayRef.current?.kill();
        activeTlRef.current?.kill();
        clearAllGlows();
      };
    });

    return () => mm.revert();
  }, [clearAllGlows, footerRef, hidePromptDown, showPrompt]);

  const handleInputChange = (e) => {
    if (isLocked) return;
    const nextVal = e.target.value;
    setInputValue(nextVal);
    if (matchState === "error") setMatchState("idle");

    clearTimeout(prefixTimerRef.current);
    syncLiveTypingGlow(nextVal);

    const normalized = normalizeStackQuery(nextVal);
    if (!normalized) return;

    if (STACK_DICTIONARY[normalized]) {
      launchWordAnimation(STACK_DICTIONARY[normalized]);
      return;
    }

    if (PREFIX_STACK_DICTIONARY[normalized]) {
      const matched = PREFIX_STACK_DICTIONARY[normalized];
      prefixTimerRef.current = setTimeout(() => {
        launchWordAnimation(matched);
      }, 450);
    }
  };

  const handleKeyDown = (e) => {
    if (isLocked || e.key !== "Enter") return;
    e.preventDefault();
    clearTimeout(prefixTimerRef.current);

    const normalized = normalizeStackQuery(inputValue);
    const matched = STACK_DICTIONARY[normalized] || PREFIX_STACK_DICTIONARY[normalized];
    if (matched) {
      launchWordAnimation(matched);
      return;
    }

    // Playful shake feedback on unrecognized Enter
    setMatchState("error");
    if (inputBoxRef.current) {
      gsap.fromTo(
        inputBoxRef.current,
        { x: -8 },
        {
          x: 0,
          duration: 0.36,
          ease: "elastic.out(1.2, 0.3)",
          clearProps: "x",
        },
      );
    }
  };

  const handleChipClick = (chip) => {
    if (isLocked) return;
    setInputValue(chip.label);
    launchWordAnimation(chip.word);
  };

  return (
    <div ref={rootRef} className="hidden min-[992px]:block pointer-events-none select-none w-full">
      {/* ── Floating Vector Key Bubbles Layer (Z-20 across Footer Airspace) ── */}
      <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden" aria-hidden="true">
        {Array.from({ length: MAX_POOL_KEYS }, (_, i) => (
          <div
            key={i}
            ref={(el) => {
              poolOuterRefs.current[i] = el;
            }}
            className="absolute top-0 left-0 -ml-7 -mt-7 w-14 h-14 will-change-transform opacity-0"
          >
            <div
              ref={(el) => {
                poolInnerRefs.current[i] = el;
              }}
              className="relative w-full h-full flex items-center justify-center will-change-transform"
            >
              <svg
                viewBox="0 0 64 64"
                className="w-full h-full drop-shadow-[0_14px_22px_rgba(0,0,0,0.48)]"
              >
                <defs>
                  <linearGradient id={`${uid}-body-${i}`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#2c2e38" />
                    <stop offset="65%" stopColor="#1b1c23" />
                    <stop offset="100%" stopColor="#0f1014" />
                  </linearGradient>
                  <linearGradient id={`${uid}-top-${i}`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#353844" />
                    <stop offset="100%" stopColor="#21232b" />
                  </linearGradient>
                </defs>
                <rect
                  x="4"
                  y="7"
                  width="56"
                  height="53"
                  rx="11"
                  fill={`url(#${uid}-body-${i})`}
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="1.2"
                />
                <rect
                  x="9"
                  y="9"
                  width="46"
                  height="42"
                  rx="8"
                  fill={`url(#${uid}-top-${i})`}
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="1"
                />
                <path
                  d="M 15 10.5 H 49"
                  stroke="#f0493a"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  opacity="0.7"
                />
              </svg>
              <span
                ref={(el) => {
                  poolCharRefs.current[i] = el;
                }}
                className="absolute inset-0 -translate-y-1 flex items-center justify-center font-main font-bold text-white text-xl tracking-tight"
              />
            </div>
          </div>
        ))}
      </div>

      {/* ── Lower Stage: Full-Width Scroll-Bending Orange Curve + Input + Keyboard ── */}
      <div className="relative z-10 w-full mt-auto pt-24 overflow-hidden pointer-events-none">
        {/* Full-width brand-orange horizontal SVG curve spanning behind both search input and keyboard */}
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="w-full h-full block overflow-visible"
          >
            <path ref={orangeCurvePathRef} fill="#f0493a" />
          </svg>
        </div>

        {/* Interactive Stack Prompt & Assistive Quick Chips */}
        <div className="relative z-30 w-full flex justify-center mb-3 pointer-events-none">
          <div
            ref={promptWrapRef}
            className="flex flex-col items-center gap-3 max-w-[680px] w-full px-4 will-change-transform"
          >
            <div
              ref={inputBoxRef}
              className={`relative w-[min(370px,84vw)] rounded-full border transition-colors duration-200 flex items-center px-5 py-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.35)] ${
                matchState === "matched"
                  ? "bg-emerald-500 border-emerald-200 text-white"
                  : matchState === "error"
                    ? "bg-[#151722] border-white text-white"
                    : "bg-[#151722]/95 border-white/25 focus-within:border-white text-white"
              }`}
            >
              <input
                ref={inputElRef}
                type="text"
                value={inputValue}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                disabled={isLocked}
                spellCheck={false}
                autoComplete="off"
                placeholder="Type a tech stack…"
                aria-label="Type a technology from my stack to animate the keyboard"
                className={`w-full bg-transparent outline-none font-main font-semibold text-sm tracking-wide text-center placeholder:text-white/45 ${
                  matchState === "matched" ? "text-white placeholder:text-white/80" : "text-white"
                }`}
              />
            </div>

            {/* Playful & Clear Assistive Line with Clickable Suggestion Chips */}
            <p className="text-center font-main text-sm sm:text-[15px] font-medium text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.22)] leading-relaxed pointer-events-auto flex flex-wrap items-center justify-center gap-1.5">
              <span>Type any tool from my stack:</span>
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => handleChipClick(chip)}
                  disabled={isLocked}
                  className="inline-block rounded-full bg-[#151722]/90 hover:bg-[#151722] border border-white/25 px-3 py-1 font-mono font-bold text-xs sm:text-[13px] text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  {chip.label}
                </button>
              ))}
              <span>to launch the keys.</span>
            </p>
          </div>
        </div>

        {/* Bottom 3D Horizontal-Perspective Vector Mechanical Keyboard */}
        <div
          ref={keyboardWrapRef}
          className="relative z-10 w-full flex justify-center items-end will-change-transform"
          aria-hidden="true"
        >
          <div
            className="w-[min(880px,80vw)] will-change-transform"
            style={{
              transform: "perspective(860px) rotateX(48deg)",
              transformOrigin: "bottom center",
            }}
          >
            <svg
              viewBox="0 0 1000 325"
              className="w-full h-auto block drop-shadow-[0_-10px_35px_rgba(0,0,0,0.45)]"
            >
            <defs>
              <linearGradient id={`${uid}-kb-chassis`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#262730" />
                <stop offset="100%" stopColor="#0d0e13" />
              </linearGradient>
              <linearGradient id={`${uid}-kb-skirt`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#1b1c22" />
                <stop offset="100%" stopColor="#090a0e" />
              </linearGradient>
              <linearGradient id={`${uid}-kb-topface`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#2e303b" />
                <stop offset="100%" stopColor="#1c1d25" />
              </linearGradient>
              <linearGradient id={`${uid}-kb-glow`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#ff7452" />
                <stop offset="100%" stopColor="#f0493a" />
              </linearGradient>
            </defs>

            <rect
              x="8"
              y="6"
              width="984"
              height="316"
              rx="18"
              fill={`url(#${uid}-kb-chassis)`}
              stroke="rgba(255, 255, 255, 0.14)"
              strokeWidth="1.5"
            />
            <rect
              x="16"
              y="14"
              width="968"
              height="302"
              rx="13"
              fill="#0a0b0f"
              stroke="rgba(255, 255, 255, 0.06)"
              strokeWidth="1"
            />

            {KEYBOARD_ROWS.map((row) =>
              row.keys.map((k) => (
                <g
                  key={k.id}
                  ref={(el) => {
                    keySlotRefs.current[k.id] = el;
                  }}
                >
                  <rect
                    x={k.x}
                    y={row.y}
                    width={k.w}
                    height="64"
                    rx="9"
                    fill={`url(#${uid}-kb-skirt)`}
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="1"
                  />
                  <rect
                    x={k.x + 5}
                    y={row.y + 4}
                    width={k.w - 10}
                    height="48"
                    rx="6"
                    fill={`url(#${uid}-kb-topface)`}
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="0.9"
                  />
                  <g
                    ref={(el) => {
                      keyGlowRefs.current[k.id] = el;
                    }}
                    opacity="0"
                  >
                    <rect
                      x={k.x + 2}
                      y={row.y + 2}
                      width={k.w - 4}
                      height="56"
                      rx="8"
                      fill={`url(#${uid}-kb-glow)`}
                      stroke="#ffbf00"
                      strokeWidth="1.4"
                    />
                  </g>
                  {k.label && (
                    <text
                      x={k.x + k.w / 2}
                      y={row.y + 34}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize={k.util ? "18" : "20"}
                      fontWeight="700"
                      fontFamily="var(--font-satoshi), system-ui, sans-serif"
                      opacity={k.util ? "0.75" : "0.95"}
                    >
                      {k.label}
                    </text>
                  )}
                </g>
              )),
            )}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FooterKeyboard;
