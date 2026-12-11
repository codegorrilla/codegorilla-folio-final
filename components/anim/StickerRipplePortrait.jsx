"use client";
import React, { useId, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { useGSAP } from "@gsap/react";
import ProfilePic from "@/assets/profile-pic.png";

gsap.registerPlugin(ScrollTrigger, MorphSVGPlugin);

const VIEW_W = 400;
const VIEW_H = 440;

// Organic die-cut vinyl sticker contours (matching point structure for MorphSVG)
const STICKER_A =
  "M 200,44 C 266,42 322,64 344,120 C 362,166 360,248 344,308 C 328,368 272,402 200,404 C 128,402 72,368 56,308 C 40,248 38,166 56,120 C 78,64 134,42 200,44 Z";
const STICKER_B =
  "M 200,40 C 272,46 328,58 348,124 C 358,172 364,244 340,312 C 322,366 268,406 200,400 C 132,406 78,366 60,312 C 36,244 42,172 52,124 C 72,58 128,46 200,40 Z";
const STICKER_C =
  "M 200,48 C 262,38 316,68 340,116 C 366,162 356,252 348,304 C 332,372 276,398 200,406 C 124,398 68,372 52,304 C 44,252 34,162 60,116 C 84,68 138,38 200,48 Z";

export const StickerRipplePortrait = ({ className = "", onClick }) => {
  const rawId = useId().replace(/:/g, "");
  const containerRef = useRef(null);
  const stickerStageRef = useRef(null);
  const stickerBodyRef = useRef(null);
  const stickerShapeRef = useRef(null);
  const portraitLayerRef = useRef(null);
  const badgesGroupRef = useRef(null);
  const sheenRef = useRef(null);
  const rippleRingOneRef = useRef(null);
  const rippleRingTwoRef = useRef(null);
  const turbulenceRef = useRef(null);
  const dispMapRef = useRef(null);

  useGSAP(
    () => {
      const container = containerRef.current;
      const stage = stickerStageRef.current;
      const body = stickerBodyRef.current;
      const stickerShape = stickerShapeRef.current;
      const portraitLayer = portraitLayerRef.current;
      const badgesGroup = badgesGroupRef.current;
      const sheen = sheenRef.current;
      const ringOne = rippleRingOneRef.current;
      const ringTwo = rippleRingTwoRef.current;
      const turbulence = turbulenceRef.current;
      const dispMap = dispMapRef.current;

      if (!container || !stage || !body || !stickerShape || !dispMap) return;

      const aboutCard = container.closest(".sticky-card");

      // Proxy object drives SVG feDisplacementMap scale + feTurbulence ripple smoothly
      const rippleProxy = { scale: 0, phase: 0 };
      const applyRipple = () => {
        const s = Math.max(0, rippleProxy.scale);
        dispMap.setAttribute("scale", s.toFixed(2));
        if (turbulence) {
          const bfX = 0.014 + Math.sin(rippleProxy.phase) * 0.004;
          const bfY = 0.024 + Math.cos(rippleProxy.phase * 0.85) * 0.005;
          turbulence.setAttribute("baseFrequency", `${bfX.toFixed(4)} ${bfY.toFixed(4)}`);
        }
      };

      const settleRipple = () => {
        gsap.to(rippleProxy, {
          scale: 0,
          duration: 0.78,
          ease: "elastic.out(1, 0.45)",
          overwrite: "auto",
          onUpdate: applyRipple,
        });
      };

      const triggerLiquidSplash = (peak = 26) => {
        rippleProxy.phase += 1.1;
        rippleProxy.scale = peak;
        applyRipple();
        gsap.fromTo(
          rippleProxy,
          { scale: peak },
          {
            scale: 0,
            duration: 0.9,
            ease: "elastic.out(1, 0.45)",
            overwrite: "auto",
            onUpdate: applyRipple,
          },
        );

        if (ringOne && ringTwo) {
          gsap.fromTo(
            [ringOne, ringTwo],
            { scale: 0.86, opacity: 0.85, svgOrigin: "200 224" },
            {
              scale: 1.24,
              opacity: 0,
              duration: 0.85,
              stagger: 0.14,
              ease: "power2.out",
              overwrite: "auto",
            },
          );
        }
      };

      // Subtle ambient jelly morph on the vinyl sticker silhouette
      const morphTl = gsap.timeline({ repeat: -1 });
      morphTl
        .to(stickerShape, { morphSVG: STICKER_B, duration: 2.2, ease: "sine.inOut" })
        .to(stickerShape, { morphSVG: STICKER_C, duration: 2.2, ease: "sine.inOut" })
        .to(stickerShape, { morphSVG: STICKER_A, duration: 2.2, ease: "sine.inOut" });

      // Gentle ambient float on sticker corner badges
      if (badgesGroup) {
        const badgeNodes = badgesGroup.querySelectorAll("[data-badge]");
        gsap.to(badgeNodes, {
          y: -6,
          rotation: (i) => (i % 2 === 0 ? 4 : -4),
          duration: 1.9,
          stagger: 0.28,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      const mm = gsap.matchMedia();

      // ── Desktop (>= 992px): Gorilla-matched elastic pop-in, 3D cursor tilt & liquid ripple ──
      mm.add("(min-width: 992px)", () => {
        // Scroll-triggered elastic vinyl sticker pop (matches Gorrilla's elastic.out(1, 0.4))
        gsap.set(stage, { scale: 0, rotation: -8, transformOrigin: "center center" });

        if (aboutCard) {
          ScrollTrigger.create({
            trigger: aboutCard,
            start: "top 75%",
            once: true,
            onEnter: () => {
              gsap.to(stage, {
                scale: 1,
                rotation: 0,
                duration: 1.25,
                ease: "elastic.out(1, 0.4)",
                onStart: () => triggerLiquidSplash(28),
              });
            },
          });
        } else {
          gsap.to(stage, {
            scale: 1,
            rotation: 0,
            duration: 1.2,
            ease: "elastic.out(1, 0.4)",
          });
        }

        const stageXTo = gsap.quickTo(stage, "x", { duration: 0.55, ease: "power3.out" });
        const stageYTo = gsap.quickTo(stage, "y", { duration: 0.55, ease: "power3.out" });
        const stageRotXTo = gsap.quickTo(stage, "rotateX", { duration: 0.55, ease: "power3.out" });
        const stageRotYTo = gsap.quickTo(stage, "rotateY", { duration: 0.55, ease: "power3.out" });
        const portraitXTo = portraitLayer
          ? gsap.quickTo(portraitLayer, "x", { duration: 0.5, ease: "power3.out" })
          : null;
        const portraitYTo = portraitLayer
          ? gsap.quickTo(portraitLayer, "y", { duration: 0.5, ease: "power3.out" })
          : null;
        const badgesXTo = badgesGroup
          ? gsap.quickTo(badgesGroup, "x", { duration: 0.45, ease: "power3.out" })
          : null;
        const badgesYTo = badgesGroup
          ? gsap.quickTo(badgesGroup, "y", { duration: 0.45, ease: "power3.out" })
          : null;

        gsap.set(stage, { transformPerspective: 800, transformOrigin: "center center" });

        let prevX = null;
        let prevY = null;
        let wasInside = false;

        const handleMouseMove = (e) => {
          const rect = stage.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;

          // Gorilla-style 3D tilt toward cursor across viewport
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const relX = e.clientX - cx;
          const relY = e.clientY - cy;
          const nx = Math.max(-1.2, Math.min(1.2, relX / (window.innerWidth * 0.45)));
          const ny = Math.max(-1.2, Math.min(1.2, relY / (window.innerHeight * 0.45)));

          stageXTo(nx * 20);
          stageYTo(ny * 18);
          stageRotYTo(nx * 16);
          stageRotXTo(-ny * 14);

          // 2.5D sticker depth: portrait shifts slightly, corner stickers pop further forward
          portraitXTo?.(nx * 5);
          portraitYTo?.(ny * 4);
          badgesXTo?.(nx * 11);
          badgesYTo?.(ny * 9);

          const pad = 18;
          const inBounds =
            e.clientX >= rect.left - pad &&
            e.clientX <= rect.right + pad &&
            e.clientY >= rect.top - pad &&
            e.clientY <= rect.bottom + pad;

          if (inBounds) {
            if (!wasInside) {
              wasInside = true;
              triggerLiquidSplash(24);
              gsap.fromTo(
                body,
                { scaleX: 1.07, scaleY: 0.94, svgOrigin: "200 224" },
                { scaleX: 1, scaleY: 1, duration: 0.7, ease: "elastic.out(1, 0.4)" },
              );
            } else if (prevX !== null && prevY !== null) {
              const speed = Math.hypot(e.clientX - prevX, e.clientY - prevY);
              if (speed > 4) {
                rippleProxy.phase += speed * 0.018;
                const targetScale = Math.min(26, rippleProxy.scale + speed * 0.28);
                rippleProxy.scale = targetScale;
                applyRipple();
                settleRipple();
              }
            }

            if (sheen) {
              gsap.to(sheen, {
                x: nx * 36,
                y: ny * 26,
                opacity: 0.28,
                duration: 0.35,
                ease: "power2.out",
              });
            }
          } else {
            if (wasInside) {
              wasInside = false;
              settleRipple();
              if (sheen) gsap.to(sheen, { opacity: 0, duration: 0.35 });
            }
          }

          prevX = e.clientX;
          prevY = e.clientY;
        };

        const handleMouseLeave = () => {
          wasInside = false;
          prevX = null;
          prevY = null;
          stageXTo(0);
          stageYTo(0);
          stageRotXTo(0);
          stageRotYTo(0);
          portraitXTo?.(0);
          portraitYTo?.(0);
          badgesXTo?.(0);
          badgesYTo?.(0);
          settleRipple();
          if (sheen) gsap.to(sheen, { opacity: 0, duration: 0.35 });
        };

        const handlePointerDown = () => {
          triggerLiquidSplash(30);
          gsap.fromTo(
            body,
            { scaleX: 0.92, scaleY: 1.08, svgOrigin: "200 224" },
            { scaleX: 1, scaleY: 1, duration: 0.85, ease: "elastic.out(1, 0.38)" },
          );
        };

        window.addEventListener("mousemove", handleMouseMove, { passive: true });
        document.addEventListener("mouseleave", handleMouseLeave);
        stage.addEventListener("pointerdown", handlePointerDown);

        return () => {
          window.removeEventListener("mousemove", handleMouseMove);
          document.removeEventListener("mouseleave", handleMouseLeave);
          stage.removeEventListener("pointerdown", handlePointerDown);
          gsap.set(stage, { clearProps: "x,y,rotateX,rotateY,scale,rotation" });
          gsap.set(body, { clearProps: "scaleX,scaleY" });
          if (portraitLayer) gsap.set(portraitLayer, { clearProps: "x,y" });
          if (badgesGroup) gsap.set(badgesGroup, { clearProps: "x,y" });
        };
      });

      // ── Mobile Portrait (< 992px): Instant visible sticker + Gorilla tilt & liquid wobble ──
      mm.add("(max-width: 991px) and (orientation: portrait)", () => {
        gsap.set(stage, { scale: 1, rotation: 0, x: 0, y: 0 });
        let prevGamma = 0;

        const handleOrientation = (e) => {
          if (e.gamma === null || e.gamma === undefined) return;
          const gamma = Math.max(-45, Math.min(45, e.gamma));
          const ratio = gamma / 45;
          const delta = Math.abs(gamma - prevGamma);
          prevGamma = gamma;

          gsap.to(stage, {
            x: ratio * 16,
            rotateZ: ratio * 10,
            rotateY: ratio * 14,
            transformPerspective: 600,
            transformOrigin: "center center",
            duration: 0.35,
            ease: "power2.out",
            overwrite: "auto",
          });

          if (badgesGroup) {
            gsap.to(badgesGroup, {
              x: ratio * 9,
              duration: 0.35,
              ease: "power2.out",
              overwrite: "auto",
            });
          }

          if (delta > 1.2) {
            rippleProxy.phase += delta * 0.08;
            rippleProxy.scale = Math.min(22, delta * 2.2);
            applyRipple();
            settleRipple();
          }
        };

        const handleTap = () => triggerLiquidSplash(26);

        const requestPermissionAndListen = () => {
          if (
            typeof DeviceOrientationEvent !== "undefined" &&
            typeof DeviceOrientationEvent.requestPermission === "function"
          ) {
            DeviceOrientationEvent.requestPermission()
              .then((permissionState) => {
                if (permissionState === "granted") {
                  window.addEventListener("deviceorientation", handleOrientation);
                }
              })
              .catch(() => {});
          }
        };

        window.addEventListener("deviceorientation", handleOrientation);
        window.addEventListener("touchstart", requestPermissionAndListen, { once: true });
        stage.addEventListener("pointerdown", handleTap);

        return () => {
          window.removeEventListener("deviceorientation", handleOrientation);
          window.removeEventListener("touchstart", requestPermissionAndListen);
          stage.removeEventListener("pointerdown", handleTap);
          gsap.set(stage, { clearProps: "x,rotateZ,rotateY" });
          if (badgesGroup) gsap.set(badgesGroup, { clearProps: "x,y" });
        };
      });

      return () => {
        morphTl.kill();
        mm.revert();
      };
    },
    { scope: containerRef },
  );

  const stickerPathId = `${rawId}-sticker-path`;
  const stickerClipId = `${rawId}-sticker-clip`;
  const rippleFilterId = `${rawId}-liquid-ripple`;
  const halftoneId = `${rawId}-halftone`;
  const sunburstGradId = `${rawId}-sunburst`;
  const sheenGradId = `${rawId}-sheen`;

  return (
    <div
      ref={containerRef}
      onClick={onClick}
      className={`relative select-none ${onClick ? "cursor-pointer pointer-events-auto" : "pointer-events-none"} ${className}`}
      title={onClick ? "Click to view My Story" : undefined}
    >
      <div
        ref={stickerStageRef}
        className="relative w-[clamp(225px,58vw,290px)] min-[992px]:w-[clamp(305px,29vw,430px)] aspect-[400/440] will-change-transform"
      >
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="w-full h-full overflow-visible"
          role="img"
          aria-label="Playful vector sticker portrait with liquid SVG ripple effect"
        >
          <defs>
            {/* Master morphing die-cut sticker path reused across shadow, rim & clip */}
            <path id={stickerPathId} ref={stickerShapeRef} d={STICKER_A} />

            <clipPath id={stickerClipId}>
              <use href={`#${stickerPathId}`} />
            </clipPath>

            {/* Liquid SVG displacement ripple filter (idle scale=0 -> crisp photo) */}
            <filter
              id={rippleFilterId}
              x="-15%"
              y="-15%"
              width="130%"
              height="130%"
              colorInterpolationFilters="sRGB"
            >
              <feTurbulence
                ref={turbulenceRef}
                type="fractalNoise"
                baseFrequency="0.014 0.024"
                numOctaves="2"
                seed="7"
                result="noise"
              />
              <feDisplacementMap
                ref={dispMapRef}
                in="SourceGraphic"
                in2="noise"
                scale="0"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>

            {/* Playful pop-art gradient backdrop inside the sticker */}
            <radialGradient id={sunburstGradId} cx="50%" cy="46%" r="60%">
              <stop offset="0%" stopColor="#ffbf00" />
              <stop offset="68%" stopColor="#f0493a" />
              <stop offset="100%" stopColor="#242529" />
            </radialGradient>

            {/* Pop-art halftone dots inside sticker background */}
            <pattern id={halftoneId} width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="7" cy="7" r="2.2" fill="rgba(36, 37, 41, 0.2)" />
            </pattern>

            {/* Vinyl sticker gloss sheen */}
            <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="45%" stopColor="#ffffff" stopOpacity="0.6" />
              <stop offset="65%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Expanding vector ripple rings emitted on hover splash / click */}
          <g fill="none" pointerEvents="none">
            <use
              ref={rippleRingOneRef}
              href={`#${stickerPathId}`}
              stroke="#ffbf00"
              strokeWidth="4"
              opacity="0"
            />
            <use
              ref={rippleRingTwoRef}
              href={`#${stickerPathId}`}
              stroke="#f0493a"
              strokeWidth="3"
              opacity="0"
            />
          </g>

          {/* Main die-cut sticker body */}
          <g ref={stickerBodyRef}>
            {/* Offset comic drop shadow layers */}
            <use
              href={`#${stickerPathId}`}
              transform="translate(12 14)"
              fill="#242529"
              stroke="#242529"
              strokeWidth="22"
              strokeLinejoin="round"
            />
            <use
              href={`#${stickerPathId}`}
              transform="translate(6 7)"
              fill="#f0493a"
              stroke="#f0493a"
              strokeWidth="22"
              strokeLinejoin="round"
            />

            {/* Thick white vinyl die-cut sticker rim */}
            <use
              href={`#${stickerPathId}`}
              fill="#ffffff"
              stroke="#ffffff"
              strokeWidth="22"
              strokeLinejoin="round"
            />

            {/* Liquid-rippled pop-art backdrop + real portrait inside the sticker */}
            <g clipPath={`url(#${stickerClipId})`}>
              <g filter={`url(#${rippleFilterId})`}>
                <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill={`url(#${sunburstGradId})`} />
                <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill={`url(#${halftoneId})`} />

                <g ref={portraitLayerRef}>
                  <image
                    href={ProfilePic.src}
                    x="-6"
                    y="-4"
                    width={VIEW_W + 12}
                    height={VIEW_H + 8}
                    preserveAspectRatio="xMidYMid slice"
                  />
                </g>
              </g>

              {/* Subtle glossy vinyl highlight */}
              <rect
                ref={sheenRef}
                x="-60"
                y="-40"
                width="180"
                height="520"
                transform="rotate(24 200 220)"
                fill={`url(#${sheenGradId})`}
                opacity="0"
                pointerEvents="none"
              />
            </g>

            {/* Crisp comic ink keyline separating photo from white vinyl edge */}
            <use
              href={`#${stickerPathId}`}
              fill="none"
              stroke="#242529"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
          </g>

          {/* Playful floating sticker badges around the perimeter (2.5D depth) */}
          <g ref={badgesGroupRef} pointerEvents="none">
            {/* Top-right starburst </> code sticker */}
            <g data-badge="starburst" transform="translate(332 74)">
              <path
                d="M 0,-34 L 9,-14 L 31,-20 L 20,0 L 34,18 L 12,18 L 6,36 L -8,20 L -29,24 L -19,4 L -34,-12 L -13,-15 Z"
                fill="#ffbf00"
                stroke="#242529"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <text
                x="0"
                y="5"
                textAnchor="middle"
                fill="#242529"
                fontSize="14"
                fontWeight="900"
                fontFamily="monospace"
              >
                {"</>"}
              </text>
            </g>

            {/* Top-left coral lightning/sparkle sticker */}
            <g data-badge="spark" transform="translate(62 88) rotate(-14)">
              <rect
                x="-24"
                y="-17"
                width="48"
                height="34"
                rx="17"
                fill="#f0493a"
                stroke="#ffffff"
                strokeWidth="5"
              />
              <rect
                x="-24"
                y="-17"
                width="48"
                height="34"
                rx="17"
                fill="none"
                stroke="#242529"
                strokeWidth="2.5"
              />
              <text
                x="0"
                y="5"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="13"
                fontWeight="900"
                fontFamily="monospace"
              >
                {"{ }"}
              </text>
            </g>

            {/* Bottom-left comic pop star */}
            <g data-badge="popstar" transform="translate(64 344)">
              <path
                d="M 0,-18 L 5,-5 L 18,0 L 5,5 L 0,18 L -5,5 L -18,0 L -5,-5 Z"
                fill="#ffffff"
                stroke="#242529"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            </g>

            {/* Bottom-right die-cut yellow pill badge */}
            <g data-badge="tag" transform="translate(318 364) rotate(-8)">
              <rect
                x="-44"
                y="-16"
                width="88"
                height="32"
                rx="16"
                fill="#242529"
                transform="translate(4 4)"
              />
              <rect
                x="-44"
                y="-16"
                width="88"
                height="32"
                rx="16"
                fill="#ffbf00"
                stroke="#ffffff"
                strokeWidth="4.5"
              />
              <rect
                x="-44"
                y="-16"
                width="88"
                height="32"
                rx="16"
                fill="none"
                stroke="#242529"
                strokeWidth="2.5"
              />
              <text
                x="0"
                y="5"
                textAnchor="middle"
                fill="#242529"
                fontSize="11"
                fontWeight="900"
                letterSpacing="1.2"
                fontFamily="monospace"
              >
                UI + CODE
              </text>
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
};

export default StickerRipplePortrait;
