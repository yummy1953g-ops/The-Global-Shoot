import React, { useCallback, useRef, useState } from 'react';
import { mapScreenJoystickToIso } from '../game/rules';

interface MobileControlsProps {
  dashCooldownRatio: number;
  hasNearbyInteract: boolean;
  onMove: (worldX: number, worldZ: number) => void;
  onDash: () => void;
  onInteract: () => void;
}

const MAX_RADIUS = 42;

export const MobileControls: React.FC<MobileControlsProps> = ({
  dashCooldownRatio,
  hasNearbyInteract,
  onMove,
  onDash,
  onInteract,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const updateStick = useCallback(
    (clientX: number, clientY: number) => {
      const pad = padRef.current;
      if (!pad) return;
      const rect = pad.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > MAX_RADIUS) {
        dx = (dx / dist) * MAX_RADIUS;
        dy = (dy / dist) * MAX_RADIUS;
      }
      setKnob({ x: dx, y: dy });
      const iso = mapScreenJoystickToIso(dx / MAX_RADIUS, dy / MAX_RADIUS);
      onMove(iso.x, iso.z);
    },
    [onMove],
  );

  const releaseStick = useCallback(() => {
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  }, [onMove]);

  const dashReady = dashCooldownRatio <= 0.02;

  return (
    <div
      data-testid="mobile-controls"
      className="fixed inset-x-0 bottom-4 z-20 px-4 flex items-end justify-between pointer-events-none"
    >
      {/* Left Virtual Analog Joystick */}
      <div
        ref={padRef}
        role="application"
        aria-label="Virtual movement joystick"
        data-testid="mobile-joystick"
        onPointerDown={(e) => {
          e.preventDefault();
          pointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          setActive(true);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current === e.pointerId) {
            releaseStick();
          }
        }}
        onPointerCancel={releaseStick}
        style={{ touchAction: 'none' }}
        className={`pointer-events-auto relative w-28 h-28 rounded-full border-2 flex items-center justify-center transition-colors ${
          active
            ? 'bg-[#0d192b]/88 border-[#38bdf8]'
            : 'bg-[#0d192b]/72 border-[#7dd3fc]/40'
        }`}
      >
        {/* Crosshair ring */}
        <div className="absolute inset-4 rounded-full border border-[#7dd3fc]/20 pointer-events-none" />
        {/* Thumb knob */}
        <div
          className="w-11 h-11 rounded-full bg-[#38bdf8] border-2 border-[#f8fafc] shadow-lg pointer-events-none"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* Right Action Buttons: Interact + Dash */}
      <div className="flex items-end gap-3 pointer-events-auto">
        <button
          type="button"
          data-testid="mobile-interact-btn"
          aria-label="Interact with nearby object"
          onPointerDown={(e) => {
            e.preventDefault();
            onInteract();
          }}
          style={{ touchAction: 'none' }}
          className={`w-14 h-14 rounded-full border-2 font-black text-[11px] uppercase tracking-wider flex flex-col items-center justify-center shadow-lg cursor-pointer transition-colors ${
            hasNearbyInteract
              ? 'bg-[#fde047] border-[#ffffff] text-[#0f172a]'
              : 'bg-[#0d192b]/78 border-[#7dd3fc]/35 text-[#93c5fd]'
          }`}
        >
          <span>Use</span>
          <span className="text-[9px] opacity-80">[E]</span>
        </button>

        <button
          type="button"
          data-testid="mobile-dash-btn"
          aria-label="Dash"
          onPointerDown={(e) => {
            e.preventDefault();
            onDash();
          }}
          style={{ touchAction: 'none' }}
          className={`w-16 h-16 rounded-full border-2 font-black text-xs uppercase tracking-wider flex flex-col items-center justify-center shadow-xl cursor-pointer transition-colors ${
            dashReady
              ? 'bg-[#f59e0b] border-[#fef08a] text-[#0f172a]'
              : 'bg-[#162742]/88 border-[#475569] text-[#94a3b8]'
          }`}
        >
          <span>Dash</span>
          <span className="text-[10px] tabular-nums">
            {dashReady ? 'GO' : `${(dashCooldownRatio * 2).toFixed(1)}s`}
          </span>
        </button>
      </div>
    </div>
  );
};
