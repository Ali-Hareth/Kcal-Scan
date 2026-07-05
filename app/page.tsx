"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { CameraCapture, type CameraCaptureHandle } from "@/components/CameraCapture";
import { AnalyzeResultCard } from "@/components/AnalyzeResultCard";
import { ManualEntry } from "@/components/ManualEntry";
import { LogList } from "@/components/LogList";
import { DaySummary } from "@/components/DaySummary";
import { Fab } from "@/components/Fab";
import { Onboarding } from "@/components/Onboarding";
import { ActivityScan } from "@/components/ActivityScan";
import { WeightForm } from "@/components/WeightForm";
import { WeightChart } from "@/components/WeightChart";
import { TabNav, type Tab } from "@/components/TabNav";
import { compressImage } from "@/lib/image";
import {
  calcTotals,
  formatDateKey,
  localMealStorage,
  shiftDateKey,
  toDateKey,
} from "@/lib/storage";
import {
  getActivityLog,
  getEnergyBalance,
  getProfile,
  getWeightLog,
  logActivity,
  logWeight,
  weightTrend,
  type ActivityLog,
  type Profile,
  type WeightLog,
} from "@/lib/profile";
import type { AnalyzeResult, MealEntry } from "@/lib/types";

// Three.js laddas bara när KROPP-fliken används
const BodyViz = dynamic(
  () => import("@/components/BodyViz").then((m) => m.BodyViz),
  {
    ssr: false,
    loading: () => (
      <p className="border-t border-line py-10 text-center text-sm text-muted">
        Laddar visualisering …
      </p>
    ),
  }
);

type View = "home" | "analyzing" | "result" | "manual";

