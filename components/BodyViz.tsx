"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { calcBMI, type Profile, type Trend } from "@/lib/profile";

const INK = 0x1c1b18;
const RUST = 0xb5502e;

/** Max visuell avvikelse från baseline-proportioner: ±15 %. */
const MAX_DELTA = 0.15;

function wirePart(
  geo: THREE.BufferGeometry,
  color: number,
  opacity = 0.85
): THREE.LineSegments {
  const wire = new THREE.WireframeGeometry(geo);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  return new THREE.LineSegments(wire, mat);
}

/**
 * Beräknar målskalan för bålen utifrån 7-dagars energibalans.
 * Hård gräns: figuren får aldrig representera ett BMI under hälsosam
 * range (18.5) – då stannar den på baseline och en varningsrad visas.
 */
export function computeBodyScale(profile: Profile, avgBalance: number) {
  const bmi = calcBMI(profile.weight_kg, profile.height_cm);
  let scale = 1 + Math.max(-1, Math.min(1, avgBalance / 1000)) * MAX_DELTA;
  let clampedLow = false;
  if (bmi <= 18.5 && scale < 1) {
    scale = 1;
    clampedLow = true;
  }
  return { scale, bmi, clampedLow };
}

const TREND_ARROW: Record<Trend, string> = { up: "↑", down: "↓", stable: "→" };
const TREND_LABEL: Record<Trend, string> = {
  up: "uppåt",
  down: "nedåt",
  stable: "stabil",
};

export function BodyViz({
  profile,
  avgBalance,
  daysWithData,
  trend,
}: {
  profile: Profile;
  avgBalance: number;
  daysWithData: number;
  trend: Trend;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const targetScaleRef = useRef(1);

  const { scale, bmi, clampedLow } = computeBodyScale(profile, avgBalance);
  targetScaleRef.current = scale;

  const showLowIntakeNote =
    clampedLow || (daysWithData >= 3 && avgBalance < -600);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
    camera.position.set(0, 1.7, 6.5);
    camera.lookAt(0, 1.55, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.touchAction = "pan-y";
    container.appendChild(renderer.domElement);

    // ----- Figur: låg-poly wireframe, som en teknisk ritning -----
    const figure = new THREE.Group();

    const head = wirePart(new THREE.SphereGeometry(0.34, 8, 6), INK);
    head.position.y = 3.05;

    const neck = wirePart(new THREE.CylinderGeometry(0.09, 0.11, 0.22, 8, 1), INK);
    neck.position.y = 2.78;

    // Bål + midja i rost – det är den här delen vars volym följer energibalansen
    const torsoGroup = new THREE.Group();
    const torso = wirePart(new THREE.CylinderGeometry(0.42, 0.3, 1.15, 8, 3), RUST);
    torso.position.y = 2.1;
    const waist = wirePart(new THREE.CylinderGeometry(0.3, 0.36, 0.5, 8, 2), RUST);
    waist.position.y = 1.28;
    torsoGroup.add(torso, waist);

    const armGeo = new THREE.CylinderGeometry(0.08, 0.07, 1.3, 6, 3);
    const leftArm = wirePart(armGeo, INK);
    leftArm.position.set(-0.58, 2.0, 0);
    leftArm.rotation.z = 0.12;
    const rightArm = wirePart(armGeo, INK);
    rightArm.position.set(0.58, 2.0, 0);
    rightArm.rotation.z = -0.12;

    const legGeo = new THREE.CylinderGeometry(0.13, 0.09, 1.6, 6, 3);
    const leftLeg = wirePart(legGeo, INK);
    leftLeg.position.set(-0.19, 0.55, 0);
    const rightLeg = wirePart(legGeo, INK);
    rightLeg.position.set(0.19, 0.55, 0);

    figure.add(head, neck, torsoGroup, leftArm, rightArm, leftLeg, rightLeg);

    // Basring under fötterna, som skalstrecket på en ritning
    const base = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.CircleGeometry(1.05, 48)),
      new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.3 })
    );
    base.rotation.x = -Math.PI / 2;
    base.position.y = -0.28;

    scene.add(figure, base);

    // ----- Rotation: långsam auto-rotate + manuell dragning -----
    let dragging = false;
    let lastX = 0;
    const el = renderer.domElement;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      figure.rotation.y += (e.clientX - lastX) * 0.01;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);

    // ----- Storlek / responsivitet -----
    const resize = () => {
      const w = container.clientWidth;
      const h = 380;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    // ----- Loop: mjuk lerp av bålskalan (~1–2 s), inget hoppigt -----
    let raf = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.1);
      if (!dragging) figure.rotation.y += 0.0045;

      const target = targetScaleRef.current;
      const k = 1 - Math.exp(-dt * 2.5);
      torsoGroup.scale.x += (target - torsoGroup.scale.x) * k;
      torsoGroup.scale.z = torsoGroup.scale.x;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      scene.traverse((obj) => {
        if (obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
          (obj.material as THREE.Material).dispose();
        }
      });
      renderer.dispose();
      container.removeChild(el);
    };
  }, []);

  return (
    <section aria-label="Kroppsvisualisering">
      <div className="frame bg-white/60">
        <div ref={containerRef} className="w-full cursor-grab active:cursor-grabbing" />
        <p className="border-t border-line px-4 py-2 text-center text-[10px] uppercase tracking-widest text-muted">
          Dra för att rotera
        </p>
      </div>

      {/* Saklig statusrad: BMI + 7-dagars trend */}
      <div className="mt-3 border-b border-t border-line">
        <div className="flex items-baseline justify-between py-2.5 text-sm">
          <span className="font-medium">BMI</span>
          <span className="font-semibold tabular-nums">{bmi.toFixed(1)}</span>
        </div>
        <div className="flex items-baseline justify-between border-t border-line py-2.5 text-sm">
          <span className="font-medium">7-dagars trend</span>
          <span className="font-semibold">
            {TREND_ARROW[trend]} {TREND_LABEL[trend]}
          </span>
        </div>
        <div className="flex items-baseline justify-between border-t border-line py-2.5 text-sm">
          <span className="font-medium">Energibalans, snitt</span>
          <span className="font-semibold tabular-nums">
            {daysWithData > 0
              ? `${avgBalance > 0 ? "+" : ""}${Math.round(avgBalance)} kcal/dag`
              : "—"}
          </span>
        </div>
      </div>
      {daysWithData > 0 && (
        <p className="mt-1.5 text-[10px] uppercase tracking-widest text-muted">
          Baserat på {daysWithData} {daysWithData === 1 ? "loggad dag" : "loggade dagar"}
        </p>
      )}

      {showLowIntakeNote && (
        <div className="frame mt-3 border-l-4 border-l-rust bg-white/60 p-3.5 text-sm">
          Din logg visar lågt intag – överväg att äta mer. Visualiseringen stannar
          vid en hälsosam nedre gräns.
        </div>
      )}
    </section>
  );
}
