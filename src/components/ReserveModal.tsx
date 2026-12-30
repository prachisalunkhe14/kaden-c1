"use client";

import { FormEvent, useState } from "react";
import { Check, X } from "lucide-react";

interface ReserveModalProps {
  open: boolean;
  onClose: () => void;
}

const EDITIONS = [
  {
    id: "body",
    name: "KADEN C1 Body Only",
    detail: "CNC graphite body, titanium mount, two cells, CFexpress reader.",
    price: "$4,290",
  },
  {
    id: "kit",
    name: "C1 + 35mm T1.4 ASPH Kit",
    detail: "Matched factory-calibrated cinema prime, lens hood, Pelican flight case.",
    price: "$5,690",
  },
];

export default function ReserveModal({ open, onClose }: ReserveModalProps) {
  const [selected, setSelected] = useState("kit");
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const edition = EDITIONS.find((e) => e.id === selected) ?? EDITIONS[1];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  const resetAndClose = () => {
    setSubmitted(false);
    setEmail("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 px-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Reserve KADEN C1"
      onClick={resetAndClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-[#0d0d12] p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={resetAndClose}
          aria-label="Close modal"
          className="absolute right-5 top-5 rounded-full p-2 text-white/50 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {!submitted ? (
          <>
            <p className="font-mono text-[11px] tracking-[0.34em] text-[#e03a2d] uppercase">
              Founding Batch · 001
            </p>
            <h3 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#f4f2ef]">
              Reserve your C1
            </h3>
            <p className="mt-2 text-sm text-[#f4f2ef]/58">
              Demo reservation flow — no payment is collected. Select your preferred kit to lock in a fictional build slot.
            </p>

            <div className="mt-6 space-y-3">
              {EDITIONS.map((item) => {
                const active = selected === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelected(item.id)}
                    className={`w-full rounded-xl border p-4 text-left transition ${
                      active
                        ? "border-[#e03a2d] bg-[#e03a2d]/10"
                        : "border-white/10 bg-white/[0.02] hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-medium text-[#f4f2ef]">{item.name}</span>
                      <span className="font-mono text-sm text-[#ff5d50]">{item.price}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#f4f2ef]/55">{item.detail}</p>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="reserve-email"
                  className="mb-1.5 block font-mono text-[10px] tracking-[0.26em] text-white/50 uppercase"
                >
                  Production Email
                </label>
                <input
                  id="reserve-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="director@studio.film"
                  className="w-full rounded-lg border border-white/15 bg-black/40 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#e03a2d]"
                />
              </div>
              <button type="submit" className="cta-pill w-full justify-center">
                Lock Build Slot — {edition.price}
              </button>
            </form>
          </>
        ) : (
          <div className="py-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#e03a2d]/60 bg-[#e03a2d]/15 text-[#ff5d50]">
              <Check className="h-6 w-6" />
            </div>
            <p className="mt-5 font-mono text-[11px] tracking-[0.34em] text-[#e03a2d] uppercase">
              Slot Reserved · #KD-0419
            </p>
            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-[#f4f2ef]">
              See you on set.
            </h3>
            <p className="mx-auto mt-3 max-w-sm text-sm text-[#f4f2ef]/60">
              Your mock reservation for <span className="text-white">{edition.name}</span> ({email}) is confirmed for our concept showcase.
            </p>
            <button type="button" onClick={resetAndClose} className="cta-pill mt-7">
              Back to KADEN C1
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
