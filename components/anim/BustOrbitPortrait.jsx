"use client";
import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import BustImg from "@/assets/bust.png";

gsap.registerPlugin(ScrollTrigger);

// Pure SVG tech icons (no glass background containers, no visible orbital ring)
const ReactIcon = () => (
  <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible" aria-hidden="true">
    <circle cx="24" cy="24" r="4.2" fill="#61DAFB" />
    <g fill="none" stroke="#61DAFB" strokeWidth="2.4">
      <ellipse cx="24" cy="24" rx="19" ry="7.4" />
      <ellipse cx="24" cy="24" rx="19" ry="7.4" transform="rotate(60 24 24)" />
      <ellipse cx="24" cy="24" rx="19" ry="7.4" transform="rotate(120 24 24)" />
    </g>
  </svg>
);

const TypeScriptIcon = () => (
  <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
    <rect x="4" y="4" width="40" height="40" rx="7" fill="#3178C6" />
    <path
      d="M12.5 23.5H24.5V27H20.3V39H16.6V27H12.5V23.5ZM36.7 26.8C35.8 26.2 34.6 25.9 33.4 25.9C31.9 25.9 31.1 26.5 31.1 27.4C31.1 28.4 32 28.9 34 29.7C37 30.9 38.6 32.3 38.6 35C38.6 37.9 36.2 39.6 32.6 39.6C30.4 39.6 28.3 39 26.9 38L28.1 34.8C29.4 35.7 31 36.3 32.6 36.3C34.2 36.3 35 35.7 35 34.8C35 33.8 34.2 33.2 32.2 32.4C29.3 31.3 27.5 29.8 27.5 27.2C27.5 24.4 29.8 22.6 33.3 22.6C35.2 22.6 36.9 23 38.1 23.7L36.7 26.8Z"
      fill="#FFFFFF"
    />
  </svg>
);

const NodeIcon = () => (
  <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
    <path
      d="M24 3.5L41.5 13.6V33.9L24 44L6.5 33.9V13.6L24 3.5Z"
      fill="#5FA04E"
      stroke="#83CD29"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M17.5 30.8V17.2H20.6L27.5 26.2V17.2H30.5V30.8H27.4L20.5 21.8V30.8H17.5Z"
      fill="#FFFFFF"
    />
  </svg>
);

const MongoDbIcon = () => (
  <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
    <path
      d="M24 4C24 4 34.5 14.4 34.5 25.5C34.5 32.8 29.6 38.4 24.8 40.4L24 44.5L23.2 40.4C18.4 38.4 13.5 32.8 13.5 25.5C13.5 14.4 24 4 24 4Z"
      fill="#00ED64"
    />
    <path
      d="M24 4C24 4 34.5 14.4 34.5 25.5C34.5 32.8 29.6 38.4 24.8 40.4L24 44.5V4Z"
      fill="#00C352"
    />
    <path d="M24 14V44" stroke="#083B1F" strokeWidth="1.6" strokeLinecap="round" opacity="0.45" />
  </svg>
);

