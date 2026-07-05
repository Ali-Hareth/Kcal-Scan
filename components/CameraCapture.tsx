"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";

export interface CameraCaptureHandle {
  open: () => void;
}

/* Hörnmarkörer som på en streckkodsskanner/sökare */
function CornerMarks() {
  const base = "pointer-events-none absolute h-5 w-5 border-rust";
  return (
    <>
      <span className={`${base} left-2 top-2 border-l-2 border-t-2`} />
      <span className={`${base} right-2 top-2 border-r-2 border-t-2`} />
      <span className={`${base} bottom-2 left-2 border-b-2 border-l-2`} />
      <span className={`${base} bottom-2 right-2 border-b-2 border-r-2`} />
    </>
  );
}

export const CameraCapture = forwardRef<
  CameraCaptureHandle,
  { onSelect: (file: File) => void; disabled?: boolean }
>(function CameraCapture({ onSelect, disabled }, ref) {
  const inputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    open: () => inputRef.current?.click(),
  }));

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onSelect(file);
          e.target.value = "";
        }}
      />
      <button
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className="frame relative flex w-full flex-col items-center gap-1.5 bg-white/60 py-9 transition-colors hover:border-ink active:bg-white disabled:opacity-50"
      >
        <CornerMarks />
        <span className="font-display text-xl tracking-wide">SKANNA MÅLTID</span>
        <span className="text-sm text-muted">Fota maten – AI:n räknar kalorier & makros</span>
      </button>
    </>
  );
});
