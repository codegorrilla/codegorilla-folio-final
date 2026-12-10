"use client";
import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
import DeveloperBustImg from "@/assets/developer-bust.png";

const SAMPLE_STEP = 2; // 260x245 -> ~130x122 grid (~10k-12k GPU particles)

const VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute float aShade;
  attribute float aShirt;
  attribute float aPhase;

  uniform float uTime;
  uniform float uPointScale;
  uniform vec2 uMouse;
  uniform float uMouseStrength;
  uniform float uRepelRadius;

  varying float vAlpha;
  varying float vShade;
  varying float vShirt;
  varying float vPulse;

  void main() {
    vec3 pos = position;

    // Subtle organic 3D sculptural wave flow
    float wave = sin(uTime * 1.35 + aPhase + pos.y * 2.8) * 0.011;
    pos.z += wave;
    pos.x += cos(uTime * 1.05 + aPhase * 1.3 + pos.y * 2.2) * 0.005;

    // Interactive mouse repel + pulsating droplet ripple
    float pulse = 0.0;
    if (uMouseStrength > 0.001) {
      vec2 diff = pos.xy - uMouse;
      float dist = length(diff);
      if (dist < uRepelRadius) {
        float falloff = 1.0 - (dist / uRepelRadius);
        float force = falloff * falloff * uMouseStrength;
        vec2 dir = dist > 0.0001 ? diff / dist : vec2(0.0, 1.0);

        pos.xy += dir * force * 0.22;
        pos.z += force * 0.24;

        float dropletWave = 0.55 + 0.45 * sin(uTime * 7.5 - dist * 16.0 + aPhase);
        pulse = force * dropletWave;
      }
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float depthScale = 3.2 / max(1.0, -mvPosition.z);
    gl_PointSize = clamp(aSize * uPointScale * (1.0 + pulse * 0.95) * depthScale, 1.2, 18.0);

    vAlpha = clamp(aAlpha + pulse * 0.22, 0.0, 1.0);
    vShade = clamp(aShade + pulse * 0.16, 0.0, 1.0);
    vShirt = aShirt;
    vPulse = pulse;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;
  varying float vShade;
  varying float vShirt;
  varying float vPulse;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    // Soft spherical droplet falloff
    float soft = smoothstep(0.5, 0.12, dist);

    // Lighter grey on face/hair/neck (#b8bcc4 -> #f2f4f7)
    vec3 baseGrey = vec3(0.73, 0.75, 0.78);
    vec3 highGrey = vec3(0.94, 0.95, 0.97);
    vec3 faceColor = mix(baseGrey, highGrey, vShade);

    // Brand yellow (#ffbf00) applied strictly to the shirt
    vec3 shirtShadow = vec3(0.86, 0.63, 0.0);
    vec3 shirtHighlight = vec3(1.0, 0.78, 0.16);
    vec3 shirtColor = mix(shirtShadow, shirtHighlight, vShade);

    vec3 color = mix(faceColor, shirtColor, vShirt);

    gl_FragColor = vec4(color, vAlpha * soft);
  }
`;

export const ParticleBust = ({ className = "" }) => {
  const wrapperRef = useRef(null);
  const canvasHostRef = useRef(null);
  const [viewMode, setViewMode] = useState("hidden");

  // Render on desktop (>= 992px) and mobile portrait (< 992px portrait); hide in mobile landscape
  useEffect(() => {
    const desktopMq = window.matchMedia("(min-width: 992px)");
    const portraitMq = window.matchMedia("(max-width: 991px) and (orientation: portrait)");

    const update = () => {
      if (desktopMq.matches) {
        setViewMode("desktop");
      } else if (portraitMq.matches) {
        setViewMode("mobile-portrait");
      } else {
        setViewMode("hidden");
      }
    };

    const tid = setTimeout(update, 0);
    desktopMq.addEventListener("change", update);
    portraitMq.addEventListener("change", update);
    return () => {
      desktopMq.removeEventListener("change", update);
      portraitMq.removeEventListener("change", update);
      clearTimeout(tid);
    };
  }, []);

  useEffect(() => {
    if (viewMode === "hidden") return;

    const isDesktop = viewMode === "desktop";
    const sampleStep = isDesktop ? SAMPLE_STEP : 3;
    const mobilePointMultiplier = isDesktop ? 1 : 1.3;

    const wrapper = wrapperRef.current;
    const host = canvasHostRef.current;
    if (!wrapper || !host) return;

    let isDisposed = false;
    let isInView = true;
    let rafId = null;
    let geometry = null;
    let material = null;
    let points = null;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
    camera.position.set(0, 0.02, 3.6);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.pointerEvents = "none";
    host.appendChild(renderer.domElement);

    const bustGroup = new THREE.Group();
    scene.add(bustGroup);

    // State driven by GSAP for smooth direction-aware motion
    const motion = {
      rotY: 0,
      rotX: 0,
      mouseStrength: 0,
      mouseX: 0,
      mouseY: 0,
    };

    const xTo = gsap.quickTo(wrapper, "x", { duration: 0.8, ease: "power3.out" });
    const rotYTo = gsap.quickTo(motion, "rotY", { duration: 0.75, ease: "power3.out" });
    const rotXTo = gsap.quickTo(motion, "rotX", { duration: 0.75, ease: "power3.out" });
    const strengthTo = gsap.quickTo(motion, "mouseStrength", {
      duration: 0.35,
      ease: "power2.out",
    });
    const mouseXTo = gsap.quickTo(motion, "mouseX", { duration: 0.16, ease: "power2.out" });
    const mouseYTo = gsap.quickTo(motion, "mouseY", { duration: 0.16, ease: "power2.out" });

    const resizeRenderer = () => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
      if (material) {
        material.uniforms.uPointScale.value = Math.min(3.1, Math.max(1.6, (rect.height / 440) * 2.15 * dpr));
      }
    };

    const buildParticlesFromBust = (img) => {
      if (isDisposed) return;

      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      const offscreen = document.createElement("canvas");
      offscreen.width = w;
      offscreen.height = h;
      const octx = offscreen.getContext("2d", { willReadFrequently: true });
      if (!octx) return;

      octx.drawImage(img, 0, 0, w, h);
      const data = octx.getImageData(0, 0, w, h).data;

      const positions = [];
      const sizes = [];
      const alphas = [];
      const shades = [];
      const shirts = [];
      const phases = [];

      const aspect = w / h;
      const worldHeight = 1.74;
      const worldWidth = worldHeight * aspect;

      for (let y = 0; y < h; y += sampleStep) {
        const ny = y / (h - 1);
        for (let x = 0; x < w; x += sampleStep) {
          const idx = (y * w + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const a = data[idx + 3] / 255;

          if (a < 0.06) continue;

          const nx = x / (w - 1);
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

          // Keep dark hair/pupils subtler & sparser so lighter-grey dots carve natural shadows
          // without losing silhouette edges
          const isBorder =
            x < sampleStep * 2 ||
            x > w - sampleStep * 2 ||
            y < sampleStep * 2;
          const keepThreshold = lum < 0.18 ? 0.42 : 1.0;
          const hash = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
          if (!isBorder && hash > keepThreshold) continue;

          // Center-aligned 3D coordinates
          const px = (nx - 0.5) * worldWidth;
          const py = (0.5 - ny) * worldHeight;

          // Anatomical 3D relief: cylindrical head + curved shoulders + luminance depth
          const headMask = Math.max(0, Math.min(1, (0.66 - ny) / 0.16));
          const headRx = Math.max(0, 1 - Math.pow((nx - 0.5) / 0.29, 2));
          const headZ = Math.sqrt(headRx) * 0.38;

          const torsoRx = Math.max(0, 1 - Math.pow((nx - 0.5) / 0.5, 2));
          const torsoZ = Math.sqrt(torsoRx) * 0.3;

          const baseZ = headZ * headMask + torsoZ * (1 - headMask);
          const pz = baseZ + lum * 0.2 - 0.22;

          // Isolate only the shirt below the crew-neck collar & shoulder seams
          const dx = Math.abs(nx - 0.5);
          const collarY =
            dx <= 0.148
              ? 0.652 + 0.074 * (1 - Math.pow(dx / 0.148, 2))
              : 0.652 + (dx - 0.148) * 0.24;
          const isShirt = Math.max(0, Math.min(1, (ny - collarY) / 0.012));

          // Map luminance into dot size and opacity
          const boostedLum = Math.pow(lum, 0.82);
          const size = (1.05 + boostedLum * 1.45) * mobilePointMultiplier;
          const alpha = Math.min(0.95, (0.18 + boostedLum * 0.72) * a);

          positions.push(px, py, pz);
          sizes.push(size);
          alphas.push(alpha);
          shades.push(boostedLum);
          shirts.push(isShirt);
          phases.push(nx * 6.283 + ny * 4.5 + hash * 1.5);
        }
      }

      geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute("aSize", new THREE.Float32BufferAttribute(sizes, 1));
      geometry.setAttribute("aAlpha", new THREE.Float32BufferAttribute(alphas, 1));
      geometry.setAttribute("aShade", new THREE.Float32BufferAttribute(shades, 1));
      geometry.setAttribute("aShirt", new THREE.Float32BufferAttribute(shirts, 1));
      geometry.setAttribute("aPhase", new THREE.Float32BufferAttribute(phases, 1));

      const rect = host.getBoundingClientRect();
      const pointScale = Math.min(3.1, Math.max(1.6, ((rect.height || 440) / 440) * 2.15 * dpr));

      material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uPointScale: { value: pointScale },
          uMouse: { value: new THREE.Vector2(0, 0) },
          uMouseStrength: { value: 0 },
          uRepelRadius: { value: 0.38 },
        },
      });

      points = new THREE.Points(geometry, material);
      bustGroup.add(points);
      resizeRenderer();
    };

    let sampledOnce = false;
    const img = new window.Image();
    const onLoad = () => {
      if (sampledOnce || !img.naturalWidth) return;
      sampledOnce = true;
      buildParticlesFromBust(img);
    };
    img.onload = onLoad;
    img.src = DeveloperBustImg.src;
    if (img.complete && img.naturalWidth > 0) {
      onLoad();
    }

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hitPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const localHit = new THREE.Vector3();
    const planeNormal = new THREE.Vector3();
    const planePoint = new THREE.Vector3();

    const handleMouseMove = (e) => {
      if (!isInView) return;

      // 1. Direction-aware horizontal rotation & slight center parallax
      const normX = (e.clientX / window.innerWidth - 0.5) * 2;
      const normY = (e.clientY / window.innerHeight - 0.5) * 2;
      const maxShift = Math.min(22, window.innerWidth * 0.016);

      xTo(normX * maxShift);
      rotYTo(normX * 0.28);
      rotXTo(normY * 0.09);

      // 2. Project cursor onto the rotated bust's local XY plane for accurate particle repel
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      const pad = 90;

      if (lx >= -pad && lx <= rect.width + pad && ly >= -pad && ly <= rect.height + pad) {
        ndc.x = (lx / rect.width) * 2 - 1;
        ndc.y = -(ly / rect.height) * 2 + 1;

        bustGroup.updateMatrixWorld();
        planeNormal.set(0, 0, 1).transformDirection(bustGroup.matrixWorld);
        planePoint.set(0, 0, 0).applyMatrix4(bustGroup.matrixWorld);
        hitPlane.setFromNormalAndCoplanarPoint(planeNormal, planePoint);

        raycaster.setFromCamera(ndc, camera);
        if (raycaster.ray.intersectPlane(hitPlane, localHit)) {
          bustGroup.worldToLocal(localHit);
          mouseXTo(localHit.x);
          mouseYTo(localHit.y);
          strengthTo(1);
        }
      } else {
        strengthTo(0);
      }
    };

    const handleMouseLeave = () => {
      xTo(0);
      rotYTo(0);
      rotXTo(0);
      strengthTo(0);
    };

    // Mobile portrait: DeviceOrientation tilt (matching Hero Gorilla tilt effect)
    const handleOrientation = (e) => {
      if (!isInView || e.gamma === null || e.gamma === undefined) return;
      const gamma = Math.max(-45, Math.min(45, e.gamma));
      const ratio = gamma / 45;

      rotYTo(ratio * 0.34);
      gsap.to(wrapper, {
        x: ratio * 22,
        rotateZ: ratio * 18,
        transformPerspective: 600,
        transformOrigin: "center center",
        ease: "power2.out",
        duration: 0.35,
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

    const timer = new THREE.Timer();
    timer.connect(document);

    const renderLoop = (timestamp) => {
      if (isDisposed || !isInView) {
        rafId = null;
        return;
      }

      timer.update(timestamp);
      bustGroup.rotation.y = motion.rotY;
      bustGroup.rotation.x = motion.rotX;

      if (material) {
        material.uniforms.uTime.value = timer.getElapsed();
        material.uniforms.uMouse.value.set(motion.mouseX, motion.mouseY);
        material.uniforms.uMouseStrength.value = motion.mouseStrength;
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderLoop);
    };

    const startLoop = () => {
      if (!isDisposed && isInView && rafId === null) {
        timer.reset();
        rafId = requestAnimationFrame(renderLoop);
      }
    };

    const resizeObserver = new ResizeObserver(resizeRenderer);
    resizeObserver.observe(host);

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting;
        if (isInView) {
          startLoop();
        } else if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      { threshold: 0.05 },
    );
    intersectionObserver.observe(wrapper);

    if (isDesktop) {
      window.addEventListener("mousemove", handleMouseMove, { passive: true });
      document.addEventListener("mouseleave", handleMouseLeave);
    } else {
      window.addEventListener("deviceorientation", handleOrientation);
      window.addEventListener("touchstart", requestPermissionAndListen, { once: true });
    }

    resizeRenderer();
    startLoop();

    return () => {
      isDisposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      timer.dispose();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("deviceorientation", handleOrientation);
      window.removeEventListener("touchstart", requestPermissionAndListen);
      gsap.killTweensOf(wrapper);
      gsap.set(wrapper, { clearProps: "x,rotateZ" });
      gsap.killTweensOf(motion);
      if (geometry) geometry.dispose();
      if (material) material.dispose();
      if (points) bustGroup.remove(points);
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [viewMode]);

  if (viewMode === "hidden") return null;

  return (
    <div
      ref={wrapperRef}
      className={`relative w-[clamp(210px,58vw,285px)] h-[min(275px,34vh)] min-[992px]:w-[clamp(330px,34vw,520px)] min-[992px]:h-[min(540px,66vh)] select-none pointer-events-none will-change-transform ${className}`}
      aria-hidden="true"
    >
      {/* Expanded host canvas gives repelled outer particles room to scatter without clipping */}
      <div
        ref={canvasHostRef}
        className="absolute inset-[-14%] pointer-events-none"
      />
    </div>
  );
};

export default ParticleBust;
