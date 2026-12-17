"use client";
import React, { useEffect, useId, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import ProfilePic from "@/assets/profile-pic.png";

gsap.registerPlugin(ScrollTrigger);

const SLICE_COUNT = 5;
const SLICE_W = 70;
const FACE_W = SLICE_COUNT * SLICE_W; // 350px unified face width
const FACE_H = 360;
const VIEW_W = 540;
const VIEW_H = 490;
const ASSEMBLED_BASE_X = (VIEW_W - FACE_W) / 2; // 95px dead-center X
const ASSEMBLED_BASE_Y = (VIEW_H - FACE_H) / 2; // 65px dead-center Y
const SNAP_RADIUS = 62; // Distance within which slices snap 100% into aligned face
const MAGNET_RADIUS = 115; // Outer distance where subtle gravitational pull starts

// Balanced scattered fragments centered around (VIEW_W / 2, VIEW_H / 2).
// Every slice renders strip [i*SLICE_W .. (i+1)*SLICE_W] in local portrait coordinates,
// so when all converge to identical (targetX, targetY) with rot=0 and scale=1, they align seamlessly.
const FRAGMENTS = [
  { x: 18, y: 28, rot: -11, scale: 0.94 },
  { x: 58, y: 112, rot: 8, scale: 0.97 },
  { x: 95, y: 44, rot: -4, scale: 1.0 },
  { x: 132, y: 16, rot: 10, scale: 0.95 },
  { x: 172, y: 104, rot: -9, scale: 0.93 },
];

// Milestone node hover strength mapping: 01 UI Design -> partial, 02 React -> closer, 03 Node.js -> full
const MILESTONE_STRENGTH = [0.38, 0.72, 1.0];

// Shortest distance from point (px, py) to axis-aligned rect [rx0..rx1, ry0..ry1]
const distToRect = (px, py, rx0, ry0, rx1, ry1) => {
  const cx = Math.max(rx0, Math.min(rx1, px));
  const cy = Math.max(ry0, Math.min(ry1, py));
  return Math.hypot(px - cx, py - cy);
};

export const LenticularPortrait = ({ className = "", onClick, activeMilestone = null }) => {
  const rawId = useId().replace(/:/g, "");
  const containerRef = useRef(null);
  const stageRef = useRef(null);
  const slantPlaneRef = useRef(null);
  const svgRef = useRef(null);
  const entranceGroupRefs = useRef([]);
  const sliceGroupRefs = useRef([]);
  const sliceSpinRefs = useRef([]);
  const clipRectRefs = useRef([]);
  const borderRectRefs = useRef([]);
  const setMilestoneTargetRef = useRef(null);

  useGSAP(
    () => {
      const container = containerRef.current;
      const stage = stageRef.current;
      const slantPlane = slantPlaneRef.current;
      const svg = svgRef.current;
      const entrances = entranceGroupRefs.current.slice(0, SLICE_COUNT);
      const slices = sliceGroupRefs.current.slice(0, SLICE_COUNT);
      const spins = sliceSpinRefs.current.slice(0, SLICE_COUNT);
      const clipRects = clipRectRefs.current.slice(0, SLICE_COUNT);
      const borders = borderRectRefs.current.slice(0, SLICE_COUNT);

      if (
        !container ||
        !stage ||
        !svg ||
        slices.some((el) => !el) ||
        spins.some((el) => !el) ||
        entrances.some((el) => !el)
      ) {
        return;
      }

      const aboutCard = container.closest(".sticky-card");

      // Subtle lean toward hovered fragment while keeping the assembled portrait centered
      const getAssembledOrigin = (anchor) => {
        const leanX = (anchor - 2) * 8;
        return {
          x: ASSEMBLED_BASE_X + leanX,
          y: ASSEMBLED_BASE_Y,
        };
      };

      const magnetProxy = {
        scrollStrength: 0,
        hoverStrength: 0,
        milestoneStrength: 0,
        anchor: 2,
      };

      const getEffectiveStrength = () =>
        Math.max(
          0,
          Math.min(
            1,
            Math.max(
              magnetProxy.scrollStrength,
              magnetProxy.hoverStrength,
              magnetProxy.milestoneStrength,
            ),
          ),
        );

      let isAssembled = false;

      if (slantPlane) {
        gsap.set(slantPlane, {
          transformPerspective: 850,
          transformOrigin: "center center",
          rotationX: 0,
          rotationY: 0,
          rotationZ: 0,
        });
      }

      const applySliceLayout = () => {
        const s = getEffectiveStrength();
        const anchor = Math.max(0, Math.min(SLICE_COUNT - 1, magnetProxy.anchor));
        const target = getAssembledOrigin(anchor);

        // Apply subtle 3D plane slant only while portrait is completely assembled
        if (slantPlane) {
          if (!isAssembled && s >= 0.95) {
            isAssembled = true;
            gsap.to(slantPlane, {
              rotationX: 8,
              rotationY: -16,
              rotationZ: -3,
              duration: 0.65,
              ease: "power3.out",
              overwrite: "auto",
            });
          } else if (isAssembled && s < 0.9) {
            isAssembled = false;
            gsap.to(slantPlane, {
              rotationX: 0,
              rotationY: 0,
              rotationZ: 0,
              duration: 0.5,
              ease: "power2.out",
              overwrite: "auto",
            });
          }
        }

        // Soften corner radii and strip borders cleanly down to 0 when aligned
        const rx = (1 - s) * 11;
        const borderOpacity = Math.max(0, 0.85 * (1 - s * 1.15));
        const seamOverlap = s > 0.88 ? ((s - 0.88) / 0.12) * 0.9 : 0;

        for (let i = 0; i < SLICE_COUNT; i += 1) {
          const frag = FRAGMENTS[i];
          const xPos = frag.x + (target.x - frag.x) * s;
          const yPos = frag.y + (target.y - frag.y) * s;
          const rot = frag.rot * (1 - s);
          const sc = frag.scale + (1 - frag.scale) * s;

          // Pure XY translation on outer <g>, pure pivot spin/scale around (0,0) on inner <g>
          gsap.set(slices[i], { x: xPos, y: yPos });
          gsap.set(spins[i], { rotation: rot, scale: sc });

          if (clipRects[i]) {
            clipRects[i].setAttribute("rx", rx.toFixed(2));
            if (i < SLICE_COUNT - 1) {
              clipRects[i].setAttribute("width", (SLICE_W + seamOverlap).toFixed(2));
            }
          }

          if (borders[i]) {
            borders[i].setAttribute("rx", rx.toFixed(2));
            borders[i].setAttribute("stroke-opacity", borderOpacity.toFixed(3));
          }
        }
      };

      applySliceLayout();

      const hoverStrengthTo = gsap.quickTo(magnetProxy, "hoverStrength", {
        duration: 0.56,
        ease: "power3.out",
        onUpdate: applySliceLayout,
      });
      const milestoneStrengthTo = gsap.quickTo(magnetProxy, "milestoneStrength", {
        duration: 0.65,
        ease: "power3.out",
        onUpdate: applySliceLayout,
      });
      const anchorTo = gsap.quickTo(magnetProxy, "anchor", {
        duration: 0.42,
        ease: "power3.out",
        onUpdate: applySliceLayout,
      });

      setMilestoneTargetRef.current = (idx) => {
        if (idx === null || idx === undefined) {
          milestoneStrengthTo(0);
          return;
        }
        anchorTo(2);
        milestoneStrengthTo(MILESTONE_STRENGTH[idx] ?? 0);
      };

      const mm = gsap.matchMedia();

      // ── Desktop (>= 992px): Progressive scroll assembly along curve + hover magnet override ──
      mm.add("(min-width: 992px)", () => {
        if (aboutCard) {
          gsap.from(entrances, {
            y: (i) => (i % 2 === 0 ? -48 : 48),
            opacity: 0,
            duration: 0.9,
            stagger: 0.08,
            ease: "elastic.out(1, 0.55)",
            clearProps: "y,opacity",
            scrollTrigger: {
              trigger: aboutCard,
              start: "top 78%",
              once: true,
            },
          });

          // Sync progressive slice convergence directly with the background journey curve scroll
          ScrollTrigger.create({
            trigger: aboutCard,
            start: "top 65%",
            end: "+=2350",
            scrub: 0.45,
            onUpdate: (self) => {
              magnetProxy.scrollStrength = Math.pow(self.progress, 0.9);
              applySliceLayout();
            },
          });
        }

        const stageRotXTo = gsap.quickTo(stage, "rotationX", { duration: 0.6, ease: "power3.out" });
        const stageRotYTo = gsap.quickTo(stage, "rotationY", { duration: 0.6, ease: "power3.out" });
        gsap.set(stage, { transformPerspective: 900, transformOrigin: "center center" });

        const handleMouseMove = (e) => {
          const rect = svg.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;

          const svgX = ((e.clientX - rect.left) / rect.width) * VIEW_W;
          const svgY = ((e.clientY - rect.top) / rect.height) * VIEW_H;

          // Subtle 3D tilt across viewport
          const globalNx = (e.clientX / window.innerWidth - 0.5) * 2;
          const globalNy = (e.clientY / window.innerHeight - 0.5) * 2;
          stageRotYTo(globalNx * 8);
          stageRotXTo(-globalNy * 5);

          let nearestDist = Infinity;
          let nearestIdx = 2;

          for (let i = 0; i < SLICE_COUNT; i += 1) {
            const frag = FRAGMENTS[i];
            const rx0 = frag.x + i * SLICE_W - 10;
            const ry0 = frag.y - 12;
            const d = distToRect(svgX, svgY, rx0, ry0, rx0 + SLICE_W + 20, ry0 + FACE_H + 24);
            if (d < nearestDist) {
              nearestDist = d;
              nearestIdx = i;
            }
          }

          let effectiveDist = nearestDist;
          if (getEffectiveStrength() > 0.12) {
            const target = getAssembledOrigin(magnetProxy.anchor);
            const joinedDist = distToRect(
              svgX,
              svgY,
              target.x,
              target.y,
              target.x + FACE_W,
              target.y + FACE_H,
            );
            if (joinedDist < effectiveDist) {
              effectiveDist = joinedDist;
            }
          }

          if (effectiveDist <= SNAP_RADIUS) {
            anchorTo(nearestIdx);
            hoverStrengthTo(1);
          } else if (effectiveDist < MAGNET_RADIUS) {
            const pull = 1 - (effectiveDist - SNAP_RADIUS) / (MAGNET_RADIUS - SNAP_RADIUS);
            anchorTo(nearestIdx);
            hoverStrengthTo(pull * 0.28);
          } else {
            hoverStrengthTo(0);
          }
        };

        const handleMouseLeave = () => {
          hoverStrengthTo(0);
          stageRotXTo(0);
          stageRotYTo(0);
        };

        window.addEventListener("mousemove", handleMouseMove, { passive: true });
        document.addEventListener("mouseleave", handleMouseLeave);

        return () => {
          window.removeEventListener("mousemove", handleMouseMove);
          document.removeEventListener("mouseleave", handleMouseLeave);
          gsap.set(stage, { clearProps: "transform" });
          isAssembled = false;
          if (slantPlane) gsap.set(slantPlane, { clearProps: "transform" });
          magnetProxy.scrollStrength = 0;
          magnetProxy.hoverStrength = 0;
          magnetProxy.anchor = 2;
          applySliceLayout();
        };
      });

      return () => {
        setMilestoneTargetRef.current = null;
        mm.revert();
      };
    },
    { scope: containerRef },
  );

  // Sync milestone hover without tearing down GSAP context
  useEffect(() => {
    setMilestoneTargetRef.current?.(activeMilestone);
  }, [activeMilestone]);

  return (
    <div
      ref={containerRef}
      onClick={onClick}
      className={`hidden min-[992px]:block relative select-none ${onClick ? "cursor-pointer pointer-events-auto" : "pointer-events-none"} ${className}`}
      title={onClick ? "Hover near any slice to assemble • Click to view My Story" : undefined}
    >
      <div
        ref={stageRef}
        className="relative w-[clamp(245px,70vw,330px)] min-[992px]:w-[clamp(290px,27vw,410px)] aspect-[540/490] will-change-transform"
      >
        <div ref={slantPlaneRef} className="w-full h-full will-change-transform">
          <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="w-full h-full overflow-visible"
          role="img"
          aria-label="Scattered magnetic portrait divided into 5 aligning SVG slices"
        >
          <defs>
            {Array.from({ length: SLICE_COUNT }, (_, i) => (
              <clipPath key={i} id={`${rawId}-slice-clip-${i}`}>
                <rect
                  ref={(el) => {
                    clipRectRefs.current[i] = el;
                  }}
                  x={i * SLICE_W}
                  y="0"
                  width={SLICE_W}
                  height={FACE_H}
                  rx="11"
                />
              </clipPath>
            ))}
          </defs>

          {FRAGMENTS.map((_, i) => {
            const sliceX = i * SLICE_W;
            const centerX = sliceX + SLICE_W / 2;
            const centerY = FACE_H / 2;

            return (
              <g
                key={i}
                ref={(el) => {
                  entranceGroupRefs.current[i] = el;
                }}
              >
                <g
                  ref={(el) => {
                    sliceGroupRefs.current[i] = el;
                  }}
                >
                  <g transform={`translate(${centerX}, ${centerY})`}>
                    <g
                      ref={(el) => {
                        sliceSpinRefs.current[i] = el;
                      }}
                    >
                      <g transform={`translate(${-centerX}, ${-centerY})`}>
                        {/* Sliced strip of unified portrait (zero drop-shadow, zero bottom underline) */}
                        <g clipPath={`url(#${rawId}-slice-clip-${i})`}>
                          <image
                            href={ProfilePic.src}
                            x="0"
                            y="0"
                            width={FACE_W}
                            height={FACE_H}
                            preserveAspectRatio="xMidYMid slice"
                          />
                        </g>

                        {/* Subtle perimeter hairline while scattered; fades cleanly to 0 when aligned */}
                        <rect
                          ref={(el) => {
                            borderRectRefs.current[i] = el;
                          }}
                          x={sliceX + 0.75}
                          y="0.75"
                          width={SLICE_W - 1.5}
                          height={FACE_H - 1.5}
                          rx="11"
                          fill="none"
                          stroke="rgba(255, 255, 255, 0.28)"
                          strokeWidth="1.5"
                        />
                      </g>
                    </g>
                  </g>
                </g>
              </g>
            );
          })}
        </svg>
        </div>
      </div>
    </div>
  );
};

export default LenticularPortrait;
