"use client";
import React, { useId, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import ProfilePic from "@/assets/profile-pic.png";

gsap.registerPlugin(ScrollTrigger);

const SLICE_COUNT = 9;
const VIEW_W = 400;
const VIEW_H = 440;
const SLICE_W = VIEW_W / SLICE_COUNT;
const TINT_ORDER = ["yellow", "orange", "mono"];

/**
 * Computes a 4x5 feColorMatrix mapping source luminance from dark slate (#17181c)
 * to a target brand accent RGB color (0..1 range).
 */
function buildDuotoneMatrix(tr, tg, tb) {
  const dr = 0.09;
  const dg = 0.095;
  const db = 0.11;
  const rr = tr - dr;
  const rg = tg - dg;
  const rb = tb - db;
  return [
    `${(0.299 * rr).toFixed(4)} ${(0.587 * rr).toFixed(4)} ${(0.114 * rr).toFixed(4)} 0 ${dr}`,
    `${(0.299 * rg).toFixed(4)} ${(0.587 * rg).toFixed(4)} ${(0.114 * rg).toFixed(4)} 0 ${dg}`,
    `${(0.299 * rb).toFixed(4)} ${(0.587 * rb).toFixed(4)} ${(0.114 * rb).toFixed(4)} 0 ${db}`,
    "0 0 0 1 0",
  ].join(" ");
}

const MATRIX_YELLOW = buildDuotoneMatrix(1.0, 0.75, 0.02); // #ffbf00
const MATRIX_ORANGE = buildDuotoneMatrix(0.941, 0.286, 0.227); // #f0493a
const MATRIX_MONO = buildDuotoneMatrix(0.88, 0.9, 0.94); // crisp silver-slate

export const LenticularPortrait = ({ className = "", onClick }) => {
  const rawId = useId().replace(/:/g, "");
  const containerRef = useRef(null);
  const frameRef = useRef(null);
  const svgRef = useRef(null);
  const entranceRefs = useRef([]);
  const sliceRefs = useRef([]);
  const tintRefs = useRef([]);

  useGSAP(
    () => {
      const container = containerRef.current;
      const frame = frameRef.current;
      const svg = svgRef.current;
      const entrances = entranceRefs.current.filter(Boolean);
      const slices = sliceRefs.current.filter(Boolean);
      const tints = tintRefs.current.filter(Boolean);
      if (!container || !frame || !svg || slices.length === 0) return;

      const aboutCard = container.closest(".sticky-card");

      // Set exact SVG origin for each slice so scaling/stretching stays centered on its strip
      slices.forEach((slice, idx) => {
        const cx = idx * SLICE_W + SLICE_W / 2;
        const cy = VIEW_H / 2;
        gsap.set(slice, { svgOrigin: `${cx} ${cy}` });
      });

      // Reusable quickTo setters for smooth 60-120fps lenticular wave without tween churn
      const sliceControllers = slices.map((slice, idx) => ({
        xTo: gsap.quickTo(slice, "x", { duration: 0.45, ease: "power3.out" }),
        yTo: gsap.quickTo(slice, "y", { duration: 0.45, ease: "power3.out" }),
        sxTo: gsap.quickTo(slice, "scaleX", { duration: 0.45, ease: "power3.out" }),
        syTo: gsap.quickTo(slice, "scaleY", { duration: 0.45, ease: "power3.out" }),
        tintTo: tints[idx]
          ? gsap.quickTo(tints[idx], "opacity", { duration: 0.35, ease: "power2.out" })
          : null,
      }));

      const resetSlices = () => {
        sliceControllers.forEach((ctrl) => {
          ctrl.xTo(0);
          ctrl.yTo(0);
          ctrl.sxTo(1);
          ctrl.syTo(1);
          ctrl.tintTo?.(0);
        });
      };

      const applyLenticularWave = (cursorSlice, verticalOffset = 0, intensity = 1) => {
        sliceControllers.forEach((ctrl, idx) => {
          const dist = Math.abs(idx - cursorSlice);
          const influence = Math.max(0, 1 - dist / 2.7) * intensity;
          const pushDir = dist < 0.15 ? 0 : Math.sign(idx - cursorSlice);
          const altDir = idx % 2 === 0 ? -1 : 1;

          ctrl.xTo(pushDir * influence * 10);
          ctrl.yTo((altDir * 18 + verticalOffset * 14) * influence);
          ctrl.sxTo(1 + influence * 0.055);
          ctrl.syTo(1 + influence * 0.075);
          ctrl.tintTo?.(Math.min(0.92, influence * 1.15));
        });
      };

      const mm = gsap.matchMedia();

      // ── Desktop (>= 992px): Scroll interlock entrance + cursor lenticular wave ──
      mm.add("(min-width: 992px)", () => {
        if (aboutCard && entrances.length === SLICE_COUNT) {
          gsap.fromTo(
            entrances,
            {
              y: (idx) => (idx % 2 === 0 ? -80 : 80),
              opacity: 0,
            },
            {
              y: 0,
              opacity: 1,
              stagger: { each: 0.04, from: "center" },
              ease: "power2.out",
              scrollTrigger: {
                trigger: aboutCard,
                start: "top 85%",
                end: "top 8%",
                scrub: 1,
              },
            },
          );
        }

        const frameXTo = gsap.quickTo(frame, "x", { duration: 0.7, ease: "power3.out" });
        const frameRotYTo = gsap.quickTo(frame, "rotationY", {
          duration: 0.7,
          ease: "power3.out",
        });
        gsap.set(frame, { transformPerspective: 900 });

        const handleMouseMove = (e) => {
          const rect = svg.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;

          // Subtle global parallax on the framed portrait
          const globalNx = (e.clientX / window.innerWidth - 0.5) * 2;
          frameXTo(globalNx * 16);
          frameRotYTo(globalNx * 8);

          const pad = 60;
          const inBounds =
            e.clientX >= rect.left - pad &&
            e.clientX <= rect.right + pad &&
            e.clientY >= rect.top - pad &&
            e.clientY <= rect.bottom + pad;

          if (inBounds) {
            const cx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            const cy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
            const cursorSlice = cx * (SLICE_COUNT - 1);
            applyLenticularWave(cursorSlice, cy, 1);
          } else {
            resetSlices();
          }
        };

        const handleMouseLeave = () => {
          frameXTo(0);
          frameRotYTo(0);
          resetSlices();
        };

        window.addEventListener("mousemove", handleMouseMove, { passive: true });
        document.addEventListener("mouseleave", handleMouseLeave);

        return () => {
          window.removeEventListener("mousemove", handleMouseMove);
          document.removeEventListener("mouseleave", handleMouseLeave);
          resetSlices();
        };
      });

      // ── Mobile Portrait (< 992px): DeviceOrientation tilt + lenticular color shift ──
      mm.add("(max-width: 991px) and (orientation: portrait)", () => {
        const handleOrientation = (e) => {
          if (e.gamma === null || e.gamma === undefined) return;
          const gamma = Math.max(-45, Math.min(45, e.gamma));
          const ratio = gamma / 45;

          gsap.to(frame, {
            x: ratio * 16,
            rotateZ: ratio * 10,
            rotateY: ratio * 14,
            transformPerspective: 600,
            transformOrigin: "center center",
            duration: 0.35,
            ease: "power2.out",
            overwrite: "auto",
          });

          const tiltAmount = Math.min(1, Math.abs(ratio) * 1.15);
          if (tiltAmount > 0.06) {
            const cursorSlice = (ratio * 0.5 + 0.5) * (SLICE_COUNT - 1);
            applyLenticularWave(cursorSlice, 0, tiltAmount * 0.85);
          } else {
            resetSlices();
          }
        };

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

        return () => {
          window.removeEventListener("deviceorientation", handleOrientation);
          window.removeEventListener("touchstart", requestPermissionAndListen);
          gsap.set(frame, { clearProps: "x,rotateZ,rotateY" });
          resetSlices();
        };
      });

      return () => mm.revert();
    },
    { scope: containerRef },
  );

  return (
    <div
      ref={containerRef}
      onClick={onClick}
      className={`relative select-none ${onClick ? "cursor-pointer pointer-events-auto" : "pointer-events-none"} ${className}`}
      title={onClick ? "Click to view My Story" : undefined}
    >
      <div
        ref={frameRef}
        className="relative w-[clamp(220px,58vw,290px)] min-[992px]:w-[clamp(300px,29vw,430px)] aspect-[400/440] will-change-transform"
      >
        {/* Top Swiss registration header */}
        <div className="flex items-center justify-between font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.24em] text-white/40 mb-2 px-1">
          <span>fig.01 {"//"} portrait</span>
          <span className="text-brand-yellow">09 slices</span>
        </div>

        {/* SVG Lenticular Slices Stage */}
        <svg
          ref={svgRef}
          viewBox="-26 -30 452 500"
          className="w-full h-full overflow-visible block"
          role="img"
          aria-label="Kinetic lenticular portrait of developer"
        >
          <defs>
            {/* Duotone color-matrix filters matching site palette */}
            <filter id={`${rawId}-tint-yellow`} colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values={MATRIX_YELLOW} />
            </filter>
            <filter id={`${rawId}-tint-orange`} colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values={MATRIX_ORANGE} />
            </filter>
            <filter id={`${rawId}-tint-mono`} colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values={MATRIX_MONO} />
            </filter>

            {/* Clip paths for each vertical lenticular slice */}
            {Array.from({ length: SLICE_COUNT }).map((_, idx) => (
              <clipPath key={`clip-${idx}`} id={`${rawId}-slice-${idx}`}>
                <rect
                  x={idx * SLICE_W}
                  y={0}
                  width={SLICE_W + 0.8}
                  height={VIEW_H}
                  rx={2}
                />
              </clipPath>
            ))}
          </defs>

          {/* Subtle Swiss frame registration corner marks */}
          <g stroke="rgba(255, 191, 0, 0.45)" strokeWidth="1.5" fill="none">
            <path d="M -10 8 L -10 -10 L 8 -10" />
            <path d={`M ${VIEW_W + 10} 8 L ${VIEW_W + 10} -10 L ${VIEW_W - 8} -10`} />
            <path d={`M -10 ${VIEW_H - 8} L -10 ${VIEW_H + 10} L 8 ${VIEW_H + 10}`} />
            <path
              d={`M ${VIEW_W + 10} ${VIEW_H - 8} L ${VIEW_W + 10} ${VIEW_H + 10} L ${VIEW_W - 8} ${VIEW_H + 10}`}
            />
          </g>

          {/* 9 Interactive Lenticular Slices */}
          {Array.from({ length: SLICE_COUNT }).map((_, idx) => {
            const tintKey = TINT_ORDER[idx % TINT_ORDER.length];
            const sliceX = idx * SLICE_W;

            return (
              <g
                key={`slice-${idx}`}
                ref={(el) => {
                  entranceRefs.current[idx] = el;
                }}
              >
                <g
                  ref={(el) => {
                    sliceRefs.current[idx] = el;
                  }}
                >
                  <image
                    href={ProfilePic.src}
                    x={0}
                    y={0}
                    width={VIEW_W}
                    height={VIEW_H}
                    preserveAspectRatio="xMidYMid slice"
                    clipPath={`url(#${rawId}-slice-${idx})`}
                  />
                  <image
                    ref={(el) => {
                      tintRefs.current[idx] = el;
                    }}
                    href={ProfilePic.src}
                    x={0}
                    y={0}
                    width={VIEW_W}
                    height={VIEW_H}
                    preserveAspectRatio="xMidYMid slice"
                    clipPath={`url(#${rawId}-slice-${idx})`}
                    filter={`url(#${rawId}-tint-${tintKey})`}
                    opacity={0}
                  />
                  <rect
                    x={sliceX}
                    y={0}
                    width={SLICE_W}
                    height={VIEW_H}
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.1)"
                    strokeWidth="0.9"
                  />
                </g>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export default LenticularPortrait;
