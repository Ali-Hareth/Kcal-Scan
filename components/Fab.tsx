"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export function Fab({
  onCamera,
  onManual,
}: {
  onCamera: () => void;
  onManual: () => void;
}) {
  const [open, setOpen] = useState(false);

  const items = [
    { label: "Skanna måltid", action: onCamera },
    { label: "Skriv manuellt", action: onManual },
  ];

  return (
    <div className="fixed bottom-20 right-5 z-50 flex flex-col items-end gap-2">
      <AnimatePresence>
        {open &&
          items.map((item) => (
            <motion.button
              key={item.label}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.15 }}
              onClick={() => {
                setOpen(false);
                item.action();
              }}
              className="frame bg-paper px-4 py-2.5 text-sm font-semibold uppercase tracking-wide"
            >
              {item.label}
            </motion.button>
          ))}
      </AnimatePresence>

      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Lägg till"
        className="flex h-12 w-12 items-center justify-center rounded-[2px] bg-ink text-paper"
      >
        <motion.span
          animate={{ rotate: open ? 45 : 0 }}
          transition={{ duration: 0.15 }}
          className="block text-2xl leading-none"
        >
          +
        </motion.span>
      </button>
    </div>
  );
}
