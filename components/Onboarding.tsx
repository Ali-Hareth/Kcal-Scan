"use client";

import { useState } from "react";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { ProfileSetup } from "./ProfileSetup";
import type { Profile } from "@/lib/profile";

/* Linjeillustrationer i samma linjetjocklek som appens hörnmarkörer (2px) */

function IllustrationScan() {
  return (
    <svg viewBox="0 0 200 140" fill="none" stroke="#1C1B18" strokeWidth="2" className="h-36 w-full">
      {/* Tallrik */}
      <circle cx="100" cy="70" r="38" />
      <circle cx="100" cy="70" r="26" />
      {/* Gaffel & kniv */}
      <path d="M42 46v48M38 46v12a4 4 0 0 0 8 0V46M46 46v12" />
      <path d="M158 46v48M158 46c6 4 6 20 0 26" />
      {/* Scanner-hörn i rost */}
      <g stroke="#B5502E">
        <path d="M22 22h16M22 22v16" />
        <path d="M178 22h-16M178 22v16" />
        <path d="M22 118h16M22 118v-16" />
        <path d="M178 118h-16M178 118v-16" />
      </g>
    </svg>
  );
}

function IllustrationTrend() {
  return (
    <svg viewBox="0 0 200 140" fill="none" stroke="#1C1B18" strokeWidth="2" className="h-36 w-full">
      {/* Axlar */}
      <path d="M30 20v100h140" />
      {/* Skalstreck på axeln, som en linjal */}
      <path d="M26 40h4M26 60h4M26 80h4M26 100h4" />
      <path d="M60 120v4M90 120v4M120 120v4M150 120v4" />
      {/* Trendlinje */}
      <path d="M40 95l30-12 25 6 30-20 25 4 20-16" />
      {/* Datapunkter som små streck */}
      <path d="M70 79v8M95 85v8M125 65v8M150 65v8" strokeWidth="1.5" />
      {/* Senaste punkten i rost */}
      <path d="M170 53v10" stroke="#B5502E" strokeWidth="3" />
    </svg>
  );
}

function IllustrationLabel() {
  return (
    <svg viewBox="0 0 200 140" fill="none" stroke="#1C1B18" strokeWidth="2" className="h-36 w-full">
      {/* Näringsdeklarations-ruta */}
      <rect x="55" y="14" width="90" height="112" />
      <path d="M63 30h74" strokeWidth="5" />
      <path d="M63 48h74M63 82h74M63 96h74M63 110h44" strokeWidth="1.5" />
      <path d="M63 66h74" strokeWidth="3" />
      {/* Rost-siffra som markerad rad */}
      <path d="M113 56h24" stroke="#B5502E" strokeWidth="4" />
      {/* Stämpelcirkel */}
      <circle cx="38" cy="108" r="14" strokeDasharray="3 3" transform="rotate(-8 38 108)" />
    </svg>
  );
}

interface Screen {
  title: string;
  body: string;
  illustration: React.ReactNode;
}

const SCREENS: Screen[] = [
  {
    title: "SKANNA DIN MAT",
    body: "Fota måltiden. AI:n läser av portionen och för in kalorier och makros i din logg.",
    illustration: <IllustrationScan />,
  },
  {
    title: "SE DIN TREND",
    body: "Vikt, energibalans och aktivitet samlas som rader i en dagbok. Trenden, inte enskilda dagar, är det som räknas.",
    illustration: <IllustrationTrend />,
  },
  {
    title: "INGEN GISSNING",
    body: "Ditt energibehov beräknas med Mifflin-St Jeor-formeln utifrån din profil. Sakligt, som en deklaration.",
    illustration: <IllustrationLabel />,
  },
];

const TOTAL_STEPS = SCREENS.length + 1; // + profilsetup

/* Progress som skalstreck på en linjal, inte prickar */
function RulerProgress({ step }: { step: number }) {
  return (
    <div className="flex items-end justify-center gap-3" aria-label={`Steg ${step + 1} av ${TOTAL_STEPS}`}>
      {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
        <span
          key={i}
          className={`w-0.5 transition-all ${
            i === step ? "h-5 bg-rust" : i < step ? "h-3 bg-ink" : "h-3 bg-line"
          }`}
        />
      ))}
    </div>
  );
}

export function Onboarding({ onComplete }: { onComplete: (profile: Profile) => void }) {
  const [step, setStep] = useState(0);
  const isSetup = step === SCREENS.length;

  function handleDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x < -60 && step < SCREENS.length) setStep(step + 1);
    else if (info.offset.x > 60 && step > 0) setStep(step - 1);
  }

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-paper">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-8 pt-10">
        <h1 className="text-center font-display text-base tracking-[0.3em]">KCALSCAN</h1>

        <div className="mt-6">
          <RulerProgress step={step} />
        </div>

        <AnimatePresence mode="wait">
          {!isSetup ? (
            <motion.div
              key={step}
              className="flex flex-1 flex-col justify-center"
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.25}
              onDragEnd={handleDragEnd}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.2 }}
            >
              <div className="frame bg-white/60 px-6 py-8">
                {SCREENS[step].illustration}
                <h2 className="mt-6 text-center font-display text-2xl tracking-wide">
                  {SCREENS[step].title}
                </h2>
                <p className="mt-3 text-center text-sm leading-relaxed text-muted">
                  {SCREENS[step].body}
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="setup"
              className="flex-1 pt-6"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2 }}
            >
              <h2 className="font-display text-xl tracking-wide">DIN PROFIL</h2>
              <p className="mb-5 mt-1 text-sm text-muted">
                Används för att beräkna ditt dagliga energibehov.
              </p>
              <ProfileSetup onComplete={onComplete} />
            </motion.div>
          )}
        </AnimatePresence>

        {!isSetup && (
          <div className="mt-6 flex items-center justify-between">
            <button
              onClick={() => setStep(Math.max(0, step - 1))}
              disabled={step === 0}
              className="px-2 py-2 text-sm font-semibold uppercase tracking-wide text-muted disabled:opacity-0"
            >
              Tillbaka
            </button>
            <button
              onClick={() => setStep(step + 1)}
              className="rounded-[2px] bg-ink px-6 py-3 text-sm font-semibold uppercase tracking-wide text-paper"
            >
              {step === SCREENS.length - 1 ? "Skapa profil" : "Nästa"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
