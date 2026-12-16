'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { planets } from '@/data/portfolio';
import { pilot } from '@/lib/pilot';

const TRAVEL = 40;
const DEAD_ZONE = 0.15;

const withDeadZone = (value: number) =>
  Math.abs(value) < DEAD_ZONE ? 0 : (value - Math.sign(value) * DEAD_ZONE) / (1 - DEAD_ZONE);

/** Joystick and enter button, shown only on devices whose main pointer is a finger. */
export default function TouchControls({ onSelectPlanet }: { onSelectPlanet: (id: string) => void }) {
  const base = useRef<HTMLDivElement>(null);
  const finger = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [nearId, setNearId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNearId(pilot.inRange), 150);
    return () => {
      clearInterval(timer);
      pilot.throttle = pilot.steer = 0;
    };
  }, []);

  const move = (e: PointerEvent) => {
    if (finger.current !== e.pointerId || !base.current) return;
    const box = base.current.getBoundingClientRect();
    const dx = e.clientX - (box.left + box.width / 2);
    const dy = e.clientY - (box.top + box.height / 2);
    const reach = Math.max(Math.hypot(dx, dy) / TRAVEL, 1);
    const x = dx / reach;
    const y = dy / reach;
    setKnob({ x, y });
    pilot.throttle = withDeadZone(-y / TRAVEL);
    pilot.steer = withDeadZone(-x / TRAVEL);
  };

  const release = (e: PointerEvent) => {
    if (finger.current !== e.pointerId) return;
    finger.current = null;
    setKnob({ x: 0, y: 0 });
    pilot.throttle = pilot.steer = 0;
  };

  const near = planets.find((planet) => planet.id === nearId);

  return (
    <div className="hidden pointer-coarse:block">
      <div
        ref={base}
        role="application"
        aria-label="Joystick. Drag up to fly forward, down to reverse, left or right to turn."
        onPointerDown={(e) => {
          if (finger.current !== null) return;
          finger.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onContextMenu={(e) => e.preventDefault()}
        className="fixed bottom-6 left-5 z-40 flex size-32 touch-none select-none items-center justify-center rounded-full border border-cyan-400/50 bg-cyan-950/30"
      >
        <div
          className="size-14 rounded-full border border-cyan-200/70 bg-cyan-400/40"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {near && (
        <button
          onClick={() => onSelectPlanet(near.id)}
          className="fixed bottom-28 right-4 z-40 max-w-[46vw] touch-manipulation rounded-lg border border-cyan-300/70 bg-[#03202c]/90 px-4 py-3 text-left text-sm font-semibold leading-tight text-white active:bg-cyan-800"
        >
          Enter {near.name}
        </button>
      )}
    </div>
  );
}
