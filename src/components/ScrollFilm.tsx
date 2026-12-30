"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDownRight } from "lucide-react";
import { createCinemaCamera, createStudioEnvironment } from "@/lib/createCinemaCamera";

gsap.registerPlugin(ScrollTrigger);

interface ScrollFilmProps {
  onReserve: () => void;
}

const CHAPTERS = [
  { id: "01", label: "AWAKENING", range: [0.0, 0.14] },
  { id: "02", label: "ORBIT", range: [0.14, 0.32] },
  { id: "03", label: "OPTICS", range: [0.32, 0.54] },
  { id: "04", label: "SILICON", range: [0.54, 0.7] },
  { id: "05", label: "IGNITION", range: [0.7, 0.86] },
  { id: "06", label: "KADEN C1", range: [0.86, 1.01] },
];

const CAPTIONS = [
  {
    id: "hero",
    in: -0.08,
    hold: 0.02,
    out: 0.115,
    align: "bottom-center" as const,
  },
  {
    id: "orbit",
    in: 0.16,
    hold: 0.225,
    out: 0.295,
    align: "left" as const,
    kicker: "02 — Chassis",
    heading: "Carved from solid graphite.",
    body: "Zero seams. Diamond-knurled titanium dials machined to a tenth of a millimetre.",
  },
  {
    id: "optics",
    in: 0.355,
    hold: 0.445,
    out: 0.525,
    align: "top-left" as const,
    kicker: "03 — 35mm T1.4 ASPH",
    heading: "Nine groups. Zero compromise.",
    body: "Multi-coated aspherical glass paired with a curved nine-blade cinema iris.",
  },
  {
    id: "sensor",
    in: 0.565,
    hold: 0.625,
    out: 0.685,
    align: "right" as const,
    kicker: "04 — Full-Frame BSI",
    heading: "Stacked 8K silicon.",
    body: "Sixteen stops of dynamic range cooled by recessed solid-copper thermal fins.",
  },
  {
    id: "ignition",
    in: 0.72,
    hold: 0.785,
    out: 0.845,
    align: "left" as const,
    kicker: "05 — Rolling",
    heading: "Silence on command.",
    body: "Press once. The tally glows crimson and the frame opens in 24.000 RAW.",
  },
  {
    id: "finale",
    in: 0.885,
    hold: 0.96,
    out: 1.15,
    align: "final" as const,
  },
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function formatTimecode(p: number): string {
  const totalFrames = Math.floor(p * 24 * 60 * 3);
  const ff = totalFrames % 24;
  const ss = Math.floor(totalFrames / 24) % 60;
  const mm = Math.floor(totalFrames / (24 * 60)) % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `01:${pad(mm)}:${pad(ss)}:${pad(ff)}`;
}

export default function ScrollFilm({ onReserve }: ScrollFilmProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const captionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const calloutRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const hudChapterRef = useRef<HTMLSpanElement>(null);
  const hudLabelRef = useRef<HTMLSpanElement>(null);
  const hudTcRef = useRef<HTMLSpanElement>(null);
  const hudFocusRef = useRef<HTMLSpanElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const track = trackRef.current;
    if (!canvas || !track) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError(true);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.setClearColor(0x060608, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060608, 0.042);

    // Offline procedural studio softbox reflections
    const envTex = createStudioEnvironment(renderer);
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 80);
    camera.position.set(3.4, 1.35, 6.2);

    // Cinema 3-point + anodized red rim lighting rig
    const keyLight = new THREE.DirectionalLight(0xf6f7fb, 2.35);
    keyLight.position.set(5.5, 6.5, 6.0);
    scene.add(keyLight);

    const redRimLight = new THREE.DirectionalLight(0xe03a2d, 2.8);
    redRimLight.position.set(-7.0, 2.2, 1.8);
    scene.add(redRimLight);

    const coolBackLight = new THREE.DirectionalLight(0xaec8e8, 1.25);
    coolBackLight.position.set(0.5, 4.5, -7.5);
    scene.add(coolBackLight);

    const sensorSpot = new THREE.PointLight(0x7be0ef, 0.0, 8);
    sensorSpot.position.set(0.32, 0.15, 2.1);
    scene.add(sensorSpot);

    const tallyPoint = new THREE.PointLight(0xff3828, 0.0, 6);
    tallyPoint.position.set(0.32, -0.05, 3.8);
    scene.add(tallyPoint);

    const fillAmbient = new THREE.AmbientLight(0x181920, 0.65);
    scene.add(fillAmbient);

    // Build procedural KADEN C1 3D assembly
    const rig = createCinemaCamera();
    scene.add(rig.root);

    // Fade out minimal intro loader swiftly
    requestAnimationFrame(() => {
      loaderRef.current?.classList.add("opacity-0", "pointer-events-none");
    });

    // Resize handler
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
    };
    window.addEventListener("resize", onResize);

    // Smooth cursor parallax subtle tilt
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    // ScrollTrigger drives targetProgress 0..1
    let targetProgress = 0;
    let smoothProgress = 0;

    const st = ScrollTrigger.create({
      trigger: track,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        targetProgress = self.progress;
      },
    });

    const lookTarget = new THREE.Vector3(0.15, -0.05, 0.65);
    const camGoal = new THREE.Vector3();
    const lookGoal = new THREE.Vector3();
    const clock = new THREE.Clock();
    let rafId = 0;
    let lastChapterIdx = -1;

    const updateDOM = (p: number) => {
      // Progress bar
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }

      // Scroll cue fade
      if (cueRef.current) {
        cueRef.current.style.opacity = p < 0.025 ? String(1 - p / 0.025) : "0";
      }

      // Active chapter indicator
      const chIdx = Math.max(
        0,
        CHAPTERS.findIndex((c) => p >= c.range[0] && p < c.range[1])
      );
      if (chIdx !== lastChapterIdx) {
        lastChapterIdx = chIdx;
        if (hudChapterRef.current) hudChapterRef.current.textContent = CHAPTERS[chIdx].id;
        if (hudLabelRef.current) hudLabelRef.current.textContent = CHAPTERS[chIdx].label;
      }

      if (hudTcRef.current) hudTcRef.current.textContent = formatTimecode(p);
      if (hudFocusRef.current) {
        const focusM = lerp(0.8, 3.2, smoothstep(0.1, 0.7, p));
        hudFocusRef.current.textContent =
          p > 0.36 && p < 0.54 ? "EXPLODED" : `${focusM.toFixed(1)}m · T1.4`;
      }

      // Captions opacity + gentle parallax drift
      CAPTIONS.forEach((cap, idx) => {
        const el = captionRefs.current[idx];
        if (!el) return;
        const rise = Math.max((cap.hold - cap.in) * 0.45, 0.015);
        const fall = Math.max((cap.out - cap.hold) * 0.55, 0.015);
        let o = 0;
        if (p >= cap.in && p <= cap.out) {
          o = Math.min((p - cap.in) / rise, 1) * Math.min((cap.out - p) / fall, 1);
          o = Math.max(0, Math.min(1, o));
        }
        el.style.opacity = o.toFixed(3);
        const driftY = (p - cap.hold) * -38;
        el.style.transform = `translate3d(0, ${driftY.toFixed(1)}px, 0)`;
        el.style.pointerEvents = cap.align === "final" && o > 0.4 ? "auto" : "none";
      });

      // Exploded lens callout overlay
      if (calloutRef.current) {
        const co =
          smoothstep(0.39, 0.43, p) * (1 - smoothstep(0.5, 0.54, p));
        calloutRef.current.style.opacity = co.toFixed(3);
      }
    };

    const render = () => {
      rafId = requestAnimationFrame(render);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      // Smooth damped lerp toward scroll target
      const damp = 1 - Math.exp(-dt * 7.5);
      smoothProgress += (targetProgress - smoothProgress) * damp;
      if (Math.abs(targetProgress - smoothProgress) < 0.0002) {
        smoothProgress = targetProgress;
      }

      // Smooth cursor micro-parallax
      pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 5));
      pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 5));

      const p = smoothProgress;
      const isNarrow = window.innerWidth < 768;
      const zoomScale = isNarrow ? 1.48 : 1.0;

      // ── Chapter Blend Weights ──
      const wOrbit = smoothstep(0.11, 0.34, p);
      const wExplodeIn = smoothstep(0.3, 0.44, p);
      const wExplodeOut = smoothstep(0.51, 0.61, p);
      const explodeFactor = Math.max(0, wExplodeIn - wExplodeOut * 0.25);

      const wSensorIn = smoothstep(0.53, 0.61, p);
      const wSensorOut = smoothstep(0.67, 0.74, p);
      const sensorFocus = Math.max(0, wSensorIn - wSensorOut);

      const wReassemble = smoothstep(0.68, 0.78, p);
      const finalExplode = explodeFactor * (1 - wReassemble);

      const wIgnite =
        smoothstep(0.72, 0.79, p) * (1 - smoothstep(0.87, 0.94, p));
      const wFinal = smoothstep(0.84, 0.96, p);

      // ── Camera Path & Framing per Chapter ──
      // Chapter 01: Hero 3/4 establishing angle (camera framed high so headline sits cleanly below)
      let cx = 3.85 * zoomScale;
      let cy = 1.48 * zoomScale;
      let cz = 6.95 * zoomScale;
      let lx = 0.08;
      let ly = -0.68;
      let lz = 0.58;

      // Chapter 02: Smooth 360 turntable orbit showing rear OLED screen, EVF & grip
      if (p > 0.08 && p <= 0.38) {
        const orbitAng = lerp(0.52, Math.PI * 2.18, wOrbit);
        const radius = lerp(6.8, 6.3, Math.sin(wOrbit * Math.PI)) * zoomScale;
        cx = Math.sin(orbitAng) * radius;
        cy = lerp(1.42, 0.95, Math.sin(wOrbit * Math.PI)) * zoomScale;
        cz = Math.cos(orbitAng) * radius;
        lx = 0.05;
        ly = -0.02;
        lz = 0.35;
      }

      // Chapter 03: Side-3/4 exploded optical stack view (pulled back so all 9 groups fit with breathing room)
      if (p > 0.29 && p <= 0.58) {
        const tSide = smoothstep(0.29, 0.42, p);
        const startAng = Math.PI * 2.18;
        const startX = Math.sin(startAng) * 6.8 * zoomScale;
        const startZ = Math.cos(startAng) * 6.8 * zoomScale;
        cx = lerp(startX, 11.4 * zoomScale, tSide);
        cy = lerp(1.42 * zoomScale, 1.32 * zoomScale, tSide);
        cz = lerp(startZ, 6.2 * zoomScale, tSide);
        lx = lerp(0.05, 0.22, tSide);
        ly = lerp(-0.02, 0.36, tSide);
        lz = lerp(0.35, 3.25, tSide);
      }

      // Chapter 04: Dramatic macro sweep into open mount -> iridescent 8K CMOS sensor!
      if (p > 0.51 && p <= 0.74) {
        const tIn = smoothstep(0.51, 0.61, p);
        cx = lerp(11.4 * zoomScale, 0.72 * zoomScale, tIn);
        cy = lerp(1.32 * zoomScale, 0.24 * zoomScale, tIn);
        cz = lerp(6.2 * zoomScale, 3.15 * zoomScale, tIn);
        lx = lerp(0.22, 0.32, tIn);
        ly = lerp(0.36, -0.06, tIn);
        lz = lerp(3.25, 0.56, tIn);
      }

      // Chapter 05: Pull back to dynamic low front 3/4 as lens snaps shut & fires light cone
      if (p > 0.68 && p <= 0.87) {
        const tIgn = smoothstep(0.68, 0.77, p);
        cx = lerp(0.72 * zoomScale, 4.15 * zoomScale, tIgn);
        cy = lerp(0.24 * zoomScale, 0.75 * zoomScale, tIgn);
        cz = lerp(3.15 * zoomScale, 6.95 * zoomScale, tIgn);
        lx = lerp(0.32, 0.4, tIgn);
        ly = lerp(-0.06, -0.1, tIgn);
        lz = lerp(0.56, 1.35, tIgn);
      }

      // Chapter 06: Majestic final hero lock-off (framed cleanly above headline & CTA for sharp contrast)
      if (p > 0.83) {
        const tEnd = smoothstep(0.83, 0.96, p);
        cx = lerp(4.15 * zoomScale, -3.95 * zoomScale, tEnd);
        cy = lerp(0.75 * zoomScale, 1.62 * zoomScale, tEnd);
        cz = lerp(6.95 * zoomScale, 7.25 * zoomScale, tEnd);
        lx = lerp(0.4, 0.06, tEnd);
        ly = lerp(-0.1, -0.96, tEnd);
        lz = lerp(1.35, 0.65, tEnd);
      }

      // Apply subtle interactive pointer offset
      camGoal.set(cx + pointer.x * 0.28, cy - pointer.y * 0.18, cz);
      lookGoal.set(lx, ly, lz);

      camera.position.lerp(camGoal, 1 - Math.exp(-dt * 6));
      lookTarget.lerp(lookGoal, 1 - Math.exp(-dt * 6));
      camera.lookAt(lookTarget);

      // Subtle living idle breath float on camera root
      rig.root.position.y = Math.sin(elapsed * 1.15) * 0.045;
      rig.root.rotation.z = Math.sin(elapsed * 0.6) * 0.008;

      // Explode / Reassemble all 9 lens optical groups smoothly
      rig.explodedParts.forEach((part, idx) => {
        const stagger = Math.max(0, Math.min(1, finalExplode * 1.18 - idx * 0.025));
        const ease = stagger * stagger * (3 - 2 * stagger);
        part.group.position.z = lerp(part.baseZ, part.explodeZ, ease);
        // Subtle spin during separation for mechanical precision feel
        part.group.rotation.z = ease * (idx % 2 === 0 ? 0.12 : -0.14);
      });

      // Slide the whole lens assembly smoothly out of the frame ONLY during sensor macro inspection
      rig.lensAssembly.position.z = lerp(0, 3.8, sensorFocus);
      rig.lensAssembly.scale.setScalar(lerp(1, 0.92, sensorFocus));
      // Fade/hide lens elements out of view when looking directly into the sensor mount
      const lensVisibleOpacity = 1 - smoothstep(0.55, 0.61, p) * (1 - smoothstep(0.67, 0.72, p));
      rig.lensAssembly.visible = lensVisibleOpacity > 0.08;

      // Focus barrel slight realistic rotation while scrolling
      rig.focusRingGroup.rotation.z = lerp(0, 0.85, p);

      // Mechanical 9-blade iris cycles smoothly open during Ignition!
      const irisCycle = 0.25 + wIgnite * 0.62 + Math.sin(elapsed * 0.9) * 0.06;
      rig.apertureBlades.forEach((pivot, i) => {
        const ang = (i / rig.apertureBlades.length) * Math.PI * 2;
        pivot.rotation.z = ang + lerp(1.55, 2.28, irisCycle);
      });

      // Sensor iridescent pulse glow when inspected
      rig.sensorGlowMat.emissiveIntensity = 0.25 + sensorFocus * 1.45;
      sensorSpot.intensity = sensorFocus * 5.2;

      // Tally ring, tally LED, and shutter button pulse during Ignition & Final
      const tallyPulse = 0.65 + 0.35 * Math.sin(elapsed * 4.5);
      rig.tallyRingMat.emissiveIntensity = 0.12 + (wIgnite * 2.1 + wFinal * 0.5) * tallyPulse;
      rig.tallyLedMat.emissiveIntensity = 0.3 + (wIgnite * 2.8 + wFinal * 1.1) * tallyPulse;
      tallyPoint.intensity = wIgnite * 2.6 * tallyPulse;

      // Volumetric cinema beam cone projects out of front glass element in Chapter 05
      rig.lightConeMat.uniforms.uOpacity.value = wIgnite * (0.75 + 0.25 * Math.sin(elapsed * 2.5));

      // Lighting shifts warmer & richer for Final Hero
      keyLight.intensity = lerp(2.25, 2.75, wFinal);
      redRimLight.intensity = lerp(2.6, 3.35, Math.max(wIgnite, wFinal));
      rig.floorRingMat.opacity = lerp(0.14, 0.32, Math.max(wIgnite, wFinal));

      // Gentle floating dust motes drift
      rig.particles.rotation.y = elapsed * 0.025 + p * 0.4;

      renderer.render(scene, camera);
      updateDOM(p);
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      st.kill();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      rig.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <section
      ref={trackRef}
      id="film"
      className="relative h-[680vh] w-full bg-[#060608]"
      aria-label="KADEN C1 3D Scroll Film"
    >
      {/* Minimal quick loader */}
      <div
        ref={loaderRef}
        className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-[#060608] transition-opacity duration-700"
      >
        <span className="font-mono text-xs tracking-[0.52em] text-[#e03a2d] uppercase">
          KADEN
        </span>
        <div className="h-px w-40 overflow-hidden bg-white/15">
          <div className="h-full w-full animate-pulse bg-[#e03a2d]" />
        </div>
      </div>

      {/* Sticky full-viewport WebGL cinema stage */}
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#060608]">
        {webglError ? (
          <img
            src="img/hero-studio.jpg"
            alt="KADEN C1 mirrorless cinema camera"
            className="h-full w-full object-contain p-8"
          />
        ) : (
          <canvas ref={canvasRef} className="block h-full w-full" />
        )}

        {/* Cinematic vignette hiding any stage edge */}
        <div className="stage-vignette pointer-events-none absolute inset-0 z-10" />

        {/* Subtle ambient red glow behind hero */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-[56vh] w-[56vw] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-[140px]"
          style={{
            background: "radial-gradient(circle, rgba(224,58,45,0.42) 0%, rgba(6,6,8,0) 70%)",
          }}
        />

        {/* Minimal viewfinder top-corner HUD */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-6 font-mono text-[11px] tracking-[0.24em] text-[#f4f2ef]/55 uppercase md:px-10">
          <div className="flex items-center gap-3">
            <span className="tally-dot inline-block h-1.5 w-1.5 rounded-full bg-[#e03a2d]" />
            <span ref={hudChapterRef} className="text-[#f4f2ef]/90">
              01
            </span>
            <span className="text-white/25">/</span>
            <span>06</span>
            <span className="hidden text-white/20 sm:inline">·</span>
            <span ref={hudLabelRef} className="hidden sm:inline">
              AWAKENING
            </span>
          </div>
          <div className="flex items-center gap-5">
            <span ref={hudFocusRef} className="hidden text-[#e03a2d]/90 sm:inline">
              0.8m · T1.4
            </span>
            <span ref={hudTcRef} className="tabular-nums text-[#f4f2ef]/75">
              01:00:00:00
            </span>
          </div>
        </div>

        {/* Exploded optics technical callout labels (matched to side-3/4 view: front hood left, mount right) */}
        <div
          ref={calloutRef}
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-20 hidden transition-opacity duration-200 md:block"
        >
          <div className="absolute bottom-[18vh] left-[10vw] flex items-center gap-3 font-mono text-[10px] tracking-[0.24em] text-[#f4f2ef]/75 uppercase">
            <span className="h-px w-10 bg-[#e03a2d]/85" />
            <span>ED Doublet + Hood</span>
          </div>
          <div className="absolute bottom-[14vh] left-1/2 flex -translate-x-1/2 items-center gap-3 font-mono text-[10px] tracking-[0.24em] text-[#f4f2ef]/75 uppercase">
            <span className="h-px w-10 bg-white/45" />
            <span>9-Blade Iris</span>
          </div>
          <div className="absolute bottom-[18vh] right-[10vw] flex items-center gap-3 font-mono text-[10px] tracking-[0.24em] text-[#f4f2ef]/75 uppercase">
            <span>8K BSI Mount</span>
            <span className="h-px w-10 bg-[#e03a2d]/85" />
          </div>
        </div>

        {/* Chapter Captions */}
        {CAPTIONS.map((cap, idx) => {
          if (cap.align === "bottom-center") {
            return (
              <div
                key={cap.id}
                ref={(el) => {
                  captionRefs.current[idx] = el;
                }}
                style={{ opacity: 1 }}
                className="pointer-events-none absolute inset-x-0 bottom-[11vh] z-20 px-6 text-center will-change-transform"
              >
                <p className="mb-3 font-mono text-[11px] tracking-[0.42em] text-[#e03a2d] uppercase">
                  Full-Frame Cinema Camera
                </p>
                <h1 className="text-[clamp(3.2rem,8.8vw,7.4rem)] font-semibold leading-[0.94] tracking-[-0.045em] text-[#f4f2ef]">
                  KADEN <span className="text-[#e03a2d]">C1</span>
                </h1>
                <p className="mx-auto mt-4 max-w-[38ch] text-[clamp(0.95rem,1.4vw,1.15rem)] text-[#f4f2ef]/60">
                  Full-frame cinema. Machined to disappear.
                </p>
              </div>
            );
          }

          if (cap.align === "final") {
            return (
              <div
                key={cap.id}
                ref={(el) => {
                  captionRefs.current[idx] = el;
                }}
                style={{ opacity: 0 }}
                className="pointer-events-none absolute inset-x-0 bottom-[9vh] z-30 px-6 text-center will-change-transform"
              >
                <h2 className="text-[clamp(2.8rem,6.6vw,5.6rem)] font-semibold leading-[0.96] tracking-[-0.04em] text-[#f4f2ef]">
                  Ready for every <span className="text-[#e03a2d]">frame.</span>
                </h2>
                <p className="mx-auto mt-3 max-w-[40ch] text-[clamp(0.95rem,1.3vw,1.1rem)] text-[#f4f2ef]/60">
                  Body only $4,290 · Shipping Autumn 2027.
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={onReserve}
                    className="cta-pill"
                  >
                    Reserve Kaden C1
                    <ArrowDownRight className="h-4 w-4" />
                  </button>
                  <a
                    href="#story"
                    className="rounded-full border border-white/15 px-6 py-3.5 text-[12px] tracking-[0.2em] text-[#f4f2ef]/75 uppercase transition hover:border-white/40 hover:text-white"
                  >
                    Read the story
                  </a>
                </div>
              </div>
            );
          }

          const posClass =
            cap.align === "left"
              ? "left-[6vw] top-1/2 -translate-y-1/2 text-left max-w-[26rem]"
              : cap.align === "right"
              ? "right-[6vw] top-1/2 -translate-y-1/2 text-right max-w-[26rem]"
              : "left-[6vw] top-[10vh] text-left max-w-[30rem]";

          return (
            <div
              key={cap.id}
              ref={(el) => {
                captionRefs.current[idx] = el;
              }}
              style={{ opacity: 0 }}
              className={`pointer-events-none absolute z-20 px-4 will-change-transform md:px-0 ${posClass}`}
            >
              <p className="mb-3 font-mono text-[11px] tracking-[0.34em] text-[#e03a2d] uppercase">
                {cap.kicker}
              </p>
              <h2 className="text-[clamp(2rem,4.3vw,3.9rem)] font-semibold leading-[1.0] tracking-[-0.035em] text-[#f4f2ef]">
                {cap.heading}
              </h2>
              <p
                className={`mt-4 text-[clamp(0.92rem,1.2vw,1.06rem)] leading-relaxed text-[#f4f2ef]/60 ${
                  cap.align === "right" ? "ml-auto" : ""
                } max-w-[34ch]`}
              >
                {cap.body}
              </p>
            </div>
          );
        })}

        {/* Scroll cue */}
        <div
          ref={cueRef}
          className="pointer-events-none absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2.5 transition-opacity duration-300"
        >
          <span className="font-mono text-[10px] tracking-[0.36em] text-[#f4f2ef]/45 uppercase">
            Scroll
          </span>
          <div className="scroll-cue-line h-7 w-px bg-gradient-to-b from-[#e03a2d] to-transparent" />
        </div>

        {/* Hairline bottom scrub progress rail */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[2px] bg-white/[0.06]">
          <div
            ref={barRef}
            className="h-full origin-left scale-x-0 bg-[#e03a2d]"
            style={{ boxShadow: "0 0 12px rgba(224,58,45,0.8)" }}
          />
        </div>
      </div>
    </section>
  );
}