export default function Home() {
  const [dateKey, setDateKey] = useState(() => toDateKey(new Date()));
  const [entries, setEntries] = useState<MealEntry[]>([]);
  const [view, setView] = useState<View>("home");
  const [tab, setTab] = useState<Tab>("idag");
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const cameraRef = useRef<CameraCaptureHandle>(null);

  // Profil & loggar (läses efter mount – localStorage finns inte vid SSR)
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [weightLog, setWeightLog] = useState<WeightLog>({});
  const [activityLog, setActivityLog] = useState<ActivityLog>({});

  const todayKey = toDateKey(new Date());
  const isToday = dateKey === todayKey;
  const totals = useMemo(() => calcTotals(entries), [entries]);

  useEffect(() => {
    setEntries(localMealStorage.getEntries(dateKey));
  }, [dateKey]);

  useEffect(() => {
    setProfile(getProfile());
    setWeightLog(getWeightLog());
    setActivityLog(getActivityLog());
    setProfileLoaded(true);
  }, []);

  // Energibalans för kroppsvisualiseringen – räknas om när loggarna ändras
  const balance = useMemo(() => {
    if (!profile) return { avgBalance: 0, daysWithData: 0 };
    return getEnergyBalance(profile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, entries, activityLog]);

  const trend = useMemo(() => weightTrend(weightLog), [weightLog]);

  function addEntry(entry: MealEntry) {
    // Nya poster loggas alltid på dagens datum.
    const key = todayKey;
    const updated = localMealStorage.addEntry(key, entry);
    if (dateKey === key) setEntries(updated);
    else setDateKey(key);
    setView("home");
    setResult(null);
    setImagePreview(null);
  }

  function deleteEntry(id: string) {
    setEntries(localMealStorage.removeEntry(dateKey, id));
  }

  async function analyzePhoto(file: File) {
    setError(null);
    setView("analyzing");
    setImagePreview(URL.createObjectURL(file));
    try {
      const { base64, mediaType } = await compressImage(file);
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64, mediaType }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || "Analysen misslyckades. Försök igen.");
      }
      setResult(data as AnalyzeResult);
      setView("result");
    } catch (err) {
      setImagePreview(null);
      setError(err instanceof Error ? err.message : "Något gick fel. Försök igen.");
      setView("home");
    }
  }

  // Vänta med rendering tills vi vet om onboarding behövs (undviker blink)
  if (!profileLoaded) {
    return <main className="min-h-dvh bg-paper" />;
  }

  if (!profile?.onboarding_complete) {
    return <Onboarding onComplete={setProfile} />;
  }

  const todaysActivity = activityLog[todayKey];

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-36 pt-5">
      {/* Datumväljare – delas av alla flikar */}
      <header className="mb-5 flex items-center justify-between border-b border-line pb-4">
        <button
          onClick={() => setDateKey(shiftDateKey(dateKey, -1))}
          aria-label="Föregående dag"
          className="flex h-10 w-10 items-center justify-center text-ink transition-colors hover:text-rust"
        >
          ←
        </button>
        <div className="text-center">
          <h1 className="font-display text-base tracking-[0.3em]">KCALSCAN</h1>
          <p className="text-sm capitalize text-muted">{formatDateKey(dateKey)}</p>
        </div>
        <button
          onClick={() => setDateKey(shiftDateKey(dateKey, 1))}
          disabled={isToday}
          aria-label="Nästa dag"
          className="flex h-10 w-10 items-center justify-center text-ink transition-colors hover:text-rust disabled:opacity-20"
        >
          →
        </button>
      </header>

      {/* ============ IDAG ============ */}
      {tab === "idag" && (
        <>
          <DaySummary
            totals={totals}
            goalCalories={profile.goal_calories}
            activeCalories={
              isToday ? todaysActivity?.active_calories_burned ?? 0 : activityLog[dateKey]?.active_calories_burned ?? 0
            }
          />

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="frame mt-5 border-l-4 border-l-rust bg-white/60 p-4 text-sm"
              >
                <p>{error}</p>
                <div className="mt-2 flex gap-4">
                  <button
                    onClick={() => {
                      setError(null);
                      cameraRef.current?.open();
                    }}
                    className="font-semibold text-rust underline underline-offset-2"
                  >
                    Försök igen
                  </button>
                  <button
                    onClick={() => {
                      setError(null);
                      setView("manual");
                    }}
                    className="font-semibold text-rust underline underline-offset-2"
                  >
                    Lägg till manuellt istället
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-6 space-y-4">
            <AnimatePresence mode="wait">
              {view === "home" && (
                <motion.div
                  key="home"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-3"
                >
                  {isToday && (
                    <>
                      <CameraCapture ref={cameraRef} onSelect={analyzePhoto} />
                      <button
                        onClick={() => setView("manual")}
                        className="w-full rounded-[2px] border border-ink py-3 font-semibold transition-colors hover:bg-ink/5 active:bg-ink/10"
                      >
                        + Lägg till manuellt
                      </button>
                      <ActivityScan
                        todaysActivity={todaysActivity}
                        onSave={(entry) => setActivityLog(logActivity(todayKey, entry))}
                      />
                    </>
                  )}
                </motion.div>
              )}

              {view === "analyzing" && (
                <motion.div
                  key="analyzing"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="frame-heavy overflow-hidden bg-white/60"
                >
                  {imagePreview && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imagePreview}
                      alt=""
                      className="h-44 w-full border-b-2 border-ink object-cover"
                    />
                  )}
                  <div className="flex flex-col items-center gap-1 px-4 py-8">
                    <motion.p
                      className="text-sm font-bold uppercase tracking-[0.25em]"
                      animate={{ opacity: [1, 0.35, 1] }}
                      transition={{ repeat: Infinity, duration: 1.6 }}
                    >
                      Analyserar måltid …
                    </motion.p>
                    <p className="text-xs text-muted">Uppskattar kalorier och makros</p>
                  </div>
                </motion.div>
              )}

              {view === "result" && result && (
                <AnalyzeResultCard
                  key="result"
                  result={result}
                  imagePreview={imagePreview}
                  onSave={addEntry}
                  onDiscard={() => {
                    setView("home");
                    setResult(null);
                    setImagePreview(null);
                  }}
                />
              )}

              {view === "manual" && (
                <ManualEntry key="manual" onSave={addEntry} onCancel={() => setView("home")} />
              )}
            </AnimatePresence>

            <section>
              <h2 className="mb-1 mt-8 text-[11px] font-bold uppercase tracking-[0.25em] text-muted">
                {isToday ? "Dagens logg" : `Logg ${formatDateKey(dateKey)}`}
              </h2>
              <LogList entries={entries} onDelete={deleteEntry} />
            </section>
          </div>
        </>
      )}

      {/* ============ KROPP ============ */}
      {tab === "kropp" && (
        <BodyViz
          profile={profile}
          avgBalance={balance.avgBalance}
          daysWithData={balance.daysWithData}
          trend={trend}
        />
      )}

      {/* ============ VIKT ============ */}
      {tab === "vikt" && (
        <div className="space-y-4">
          <WeightForm
            dateKey={dateKey}
            currentValue={weightLog[dateKey]}
            onSave={(kg) => {
              setWeightLog(logWeight(dateKey, kg));
              setProfile(getProfile());
            }}
          />
          <section>
            <h2 className="mb-2 text-[11px] font-bold uppercase tracking-[0.25em] text-muted">
              Viktkurva
            </h2>
            <WeightChart log={weightLog} />
          </section>
        </div>
      )}

      {tab === "idag" && view === "home" && isToday && (
        <Fab onCamera={() => cameraRef.current?.open()} onManual={() => setView("manual")} />
      )}

      <TabNav tab={tab} onChange={setTab} />
    </main>
  );
}
