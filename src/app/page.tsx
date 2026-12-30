"use client";

import { useState } from "react";
import SmoothScroll from "@/components/SmoothScroll";
import ScrollFilm from "@/components/ScrollFilm";
import BrandPage from "@/components/BrandPage";
import ReserveModal from "@/components/ReserveModal";

export default function Home() {
  const [reserveOpen, setReserveOpen] = useState(false);

  return (
    <SmoothScroll>
      <main className="relative bg-[#060608] text-[#f4f2ef]">
        <ScrollFilm onReserve={() => setReserveOpen(true)} />
        <BrandPage onReserve={() => setReserveOpen(true)} />
      </main>
      <ReserveModal open={reserveOpen} onClose={() => setReserveOpen(false)} />
    </SmoothScroll>
  );
}
