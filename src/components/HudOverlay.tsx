import React, { useEffect, useRef, useState } from 'react';
import { GAME_ART_ASSETS, getPropIconPath } from '../game/assetIcons';
import { ENEMY_CATALOG } from '../game/enemyCatalog';
import { getPropDefinition, PROP_RANK_COLORS, PROP_RANK_ROMAN } from '../game/propCatalog';
import type { HudSnapshot } from '../game/types';

interface HudOverlayProps {
  hud: HudSnapshot;
  compactMobile?: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onOpenWorkshop: () => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  compactMobile = false,
  onPause,
  onToggleMute,
  onOpenWorkshop,
}) => {
  const [ghostHpPct, setGhostHpPct] = useState(100);
  const timerRef = useRef<number | null>(null);
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));

  useEffect(() => {
    if (hpPct < ghostHpPct) {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setGhostHpPct(hpPct), 280);
    } else {
      setGhostHpPct(hpPct);
    }
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [hpPct, ghostHpPct]);

  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));
  const lowHp = hpPct <= 30;

  return (
    <div
      key={hud.eliteWave?.id ?? 'steady'}
      className={`fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4 md:p-5 ${
        hud.eliteWave ? 'animate-hud-shake' : ''
      }`}
    >
      {/* Subtle low-HP frostbite peripheral vignette */}
      {lowHp && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{ boxShadow: 'inset 0 0 90px rgba(244, 63, 94, 0.42)' }}
        />
      )}

      {/* Top Row: Left Cluster + Optional Boss Bar + Right Cluster */}
      <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Snowman Portrait + Vitality, XP Level, Stage Clock + Compact Weather Badge */}
        <div className="flex flex-col items-start gap-1.5 min-w-0 flex-1 sm:flex-none sm:min-w-[260px]">
          <div className="w-full max-w-[205px] sm:max-w-none bg-[#0d192b]/90 border border-[#7dd3fc]/35 rounded-xl px-2.5 py-2 sm:px-3.5 sm:py-2.5 shadow-lg flex items-center gap-2.5">
            <img
              src={GAME_ART_ASSETS.heroPortrait}
              alt="Snowman Hero"
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-[#38bdf8]/70 shrink-0 object-cover shadow"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2 sm:gap-3 mb-1">
                <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-[#93c5fd]">
                  Snow HP
                </span>
                <span className="text-sm sm:text-base font-black tabular-nums text-[#f8fafc] hud-stroke">
                  {hud.hp} <span className="text-[10px] sm:text-xs font-bold text-[#94a3b8]">/ {hud.maxHp}</span>
                </span>
              </div>
              {/* Vitality Bar with trailing drain ghost */}
              <div className="relative h-2 sm:h-2.5 rounded-full bg-[#1e293b] overflow-hidden border border-[#334155] mb-1.5">
                <div
                  className="absolute inset-y-0 left-0 bg-[#fb7185]/60 transition-all duration-300"
                  style={{ width: `${ghostHpPct}%` }}
                />
                <div
                  className="relative h-full bg-[#38bdf8] transition-all duration-100"
                  style={{ width: `${hpPct}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-1.5 text-[10px] sm:text-[11px] font-bold mb-1">
                <span className="text-[#fde68a] shrink-0">LV.{hud.snowmanLevel}</span>
                <span className="text-[#cbd5e1] tabular-nums truncate">
                  <span className="hidden sm:inline">{hud.levelName} · </span>
                  {formatClock(hud.elapsedTime)}/{formatClock(hud.levelDuration)}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[#1e293b] overflow-hidden">
                <div className="h-full bg-[#fde047]" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
          </div>

          {/* Dynamic Weather Badge */}
          <div
            data-testid="hud-weather"
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 sm:px-2.5 py-1 border text-[10px] sm:text-[11px] font-extrabold shadow-md ${
              hud.weatherKind === 'heavy_blizzard'
                ? 'bg-[#0c2340]/92 border-[#38bdf8]/65 text-[#bae6fd]'
                : hud.weatherKind === 'snow_squall'
                  ? 'bg-[#0d1f36]/90 border-[#7dd3fc]/45 text-[#e0f2fe]'
                  : hud.weatherKind === 'crisp_sunbreak'
                    ? 'bg-[#17253b]/90 border-[#fde047]/55 text-[#fef08a]'
                    : 'bg-[#0d192b]/88 border-[#7dd3fc]/30 text-[#cbd5e1]'
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0 fill-current">
              {hud.weatherKind === 'heavy_blizzard' ? (
                <path d="M4 9h14l-2-2H4v2zm2 4h14l-2-2H6v2zm-3 4h13l-2-2H3v2zm15.5-9.5a3.5 3.5 0 0 0-3.36 2.5H6a4 4 0 1 1 1.13-7.84A5 5 0 0 1 17 5.5c.88 0 1.7.23 2.41.63A3.49 3.49 0 0 0 18.5 7.5z" />
              ) : hud.weatherKind === 'crisp_sunbreak' ? (
                <path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0-5v3h0V2zm0 17v3h0v-3zM4.22 5.64l2.12 2.12L4.22 5.64zm13.44 13.44 2.12 2.12-2.12-2.12zM2 12h3H2zm17 0h3-3zM4.22 18.36l2.12-2.12-2.12 2.12zm13.44-13.44 2.12-2.12-2.12 2.12z" />
              ) : (
                <path d="M11 2h2v4.17l2.59-2.58L17 5l-4 4v2h2l4-4 1.41 1.41L17.83 11H22v2h-4.17l2.58 2.59L19 17l-4-4h-2v2l4 4-1.41 1.41L13 17.83V22h-2v-4.17l-2.59 2.58L7 19l4-4v-2H9l-4 4-1.41-1.41L6.17 13H2v-2h4.17L3.59 8.41 5 7l4 4h2V9L7 5l1.41-1.41L11 6.17V2z" />
              )}
            </svg>
            <span>{hud.weatherLabel}</span>
            <span
              className={`px-1.5 py-0.5 rounded font-black tabular-nums shrink-0 ${
                hud.weatherEnemySpeedMult < 0.99
                  ? 'bg-[#0284c7]/45 text-[#e0f2fe]'
                  : hud.weatherEnemySpeedMult > 1.01
                    ? 'bg-[#f59e0b]/35 text-[#fde68a]'
                    : 'bg-[#1e293b] text-[#94a3b8]'
              }`}
            >
              {hud.weatherEffectLabel}
            </span>
          </div>
        </div>

        {/* Top-Center: Boss Bar if spawned (hidden/yielded while Elite Anime Wave cut-in slashes across) */}
        {hud.bossName && hud.bossHpRatio !== null && !hud.eliteWave && (
          <div className="order-3 w-full sm:order-none sm:w-auto sm:min-w-[260px] bg-[#230e1c]/92 border border-[#f43f5e]/60 rounded-xl px-3 py-1.5 sm:px-4 sm:py-2 shadow-lg">
            <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-[#fda4af] mb-1">
              <span className="truncate">Boss: {hud.bossName}</span>
              <span className="tabular-nums shrink-0 ml-2">{Math.round(hud.bossHpRatio * 100)}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-[#1e1b2e] overflow-hidden">
              <div
                className="h-full bg-[#f43f5e]"
                style={{ width: `${Math.round(hud.bossHpRatio * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Top-Right: Score, Combo Multiplier, Coins & Compact Utility Icons */}
        <div className="flex items-start gap-1.5 sm:gap-2.5 shrink-0">
          <div className="bg-[#0d192b]/90 border border-[#7dd3fc]/35 rounded-xl px-2.5 py-2 sm:px-4 sm:py-2.5 text-right shadow-lg">
            <div className="flex items-baseline justify-end gap-2 sm:gap-3">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-[#93c5fd]">
                Score
              </span>
              <span
                data-testid="hud-score"
                className="text-lg sm:text-2xl font-black tabular-nums text-[#ffffff] hud-stroke"
              >
                {hud.score.toLocaleString()}
              </span>
            </div>

            <div className="flex items-center justify-end gap-1.5 sm:gap-3 mt-1 text-[10px] sm:text-xs font-bold tabular-nums">
              <span className="inline-flex items-center gap-1 text-[#fde047]">
                <img src={GAME_ART_ASSETS.coin} alt="" className="w-3.5 h-3.5 sm:w-4 sm:h-4 object-contain" />
                {hud.frostCoins}
              </span>
              <span className="hidden sm:inline text-[#a5f3fc]">Foes {hud.uniqueEnemiesSeen}/{ENEMY_CATALOG.length}</span>
              <span
                data-testid="hud-combo"
                className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded font-black ${
                  hud.comboCount > 0
                    ? 'bg-[#f59e0b] text-[#0f172a]'
                    : 'bg-[#1e293b] text-[#64748b]'
                }`}
              >
                {hud.comboCount > 0 && (
                  <img src={GAME_ART_ASSETS.flame} alt="" className="w-3.5 h-3.5 object-contain" />
                )}
                {hud.comboMultiplier.toFixed(1)}x ({hud.comboCount})
              </span>
            </div>

            {hud.comboCount > 0 && (
              <div className="h-1 rounded-full bg-[#1e293b] mt-1.5 overflow-hidden">
                <div
                  className="h-full bg-[#fb923c]"
                  style={{ width: `${Math.round(hud.comboTimerRatio * 100)}%` }}
                />
              </div>
            )}
          </div>

          {/* Square utility icon buttons */}
          <div className="flex flex-col gap-1 sm:gap-1.5 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pause game"
              title="Pause [P / Esc]"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#0d192b]/90 border border-[#7dd3fc]/35 text-[#e0f2fe] flex items-center justify-center hover:bg-[#1a2e4d] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                <path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
              </svg>
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              title="Mute [M]"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#0d192b]/90 border border-[#7dd3fc]/35 text-[#e0f2fe] flex items-center justify-center hover:bg-[#1a2e4d] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                {hud.muted ? (
                  <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3z" />
                ) : (
                  <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z" />
                )}
              </svg>
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenWorkshop();
              }}
              aria-label="Open Prop Workshop"
              title="Prop Workshop [Tab]"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#0d192b]/90 border border-[#fde047]/45 text-[#fde047] flex items-center justify-center hover:bg-[#1a2e4d] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                <path d="M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Row: Nearby Challenge Prompt + Compact Equipped Props Dock */}
      <div className={`flex flex-col items-center gap-2 ${compactMobile ? 'mb-32 sm:mb-0' : ''}`}>
        {hud.nearbyPrompt && (
          <div className="px-3 sm:px-4 py-1 sm:py-1.5 rounded-lg bg-[#0d192b]/92 border border-[#fde047]/60 text-[#fef08a] text-[11px] sm:text-xs font-extrabold tracking-wide shadow text-center max-w-[92vw]">
            {hud.nearbyPrompt}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pointer-events-auto max-w-full">
          {/* Dash Ready Badge (desktop/keyboard only; mobile has dedicated Dash touch button) */}
          {!compactMobile && (
            <div className="bg-[#0d192b]/88 border border-[#7dd3fc]/30 rounded-lg px-3 py-1.5 text-center min-w-[74px]">
              <div className="text-[10px] font-bold uppercase text-[#93c5fd]">Dash [Space]</div>
              <div className="text-xs font-black tabular-nums text-[#e0f2fe]">
                {hud.dashCooldownRatio <= 0.02 ? 'READY' : `${(hud.dashCooldownRatio * 2).toFixed(1)}s`}
              </div>
            </div>
          )}

          {/* Equipped Props Strip with Extracted Art Sheet Icons */}
          {hud.equippedProps.map((eq) => {
            const def = getPropDefinition(eq.propId);
            const rankColor = PROP_RANK_COLORS[eq.rank];
            return (
              <button
                key={eq.propId}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenWorkshop();
                }}
                aria-label={`${def.name} Rank ${PROP_RANK_ROMAN[eq.rank]} Level ${eq.level}`}
                className="bg-[#0d192b]/92 hover:bg-[#152845] border rounded-lg px-2 py-1 sm:px-2.5 sm:py-1.5 text-left transition-colors cursor-pointer flex items-center gap-1.5 sm:gap-2"
                style={{ borderColor: rankColor }}
              >
                <img
                  src={getPropIconPath(eq.propId)}
                  alt=""
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded border border-white/15 shrink-0 object-cover"
                />
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] sm:text-[11px] font-extrabold text-[#f8fafc] truncate max-w-[70px] sm:max-w-[92px]">
                      {def.name}
                    </span>
                    <span className="text-[10px] font-black" style={{ color: rankColor }}>
                      {PROP_RANK_ROMAN[eq.rank]}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[9px] sm:text-[10px] text-[#94a3b8] tabular-nums mt-0.5">
                    <span>Lv.{eq.level}</span>
                    <span>{eq.mods.length}/2 Mods</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