const PostgresIcon = () => (
  <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
    <path
      d="M16.2 12.2C11.4 12.5 7.5 16.9 7.8 22.8C8.1 28.4 11.4 32.1 15.1 32.1C16.2 32.1 17 31.6 17.5 30.8C18.4 33.8 20.5 35.7 22.6 36.1V40.5C22.6 42.3 24.1 43.6 25.9 43.5C27.5 43.4 28.8 42 28.8 40.3V34.9C30.4 34.1 31.7 32.6 32.5 30.6C33.1 31.5 34 32 35.2 32C38.8 32 41.9 28.2 42.2 22.6C42.5 16.8 38.6 12.4 33.8 12.2C31.7 12.1 29.8 12.9 28.3 14.2C26.9 13.5 25.4 13.2 24 13.2C22.5 13.2 21.1 13.5 19.7 14.2C18.3 12.9 16.8 12.2 16.2 12.2Z"
      fill="#336791"
      stroke="#DCE9F5"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <circle cx="20.2" cy="21.2" r="1.7" fill="#FFFFFF" />
    <circle cx="27.8" cy="21.2" r="1.7" fill="#FFFFFF" />
    <path
      d="M24 23.2C24 27.6 25.1 31.2 25.8 35.2C26.2 37.6 26 40.1 25.8 40.5"
      fill="none"
      stroke="#DCE9F5"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

const ORBIT_ICONS = [
  { id: "react", label: "React", milestoneMatch: 1, Component: ReactIcon },
  { id: "typescript", label: "TypeScript", milestoneMatch: 1, Component: TypeScriptIcon },
  { id: "node", label: "Node.js", milestoneMatch: 2, Component: NodeIcon },
  { id: "postgresql", label: "PostgreSQL", milestoneMatch: 2, Component: PostgresIcon },
  { id: "mongodb", label: "MongoDB", milestoneMatch: 2, Component: MongoDbIcon },
];

const ICON_COUNT = ORBIT_ICONS.length;
const TWO_PI = Math.PI * 2;

export const BustOrbitPortrait = ({
  className = "",
  onClick,
  activeMilestone = null,
  storyCta = null,
}) => {
  const containerRef = useRef(null);
  const stageRef = useRef(null);
  const bustWrapRef = useRef(null);
  const iconRefs = useRef([]);
  const activeMilestoneRef = useRef(activeMilestone);
  const speedTargetRef = useRef(1);
  const [hoveredId, setHoveredId] = useState(null);

  useEffect(() => {
    activeMilestoneRef.current = activeMilestone;
  }, [activeMilestone]);

  useGSAP(
    () => {
      const container = containerRef.current;
      const stage = stageRef.current;
      const bustWrap = bustWrapRef.current;
      const items = iconRefs.current.slice(0, ICON_COUNT);

      if (!container || !stage || !bustWrap || items.some((el) => !el)) return;

      const aboutCard = container.closest(".sticky-card");
      const orbitState = { angle: -Math.PI * 0.15, speedScale: 1 };

      // Position icons purely in stage-% coordinates so orbit & depth scale proportionally on all screens
      const renderOrbit = () => {
        const milestone = activeMilestoneRef.current;

        for (let i = 0; i < ICON_COUNT; i += 1) {
          const el = items[i];
          if (!el) continue;

          const theta = orbitState.angle + (i * TWO_PI) / ICON_COUNT;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta); // -1 = farthest behind bust, +1 = closest in front

          // Tilted 3D elliptical arc centered at collar/upper-chest (50%, 64%)
          const xPct = 50 + cosT * 45;
          const yPct = 64 + sinT * 12.5 - cosT * 4.5;

          const isMatch =
            milestone !== null && ORBIT_ICONS[i].milestoneMatch === milestone;
          const baseScale = 0.72 + (sinT + 1) * 0.22; // 0.72 back -> 1.16 front
          const scale = baseScale * (isMatch ? 1.14 : 1);
          const opacity = 0.56 + (sinT + 1) * 0.22; // 0.56 back -> 1.0 front

          el.style.left = `${xPct.toFixed(2)}%`;
          el.style.top = `${yPct.toFixed(2)}%`;
          el.style.zIndex = sinT >= 0 ? "20" : "4";
          el.style.opacity = opacity.toFixed(3);
          el.style.transform = `translate3d(-50%, -50%, 0) scale(${scale.toFixed(3)})`;
        }
      };

      renderOrbit();

      const tickOrbit = (_time, deltaTime) => {
        const dt = Math.min(0.05, (deltaTime || 16.67) / 1000);
        orbitState.speedScale += (speedTargetRef.current - orbitState.speedScale) * 0.1;
        orbitState.angle = (orbitState.angle + dt * 0.52 * orbitState.speedScale) % TWO_PI;
        renderOrbit();
      };

      gsap.ticker.add(tickOrbit);

      // Spring-in from bottom on entering About; reverse when scrolling back up into top section
      let entranceTrigger = null;
      if (aboutCard) {
        gsap.set(container, {
          yPercent: 105,
          scale: 0.94,
          opacity: 0,
          transformOrigin: "center bottom",
        });

        const springIn = () => {
          gsap.to(container, {
            yPercent: 0,
            scale: 1,
            opacity: 1,
            duration: 1.2,
            ease: "elastic.out(1, 0.58)",
            overwrite: "auto",
          });
        };

        const reverseOut = () => {
          gsap.to(container, {
            yPercent: 105,
            scale: 0.94,
            opacity: 0,
            duration: 0.45,
            ease: "power3.in",
            overwrite: "auto",
          });
        };

        entranceTrigger = ScrollTrigger.create({
          trigger: aboutCard,
          start: "top 80%",
          end: "max",
          onEnter: springIn,
          onLeaveBack: reverseOut,
        });

        if (entranceTrigger.progress > 0) {
          gsap.set(container, { yPercent: 0, scale: 1, opacity: 1 });
        }
      }

      const mm = gsap.matchMedia();

      // ── Desktop (>= 992px): Subtle cursor 3D parallax on bust & stage ──
      mm.add("(min-width: 992px)", () => {

        const stageRotXTo = gsap.quickTo(stage, "rotationX", { duration: 0.65, ease: "power3.out" });
        const stageRotYTo = gsap.quickTo(stage, "rotationY", { duration: 0.65, ease: "power3.out" });
        const bustXTo = gsap.quickTo(bustWrap, "x", { duration: 0.65, ease: "power3.out" });
        gsap.set(stage, { transformPerspective: 900, transformOrigin: "center bottom" });

        const handleMouseMove = (e) => {
          const globalNx = (e.clientX / window.innerWidth - 0.5) * 2;
          const globalNy = (e.clientY / window.innerHeight - 0.5) * 2;
          stageRotYTo(globalNx * 7);
          stageRotXTo(-globalNy * 4);
          bustXTo(globalNx * 6);
        };

        const handleMouseLeave = () => {
          stageRotXTo(0);
          stageRotYTo(0);
          bustXTo(0);
        };

        window.addEventListener("mousemove", handleMouseMove, { passive: true });
        document.addEventListener("mouseleave", handleMouseLeave);

        return () => {
          window.removeEventListener("mousemove", handleMouseMove);
          document.removeEventListener("mouseleave", handleMouseLeave);
          gsap.set(stage, { clearProps: "transform" });
          gsap.set(bustWrap, { clearProps: "transform" });
        };
      });

      // ── Mobile (< 992px): Responsive subtle device-tilt parallax ──────────────
      mm.add("(max-width: 991px)", () => {
        const handleOrientation = (e) => {
          if (e.gamma === null || e.gamma === undefined) return;
          const gamma = Math.max(-45, Math.min(45, e.gamma));
          const ratio = gamma / 45;

          gsap.to(stage, {
            x: ratio * 10,
            rotationZ: ratio * 4,
            rotationY: ratio * 8,
            transformPerspective: 650,
            transformOrigin: "center bottom",
            duration: 0.35,
            ease: "power2.out",
            overwrite: "auto",
          });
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
          gsap.set(stage, { clearProps: "transform" });
        };
      });

      return () => {
        entranceTrigger?.kill();
        gsap.ticker.remove(tickOrbit);
        mm.revert();
      };
    },
    { scope: containerRef },
  );

  const handleIconEnter = (id) => {
    setHoveredId(id);
    speedTargetRef.current = 0;
  };

  const handleIconLeave = () => {
    setHoveredId(null);
    speedTargetRef.current = 1;
  };

  return (
    <div
      ref={containerRef}
      className={`relative select-none pointer-events-none will-change-transform ${className}`}
    >
      <div
        ref={stageRef}
        className="relative w-[min(730px,44vh,70vw)] min-[992px]:w-[min(730px,68vh,52vw)] aspect-square will-change-transform"
      >
        {/* Central Transparent Bust Portrait anchored flush to section bottom */}
        <div
          ref={bustWrapRef}
          className="relative z-[10] w-full h-full pointer-events-none will-change-transform"
        >
          <Image
            src={BustImg}
            alt="Illustrated developer bust portrait"
            fill
            sizes="(max-width: 991px) 70vw, 730px"
            className="object-contain object-bottom drop-shadow-[0_14px_26px_rgba(0,0,0,0.32)]"
            priority
          />
          {onClick && (
            <button
              type="button"
              onClick={onClick}
              aria-label="Open My Story"
              title="Click to view My Story"
              className="absolute left-1/2 top-[54%] -translate-x-1/2 -translate-y-1/2 w-[58%] h-[82%] bg-transparent cursor-pointer pointer-events-auto"
            />
          )}
        </div>

        {/* My Story CTA anchored & slanted along the bust's right shoulder */}
        {storyCta && (
          <div className="absolute left-[78%] top-[77%] -translate-x-1/2 -translate-y-1/2 rotate-[17deg] z-[25] pointer-events-none">
            {storyCta}
          </div>
        )}

        {/* 5 Crisp Orbiting SVG Tech Icons (No glass cards, no orbital track, no tooltips) */}
        {ORBIT_ICONS.map(({ id, label, Component }, idx) => {
          const isHovered = hoveredId === id;
          return (
            <div
              key={id}
              ref={(el) => {
                iconRefs.current[idx] = el;
              }}
              onMouseEnter={() => handleIconEnter(id)}
              onMouseLeave={handleIconLeave}
              aria-label={label}
              className="absolute w-[6.5%] min-w-[28px] max-w-[60px] aspect-square pointer-events-auto will-change-transform"
              style={{
                filter: "drop-shadow(0 6px 14px rgba(0, 0, 0, 0.48))",
              }}
            >
              <div
                className={`relative w-full h-full transition-transform duration-200 ${
                  isHovered ? "scale-125" : "scale-100"
                }`}
              >
                <Component />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BustOrbitPortrait;
