"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";

interface BrandPageProps {
  onReserve: () => void;
}

const SPECS = [
  ["Sensor", "35.9 × 23.9 mm Stacked 8K BSI CMOS"],
  ["Resolution", "8192 × 4320 Open Gate RAW (16-bit)"],
  ["Dynamic Range", "16+ stops Dual-Gain ISO (800 / 3200)"],
  ["Frame Rates", "8K up to 60 fps · 4K up to 120 fps"],
  ["Lens Mount", "KADEN Titanium Bayonet (18 mm flange)"],
  ["Chassis", "Single-block CNC Grade 5 Titanium & Graphite"],
  ["Cooling", "Passive copper micro-fin thermal spine"],
  ["Recording Media", "Dual CFexpress Type B (4.0)"],
  ["Weight", "480 g (body only)"],
  ["Dimensions", "134 × 82 × 54 mm"],
];

const STATS = [
  { num: "480g", lbl: "Body Weight" },
  { num: "8K", lbl: "Open-Gate RAW" },
  { num: "16+", lbl: "Stops Dynamic Range" },
  { num: "184", lbl: "Machined Parts" },
];

export default function BrandPage({ onReserve }: BrandPageProps) {
  const [navVisible, setNavVisible] = useState(false);

  useEffect(() => {
    // Sticky nav appears once the user passes the scroll film
    const onScroll = () => {
      const filmEl = document.getElementById("film");
      const threshold = filmEl ? filmEl.offsetHeight - window.innerHeight * 1.15 : window.innerHeight * 5;
      setNavVisible(window.scrollY > threshold);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // IntersectionObserver reveal-on-scroll + fallback check for instant jumps
    const nodes = document.querySelectorAll<HTMLElement>("[data-reveal]");
    const revealFallback = () => {
      nodes.forEach((el) => {
        if (el.classList.contains("is-in")) return;
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.96 && r.bottom > -40) {
          el.classList.add("is-in");
        }
      });
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px -20px 0px" }
    );
    nodes.forEach((n) => io.observe(n));

    window.addEventListener("scroll", revealFallback, { passive: true });
    window.addEventListener("resize", revealFallback, { passive: true });
    window.addEventListener("hashchange", revealFallback);
    const timer = window.setInterval(revealFallback, 350);
    revealFallback();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", revealFallback);
      window.removeEventListener("resize", revealFallback);
      window.removeEventListener("hashchange", revealFallback);
      window.clearInterval(timer);
      io.disconnect();
    };
  }, []);

  const scrollToId = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    const lenis = (window as unknown as { __kadenLenis?: { scrollTo: (el: HTMLElement) => void } })
      .__kadenLenis;
    if (lenis) lenis.scrollTo(target);
    else target.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="relative z-20 bg-[#060608] text-[#f4f2ef]">
      {/* ── Sticky Nav (fades in after the 3D film ends) ── */}
      <header
        id="brandnav"
        className={`fixed inset-x-0 top-0 z-50 flex items-center justify-between border-b border-white/[0.06] bg-[#060608]/80 px-6 py-4 backdrop-blur-xl transition-all duration-500 md:px-[5vw] ${
          navVisible
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-3 opacity-0"
        }`}
      >
        <button
          type="button"
          onClick={() => scrollToId("film")}
          className="font-mono text-xs font-medium tracking-[0.44em] text-[#e03a2d] uppercase"
        >
          KADEN
        </button>
        <nav className="hidden items-center gap-8 text-[11px] tracking-[0.22em] text-[#f4f2ef]/60 uppercase md:flex">
          <button type="button" onClick={() => scrollToId("story")} className="transition hover:text-white">
            Story
          </button>
          <button type="button" onClick={() => scrollToId("craft")} className="transition hover:text-white">
            Craft
          </button>
          <button type="button" onClick={() => scrollToId("specs")} className="transition hover:text-white">
            Specs
          </button>
          <button type="button" onClick={() => scrollToId("gallery")} className="transition hover:text-white">
            Gallery
          </button>
        </nav>
        <button
          type="button"
          onClick={onReserve}
          className="rounded-full border border-[#e03a2d]/70 px-5 py-2 text-[11px] tracking-[0.2em] text-[#f4f2ef] uppercase transition hover:bg-[#e03a2d]"
        >
          Reserve
        </button>
      </header>

      {/* ── 1. Manifesto ── */}
      <section id="story" className="mx-auto max-w-[1440px] px-[6vw] py-[22vh] text-center">
        <div data-reveal>
          <p className="mb-5 font-mono text-[11px] tracking-[0.4em] text-[#e03a2d] uppercase">
            KADEN Philosophy
          </p>
          <h2 className="mx-auto max-w-[14ch] text-[clamp(2.8rem,7.2vw,6.8rem)] font-semibold leading-[0.95] tracking-[-0.045em]">
            Light deserves better glass.
          </h2>
        </div>
      </section>

      {/* ── 2. Origin Split ── */}
      <section className="mx-auto max-w-[1440px] px-[6vw] py-[12vh]">
        <div className="grid items-center gap-12 md:grid-cols-2 md:gap-[6vw]">
          <div data-reveal>
            <p className="mb-4 font-mono text-[11px] tracking-[0.36em] text-[#e03a2d] uppercase">
              Origin
            </p>
            <h2 className="text-[clamp(2.1rem,4.4vw,3.9rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
              Built for the last frame.
            </h2>
            <p className="mt-5 max-w-[42ch] text-[clamp(0.95rem,1.25vw,1.1rem)] leading-relaxed text-[#f4f2ef]/60">
              Cinema rigs grew louder, heavier, and buried in menus. We stripped everything away until only mass, optics, and silence remained.
            </p>
          </div>
          <div data-reveal className="overflow-hidden rounded-lg">
            <img
              src="img/hero-studio.jpg"
              alt="KADEN C1 studio three-quarter view"
              className="img-blend aspect-[16/10] w-full object-cover transition duration-700 hover:scale-[1.03]"
            />
          </div>
        </div>
      </section>

      {/* ── 3. Craft Chapters (alternating splits) ── */}
      <section id="craft" className="mx-auto max-w-[1440px] space-y-[18vh] px-[6vw] py-[14vh]">
        {/* Craft 01 — Body */}
        <div className="grid items-center gap-12 md:grid-cols-2 md:gap-[6vw]">
          <div data-reveal className="order-2 overflow-hidden rounded-lg md:order-1">
            <img
              src="img/craft-body.jpg"
              alt="Macro detail of anodized crimson record button and diamond-knurled titanium dial"
              className="img-blend aspect-[16/10] w-full object-cover transition duration-700 hover:scale-[1.03]"
            />
          </div>
          <div data-reveal className="order-1 md:order-2">
            <p className="mb-4 font-mono text-[11px] tracking-[0.36em] text-[#e03a2d] uppercase">
              Craft — 01
            </p>
            <h2 className="text-[clamp(2.1rem,4.4vw,3.9rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
              Machined from solid billet.
            </h2>
            <p className="mt-5 max-w-[42ch] text-[clamp(0.95rem,1.25vw,1.1rem)] leading-relaxed text-[#f4f2ef]/60">
              Every edge is cut from one block of bead-blasted graphite titanium. One recessed crimson trigger remembers the exact resistance your thumb expects.
            </p>
          </div>
        </div>

        {/* Craft 02 — Optics */}
        <div className="grid items-center gap-12 md:grid-cols-2 md:gap-[6vw]">
          <div data-reveal>
            <p className="mb-4 font-mono text-[11px] tracking-[0.36em] text-[#e03a2d] uppercase">
              Craft — 02
            </p>
            <h2 className="text-[clamp(2.1rem,4.4vw,3.9rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
              Nine groups. Zero compromise.
            </h2>
            <p className="mt-5 max-w-[42ch] text-[clamp(0.95rem,1.25vw,1.1rem)] leading-relaxed text-[#f4f2ef]/60">
              Hand-ground aspherical doublets hold contrast straight into backlight. Our 0.8-MOD focus rings glide with damped cinema viscosity from 0.3m to infinity.
            </p>
          </div>
          <div data-reveal className="overflow-hidden rounded-lg">
            <img
              src="img/craft-optics.jpg"
              alt="Exploded view of KADEN 35mm T1.4 cinema prime optical glass elements"
              className="img-blend aspect-[16/10] w-full object-cover transition duration-700 hover:scale-[1.03]"
            />
          </div>
        </div>

        {/* Craft 03 — Sensor */}
        <div className="grid items-center gap-12 md:grid-cols-2 md:gap-[6vw]">
          <div data-reveal className="order-2 overflow-hidden rounded-lg md:order-1">
            <img
              src="img/craft-sensor.jpg"
              alt="Macro view inside titanium bayonet mount showing stacked 8K full-frame CMOS sensor"
              className="img-blend aspect-[16/10] w-full object-cover transition duration-700 hover:scale-[1.03]"
            />
          </div>
          <div data-reveal className="order-1 md:order-2">
            <p className="mb-4 font-mono text-[11px] tracking-[0.36em] text-[#e03a2d] uppercase">
              Craft — 03
            </p>
            <h2 className="text-[clamp(2.1rem,4.4vw,3.9rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
              Stacked 8K full-frame silicon.
            </h2>
            <p className="mt-5 max-w-[42ch] text-[clamp(0.95rem,1.25vw,1.1rem)] leading-relaxed text-[#f4f2ef]/60">
              Sixteen stops of latitude flow silently over recessed copper fins. Readout finishes before handheld motion ever has a chance to skew the line.
            </p>
          </div>
        </div>
      </section>

      {/* ── 4. Numbers Strip ── */}
      <section className="border-y border-white/[0.07] bg-[#09090c] px-[6vw] py-[13vh]">
        <div className="mx-auto grid max-w-[1320px] grid-cols-2 gap-12 text-center md:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.lbl} data-reveal>
              <div className="text-[clamp(2.6rem,5.2vw,4.8rem)] font-semibold tracking-[-0.04em] text-[#e03a2d]">
                {s.num}
              </div>
              <div className="mt-2 font-mono text-[11px] tracking-[0.26em] text-[#f4f2ef]/50 uppercase">
                {s.lbl}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── 5. Specifications Table ── */}
      <section id="specs" className="mx-auto max-w-[920px] px-[6vw] py-[18vh]">
        <div data-reveal>
          <p className="mb-4 text-center font-mono text-[11px] tracking-[0.38em] text-[#e03a2d] uppercase">
            Technical Specifications
          </p>
          <h2 className="mb-14 text-center text-[clamp(2rem,4vw,3.4rem)] font-semibold tracking-[-0.035em]">
            Built to be measured.
          </h2>
          <div className="divide-y divide-white/[0.09] border-y border-white/[0.09]">
            {SPECS.map(([key, val]) => (
              <div
                key={key}
                className="flex flex-col justify-between gap-1.5 py-5 sm:flex-row sm:items-center"
              >
                <span className="font-mono text-[11px] tracking-[0.22em] text-[#f4f2ef]/45 uppercase">
                  {key}
                </span>
                <span className="text-[0.95rem] font-medium text-[#f4f2ef]/92 sm:text-right">
                  {val}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 6. Voices / Pull Quote ── */}
      <section className="mx-auto max-w-[980px] px-[6vw] py-[14vh] text-center">
        <div data-reveal>
          <blockquote className="text-[clamp(1.6rem,3.3vw,2.9rem)] font-medium leading-[1.22] tracking-[-0.025em] text-[#f4f2ef]/92">
            &ldquo;The first cinema camera that disappears the exact moment the light turns right.&rdquo;
          </blockquote>
          <cite className="mt-7 block font-mono text-[11px] not-italic tracking-[0.3em] text-[#f4f2ef]/45 uppercase">
            Elena Novak · Director of Photography, Prague
          </cite>
        </div>
      </section>

      {/* ── 7. Asymmetric 4-Frame Gallery ── */}
      <section id="gallery" className="mx-auto max-w-[1440px] px-[6vw] py-[14vh]">
        <div data-reveal className="mb-10 flex items-end justify-between">
          <div>
            <p className="font-mono text-[11px] tracking-[0.38em] text-[#e03a2d] uppercase">
              Gallery
            </p>
            <h2 className="mt-2 text-[clamp(2rem,4vw,3.4rem)] font-semibold tracking-[-0.035em]">
              Light studies.
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          <div data-reveal className="group overflow-hidden rounded-xl border border-white/[0.06] bg-[#0a0a0e] md:col-span-7">
            <img
              src="img/gallery-basalt.jpg"
              alt="KADEN C1 resting on matte basalt stone in studio mist"
              className="img-blend-soft aspect-[16/10] h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
            />
          </div>
          <div data-reveal className="group overflow-hidden rounded-xl border border-white/[0.06] bg-[#0a0a0e] md:col-span-5">
            <img
              src="img/craft-body.jpg"
              alt="Anodized red button and diamond knurled titanium dial macro"
              className="img-blend-soft aspect-[4/3] h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
            />
          </div>
          <div data-reveal className="group overflow-hidden rounded-xl border border-white/[0.06] bg-[#0a0a0e] md:col-span-5">
            <img
              src="img/craft-sensor.jpg"
              alt="Stacked 8K full-frame sensor macro"
              className="img-blend-soft aspect-[4/3] h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
            />
          </div>
          <div data-reveal className="group overflow-hidden rounded-xl border border-white/[0.06] bg-[#0a0a0e] md:col-span-7">
            <img
              src="img/craft-optics.jpg"
              alt="Exploded cinema prime optical glass assembly"
              className="img-blend-soft aspect-[16/10] h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
            />
          </div>
        </div>
      </section>

      {/* ── 8. Closing CTA Band ── */}
      <section
        id="reserve"
        className="relative overflow-hidden px-[6vw] py-[22vh] text-center"
      >
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-[48vh] w-[60vw] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-[130px]"
          style={{
            background: "radial-gradient(circle, rgba(224,58,45,0.5) 0%, rgba(6,6,8,0) 70%)",
          }}
        />
        <div data-reveal className="relative z-10">
          <p className="mb-4 font-mono text-[11px] tracking-[0.4em] text-[#e03a2d] uppercase">
            Founding Batch · Autumn 2027
          </p>
          <h2 className="mx-auto max-w-[14ch] text-[clamp(2.6rem,6.4vw,5.8rem)] font-semibold leading-[0.96] tracking-[-0.045em]">
            Shoot without friction.
          </h2>
          <p className="mx-auto mt-5 max-w-[40ch] text-[#f4f2ef]/58">
            Body only $4,290. Paired 35mm T1.4 prime kit $5,690.
          </p>
          <button type="button" onClick={onReserve} className="cta-pill mt-9">
            Reserve Kaden C1 — $4,290
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* ── 9. Real Multi-Column Footer ── */}
      <footer className="border-t border-white/[0.08] bg-[#060608] px-[6vw] pb-12 pt-16">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-10 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <span className="font-mono text-xs font-medium tracking-[0.44em] text-[#e03a2d] uppercase">
              KADEN
            </span>
            <p className="mt-4 max-w-[26ch] text-xs leading-relaxed text-[#f4f2ef]/45">
              Compact full-frame cinema cameras and precision prime optics, engineered in small batches.
            </p>
          </div>
          <div>
            <h4 className="mb-4 font-mono text-[10px] tracking-[0.3em] text-[#f4f2ef]/40 uppercase">
              Product
            </h4>
            <ul className="space-y-2.5 text-sm text-[#f4f2ef]/65">
              <li><button type="button" onClick={() => scrollToId("film")} className="hover:text-white">3D Showcase</button></li>
              <li><button type="button" onClick={() => scrollToId("craft")} className="hover:text-white">Craft</button></li>
              <li><button type="button" onClick={() => scrollToId("specs")} className="hover:text-white">Specifications</button></li>
              <li><button type="button" onClick={() => scrollToId("gallery")} className="hover:text-white">Gallery</button></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-4 font-mono text-[10px] tracking-[0.3em] text-[#f4f2ef]/40 uppercase">
              Company
            </h4>
            <ul className="space-y-2.5 text-sm text-[#f4f2ef]/65">
              <li><button type="button" onClick={() => scrollToId("story")} className="hover:text-white">Philosophy</button></li>
              <li><a href="#reserve" className="hover:text-white">Journal</a></li>
              <li><a href="#reserve" className="hover:text-white">Rental Houses</a></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-4 font-mono text-[10px] tracking-[0.3em] text-[#f4f2ef]/40 uppercase">
              Support
            </h4>
            <ul className="space-y-2.5 text-sm text-[#f4f2ef]/65">
              <li><a href="#specs" className="hover:text-white">Technical Manual</a></li>
              <li><a href="#reserve" className="hover:text-white">Service &amp; Warranty</a></li>
              <li><button type="button" onClick={onReserve} className="hover:text-white">Reservations</button></li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-16 max-w-[1440px] border-t border-white/[0.06] pt-8 text-center font-mono text-[10px] tracking-[0.26em] text-[#f4f2ef]/30 uppercase">
          © 2027 KADEN Optical Systems · Concept experience built with Next.js, Three.js, GSAP &amp; AI-generated imagery.
        </div>
      </footer>
    </div>
  );
}
