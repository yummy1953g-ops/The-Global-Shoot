import React from 'react';
import { GAME_ART_ASSETS } from '../game/assetIcons';
import type { EliteWaveAlert } from '../game/types';

interface EliteWaveOverlayProps {
  eliteWave: EliteWaveAlert | null;
}

export const EliteWaveOverlay: React.FC<EliteWaveOverlayProps> = ({ eliteWave }) => {
  if (!eliteWave) return null;

  const pct = Math.max(0, Math.min(100, Math.round(eliteWave.progressRatio * 100)));

  return (
    <div
      key={eliteWave.id}
      data-testid="elite-wave-banner"
      aria-live="assertive"
      className="fixed inset-0 z-20 pointer-events-none overflow-hidden flex flex-col items-center"
    >
      {/* Brief anime shock-flash border frame on wave entry */}
      <div
        className="fixed inset-0 animate-shock-flash"
        style={{
          boxShadow: `inset 0 0 110px ${eliteWave.accentHex}, inset 0 0 36px #fde047`,
        }}
      />

      {/* Full-width manga speed-line diagonal disruption bar across upper viewport */}
      <div className="w-[106%] mt-16 sm:mt-20 -rotate-2 animate-anime-cutin">
        <div
          className="relative mx-auto max-w-2xl border-y-4 border-[#fde047] bg-[#0b1120]/96 px-5 py-3 sm:px-8 sm:py-4"
          style={{
            clipPath: 'polygon(3% 0%, 100% 0%, 97% 100%, 0% 100%)',
            boxShadow: `10px 10px 0 #060911, 0 0 28px ${eliteWave.accentHex}66`,
            backgroundImage:
              'repeating-linear-gradient(-28deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 10px, transparent 10px, transparent 22px)',
          }}
        >
          {/* Top crimson-gold manga warning strip */}
          <div className="flex items-center justify-between gap-3 mb-1">
            <div className="flex items-center gap-2">
              <span
                className="px-2 py-0.5 text-[10px] sm:text-xs font-black uppercase tracking-widest text-[#070b14] skew-x-[-10deg]"
                style={{ backgroundColor: '#fde047' }}
              >
                エリート覚醒 // ELITE ANIME WAVE
              </span>
              <span className="hidden sm:inline text-[11px] font-extrabold uppercase tracking-widest text-[#fda4af]">
                + {eliteWave.escortCount} Escort Vanguards
              </span>
            </div>
            <img
              src={GAME_ART_ASSETS.flame}
              alt=""
              className="w-6 h-6 object-contain shrink-0"
            />
          </div>

          {/* Main Anime-Font Headline */}
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div
                data-testid="hud-elite-callout"
                className="font-anime text-xl sm:text-3xl md:text-4xl font-black italic uppercase leading-none text-[#ffffff] truncate"
              >
                {eliteWave.championName}
              </div>
              <div className="mt-1 flex items-center gap-2 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#bae6fd]">
                <span
                  className="inline-block w-2.5 h-2.5 rotate-45 shrink-0"
                  style={{ backgroundColor: eliteWave.accentHex }}
                />
                <span>{eliteWave.familyLabel}</span>
                <span className="text-[#fde047]">· Cel Aura Active</span>
              </div>
            </div>

            <img
              src={GAME_ART_ASSETS.star}
              alt=""
              className="w-9 h-9 sm:w-11 sm:h-11 object-contain shrink-0 drop-shadow-[0_2px_6px_rgba(250,204,21,0.7)]"
            />
          </div>

          {/* Sharp cel countdown bar */}
          <div className="mt-2.5 h-1.5 w-full bg-[#1e293b] overflow-hidden">
            <div
              className="h-full transition-[width] duration-100"
              style={{ width: `${pct}%`, backgroundColor: eliteWave.accentHex }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
