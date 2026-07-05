"use client";

export type Tab = "idag" | "kropp" | "vikt";

const TABS: { id: Tab; label: string }[] = [
  { id: "idag", label: "Idag" },
  { id: "kropp", label: "Kropp" },
  { id: "vikt", label: "Vikt" },
];

export function TabNav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper"
      aria-label="Huvudnavigering"
    >
      <div className="mx-auto flex max-w-md">
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <button
              key={t.id}
              onClick={() => onChange(t.id)}
              aria-current={active ? "page" : undefined}
              className={`relative flex-1 pb-4 pt-3 text-xs font-bold uppercase tracking-[0.25em] transition-colors ${
                active ? "text-rust" : "text-muted hover:text-ink"
              }`}
            >
              {active && <span className="absolute inset-x-6 top-0 h-0.5 bg-rust" />}
              {t.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
