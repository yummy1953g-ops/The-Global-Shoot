import React from 'react';
import { GAME_ART_ASSETS } from '../game/assetIcons';
import { ENEMY_CATALOG } from '../game/enemyCatalog';
import { WINTER_LEVELS } from '../game/levelCatalog';
import type { HudSnapshot } from '../game/types';

interface StatusModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: (levelIdx: number) => void;
  onReturnTitle: () => void;
  onOpenWorkshop: () => void;
  onOpenBestiary: () => void;
}

export const StatusModal: React.FC<StatusModalProps> = ({
  hud,
  onResume,
  onRestart,
  onReturnTitle,
  onOpenWorkshop,
  onOpenBestiary,
}) => {
  if (hud.phase === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d18]/72 p-4">
        <div className="w-full max-w-md bg-[#0d192b] border-2 border-[#7dd3fc]/45 rounded-2xl p-6 shadow-2xl text-center">
          <img
            src={GAME_ART_ASSETS.heroPortrait}
            alt="Snowman Hero"
            className="w-16 h-16 rounded-full border-2 border-[#38bdf8] mx-auto mb-3 shadow-lg"
          />
          <div className="text-xs font-black uppercase tracking-widest text-[#93c5fd] mb-1">
            Simulation Paused
          </div>
          <h2 className="text-2xl font-black text-[#f8fafc] mb-5">{hud.levelName}</h2>

          <div className="grid grid-cols-3 gap-2 mb-5">
            <div className="p-2.5 rounded-xl bg-[#13233c]">
              <div className="text-[10px] font-bold uppercase text-[#93c5fd]">Score</div>
              <div className="text-base font-black text-[#ffffff] tabular-nums">{hud.score.toLocaleString()}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#13233c]">
              <div className="text-[10px] font-bold uppercase text-[#93c5fd]">Max Combo</div>
              <div className="text-base font-black text-[#fde047] tabular-nums">{hud.maxComboRun}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#13233c]">
              <div className="text-[10px] font-bold uppercase text-[#93c5fd]">Foes Met</div>
              <div className="text-base font-black text-[#a5f3fc] tabular-nums">{hud.uniqueEnemiesSeen}/{ENEMY_CATALOG.length}</div>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 rounded-xl bg-[#f59e0b] hover:bg-[#fbbf24] text-[#0f172a] font-black text-sm uppercase tracking-wider cursor-pointer"
            >
              Resume [Esc]
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onOpenWorkshop}
                className="py-2.5 rounded-xl bg-[#162742] hover:bg-[#1f3659] border border-[#fde047]/40 text-[#fde047] font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                Prop Workshop
              </button>
              <button
                type="button"
                onClick={onOpenBestiary}
                className="py-2.5 rounded-xl bg-[#162742] hover:bg-[#1f3659] border border-[#7dd3fc]/35 text-[#e0f2fe] font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                Bestiary ({ENEMY_CATALOG.length})
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onRestart(hud.levelIndex)}
                className="py-2.5 rounded-xl bg-[#111f35] hover:bg-[#1a2e4d] border border-[#334155] text-[#cbd5e1] font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                Restart Stage
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="py-2.5 rounded-xl bg-[#111f35] hover:bg-[#1a2e4d] border border-[#334155] text-[#cbd5e1] font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                Title Screen
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase === 'gameover') {
    const isVictory = hud.outcome === 'victory';
    const hasNextLevel = isVictory && hud.levelIndex < WINTER_LEVELS.length - 1;
    const nextIdx = hasNextLevel ? hud.levelIndex + 1 : hud.levelIndex;

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d18]/78 p-4">
        <div
          className={`w-full max-w-md bg-[#0d192b] border-2 rounded-2xl p-6 shadow-2xl text-center ${
            isVictory ? 'border-[#fde047]' : 'border-[#fb7185]/70'
          }`}
        >
          <img
            src={isVictory ? GAME_ART_ASSETS.heroVictory : GAME_ART_ASSETS.heroPortrait}
            alt={isVictory ? 'Victorious Snowman' : 'Snowman Hero'}
            className={`mx-auto mb-3 object-cover border-2 shadow-lg ${
              isVictory
                ? 'w-24 h-24 rounded-2xl border-[#fde047]'
                : 'w-16 h-16 rounded-full border-[#fb7185]'
            }`}
          />
          <div
            className={`text-xs font-black uppercase tracking-widest mb-1 ${
              isVictory ? 'text-[#fde047]' : 'text-[#fda4af]'
            }`}
          >
            {isVictory ? 'Winter Stage Cleared!' : 'Snowman Melted'}
          </div>
          <h2 className="text-3xl font-black text-[#f8fafc] mb-5">
            {isVictory ? 'Victory in the Snow' : 'Run Complete'}
          </h2>

          <div className="grid grid-cols-3 gap-2.5 mb-5">
            <div className="p-3 rounded-xl bg-[#13233c]">
              <div className="text-[10px] font-bold uppercase text-[#93c5fd]">Final Score</div>
              <div className="text-lg font-black text-[#ffffff] tabular-nums">{hud.score.toLocaleString()}</div>
              <div className="text-[10px] text-[#fde68a] tabular-nums">Best {hud.bestScore.toLocaleString()}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#13233c]">
              <div className="text-[10px] font-bold uppercase text-[#93c5fd]">Max Combo</div>
              <div className="text-lg font-black text-[#fb923c] tabular-nums">{hud.maxComboRun}</div>
              <div className="text-[10px] text-[#cbd5e1] tabular-nums">{hud.kills} Defeated</div>
            </div>
            <div className="p-3 rounded-xl bg-[#13233c]">
              <div className="text-[10px] font-bold uppercase text-[#93c5fd]">Bestiary</div>
              <div className="text-lg font-black text-[#a5f3fc] tabular-nums">{hud.uniqueEnemiesSeen}/{ENEMY_CATALOG.length}</div>
              <div className="text-[10px] text-[#cbd5e1] tabular-nums">Stage {hud.levelIndex + 1}</div>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              data-start="true"
              onClick={() => onRestart(hasNextLevel ? nextIdx : hud.levelIndex)}
              className="w-full py-3 rounded-xl bg-[#f59e0b] hover:bg-[#fbbf24] text-[#0f172a] font-black text-sm uppercase tracking-wider cursor-pointer"
            >
              {hasNextLevel ? `Next: Stage ${nextIdx + 1}` : 'Play Again'}
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="w-full py-2.5 rounded-xl bg-[#162742] hover:bg-[#1f3659] border border-[#7dd3fc]/35 text-[#e0f2fe] font-bold text-xs uppercase tracking-wider cursor-pointer"
            >
              Return to Title
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
