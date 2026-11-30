import React from 'react';
import { GAME_ART_ASSETS, getStageThumbnailPath } from '../game/assetIcons';
import { ENEMY_CATALOG } from '../game/enemyCatalog';
import { WINTER_LEVELS } from '../game/levelCatalog';
import type { HudSnapshot } from '../game/types';

interface TitleScreenProps {
  hud: HudSnapshot;
  selectedLevel: number;
  onSelectLevel: (idx: number) => void;
  onStart: (levelIdx: number) => void;
  onOpenBestiary: () => void;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hud,
  selectedLevel,
  onSelectLevel,
  onStart,
  onOpenBestiary,
  onToggleMute,
}) => {
  const activeLvl = WINTER_LEVELS[selectedLevel] ?? WINTER_LEVELS[0];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-5 md:p-8 pointer-events-none">
      {/* Top-right sound button */}
      <div className="flex justify-end items-center">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
          className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0d192b]/88 border border-[#7dd3fc]/35 text-[#e0f2fe] text-xs font-bold tracking-wider uppercase hover:bg-[#162742] transition-colors cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
            {hud.muted ? (
              <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.796 8.796 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z" />
            ) : (
              <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
            )}
          </svg>
          <span>{hud.muted ? 'Muted [M]' : 'Audio On [M]'}</span>
        </button>
      </div>

      {/* Left-third Title Lockup & Stage Selector leaving right/center Snowman clear */}
      <div className="max-w-md pointer-events-auto bg-[#0c1728]/92 border border-[#93c5fd]/35 rounded-2xl p-5 shadow-2xl">
        {/* Blended User Asset Emblem + Crisp Title Sub-banner */}
        <h1 className="sr-only">Frostbound: Snowman Survivor</h1>
        <div className="relative mb-3 rounded-xl overflow-hidden border border-[#7dd3fc]/35 bg-[#101e36]">
          <img
            src={GAME_ART_ASSETS.titleVignette}
            alt="Snow Man Survivor — Survive, Upgrade, Conquer!"
            className="w-full h-36 sm:h-40 object-cover object-top block scale-[1.03]"
          />
          <div className="px-3 py-1.5 bg-[#0a1526]/95 border-t border-[#7dd3fc]/25 flex items-center justify-between text-[11px] font-black uppercase tracking-wider">
            <span className="text-[#bae6fd]">FROSTBOUND EDITION</span>
            <span className="text-[#fde68a] tabular-nums">{ENEMY_CATALOG.length} FOES · 5 ANIME CLANS</span>
          </div>
        </div>

        {/* Winter Level Progression Selector with Extracted Stage Thumbnails */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#93c5fd] mb-1.5">
            <span>Winter Stage Progression</span>
            <span className="tabular-nums text-[#fde68a]">Best: {hud.bestScore.toLocaleString()}</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5 mb-2">
            {WINTER_LEVELS.map((lvl) => {
              const locked = lvl.index > hud.highestUnlockedLevel;
              const active = lvl.index === selectedLevel;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  disabled={locked}
                  onClick={() => onSelectLevel(lvl.index)}
                  aria-label={`Stage ${lvl.index + 1}: ${lvl.name}${locked ? ' (Locked)' : ''}`}
                  className={`py-2 rounded-lg text-xs font-extrabold border transition-colors tabular-nums cursor-pointer disabled:cursor-not-allowed ${
                    active
                      ? 'bg-[#38bdf8] text-[#082032] border-[#e0f2fe]'
                      : locked
                        ? 'bg-[#101e33]/60 text-[#475569] border-[#334155]/50'
                        : 'bg-[#162742] text-[#e0f2fe] border-[#7dd3fc]/30 hover:bg-[#1e3558]'
                  }`}
                >
                  {locked ? `🔒 ${lvl.index + 1}` : `Lv.${lvl.index + 1}`}
                </button>
              );
            })}
          </div>
          <div className="p-2.5 rounded-lg bg-[#122238] border border-[#7dd3fc]/25 flex items-center gap-3">
            <img
              src={getStageThumbnailPath(selectedLevel)}
              alt={activeLvl.name}
              className="w-16 h-12 rounded-md border border-[#7dd3fc]/40 object-cover shrink-0"
            />
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#f8fafc] truncate">{activeLvl.name}</div>
              <div className="text-xs text-[#94a3b8] mt-0.5 leading-snug">{activeLvl.subtitle}</div>
            </div>
          </div>
        </div>

        {/* <= 3 Primary Menu Actions */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart(selectedLevel);
            }}
            className="flex-1 py-3 px-5 rounded-xl bg-[#f59e0b] hover:bg-[#fbbf24] text-[#0f172a] font-black text-base tracking-wide uppercase shadow-lg transition-colors cursor-pointer"
          >
            Play Stage {selectedLevel + 1}
          </button>
          <button
            type="button"
            onClick={onOpenBestiary}
            className="py-3 px-4 rounded-xl bg-[#162742] hover:bg-[#1f3659] text-[#e0f2fe] border border-[#7dd3fc]/35 font-bold text-sm tracking-wide cursor-pointer transition-colors tabular-nums"
          >
            Bestiary ({hud.uniqueEnemiesSeen}/{ENEMY_CATALOG.length})
          </button>
        </div>
      </div>

      {/* Single flat borderless control hint line */}
      <div className="flex justify-center">
        <div className="px-4 py-1.5 rounded-lg bg-[#0c1728]/85 border border-[#7dd3fc]/25 text-center text-xs font-semibold tracking-wider text-[#e2e8f0]">
          WASD / Arrows Move · Space Dash · E Interact with Braziers, Boulders &amp; Shrines · Tab Workshop · Esc Pause
        </div>
      </div>
    </div>
  );
};
