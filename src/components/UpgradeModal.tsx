import React, { useState } from 'react';
import { GAME_ART_ASSETS, getModIconPath, getPropIconPath } from '../game/assetIcons';
import {
  getPropDefinition,
  getPropModDefinition,
  PROP_MOD_CATALOG,
  PROP_RANK_COLORS,
  PROP_RANK_NAMES,
  PROP_RANK_ROMAN,
} from '../game/propCatalog';
import { computePropStats, getComboMultiplier } from '../game/rules';
import type { HudSnapshot, PropModId } from '../game/types';

interface UpgradeModalProps {
  hud: HudSnapshot;
  onSelectChoice: (choiceId: string) => void;
  onWorkshopUpgrade: (propId: string) => void;
  onWorkshopRankUp: (propId: string) => void;
  onWorkshopAttachMod: (propId: string, modId: PropModId) => void;
  onCloseWorkshop: () => void;
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  hud,
  onSelectChoice,
  onWorkshopUpgrade,
  onWorkshopRankUp,
  onWorkshopAttachMod,
  onCloseWorkshop,
}) => {
  const [selectedPropId, setSelectedPropId] = useState<string>(
    hud.equippedProps[0]?.propId ?? 'birch_sling',
  );

  if (hud.phase === 'levelup') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d18]/75 p-4">
        <div className="w-full max-w-3xl bg-[#0d192b] border-2 border-[#fde047]/60 rounded-2xl p-6 shadow-2xl">
          <div className="text-center mb-5">
            <div className="text-xs font-black uppercase tracking-widest text-[#fde047] mb-1">
              Snowman Level {hud.snowmanLevel} Reached
            </div>
            <h2 className="text-2xl font-black text-[#f8fafc]">Choose a Winter Upgrade</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {hud.pendingChoices.map((choice) => {
              const choiceIcon = choice.modId
                ? getModIconPath(choice.modId)
                : choice.propId
                  ? getPropIconPath(choice.propId)
                  : GAME_ART_ASSETS.star;
              return (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => onSelectChoice(choice.id)}
                  className="flex flex-col justify-between text-left p-4 rounded-xl bg-[#13233c] hover:bg-[#1c3254] border-2 transition-colors cursor-pointer"
                  style={{ borderColor: choice.accentHex }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className="inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider text-[#0f172a]"
                        style={{ backgroundColor: choice.accentHex }}
                      >
                        {choice.badge}
                      </span>
                      <img
                        src={choiceIcon}
                        alt=""
                        className="w-9 h-9 rounded-lg border border-white/20 object-cover bg-[#0a1426]"
                      />
                    </div>
                    <h3 className="text-base font-black text-[#ffffff] mb-1">{choice.title}</h3>
                    <div className="text-xs font-bold text-[#93c5fd] mb-2">{choice.subtitle}</div>
                    <p className="text-xs text-[#cbd5e1] leading-relaxed">{choice.description}</p>
                  </div>
                  <div className="mt-4 pt-2 border-t border-[#334155] text-xs font-extrabold text-[#fde047] uppercase tracking-wider">
                    Select Upgrade →
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase === 'workshop') {
    const activeProp =
      hud.equippedProps.find((p) => p.propId === selectedPropId) ?? hud.equippedProps[0];
    const def = activeProp ? getPropDefinition(activeProp.propId) : null;
    const stats = activeProp
      ? computePropStats(activeProp, getComboMultiplier(hud.comboCount))
      : null;
    const rankCost = activeProp ? 25 * activeProp.rank : 25;

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d18]/78 p-4">
        <div className="w-full max-w-4xl bg-[#0d192b] border-2 border-[#7dd3fc]/50 rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#1e3556]">
            <div className="flex items-center gap-3">
              <img
                src={GAME_ART_ASSETS.weaponArcane}
                alt=""
                className="w-11 h-11 rounded-xl border border-[#7dd3fc]/35 bg-[#10203b] object-cover shadow-md hidden sm:block"
              />
              <div>
                <h2 className="text-xl font-black text-[#f8fafc]">
                  Cozy Prop Workshop · Ranking &amp; Modifications
                </h2>
                <p className="text-xs text-[#93c5fd]">
                  Spend Frost Coins to upgrade prop level, ascend Rank (I–VI), or socket up to 2 behavior mods.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#162742] border border-[#fde047]/40 text-sm font-black text-[#fde047] tabular-nums">
                <img src={GAME_ART_ASSETS.coin} alt="" className="w-4 h-4 object-contain" />
                {hud.frostCoins} Coins
              </div>
              <button
                type="button"
                onClick={onCloseWorkshop}
                className="px-4 py-2 rounded-lg bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#082032] font-black text-xs uppercase tracking-wider cursor-pointer"
              >
                Resume [Esc]
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-5">
            {/* Equipped Props List */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#93c5fd]">
                Equipped Props ({hud.equippedProps.length}/6)
              </div>
              {hud.equippedProps.map((eq) => {
                const pDef = getPropDefinition(eq.propId);
                const selected = eq.propId === activeProp?.propId;
                return (
                  <button
                    key={eq.propId}
                    type="button"
                    onClick={() => setSelectedPropId(eq.propId)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer flex items-center gap-2.5 ${
                      selected
                        ? 'bg-[#1a3154] border-[#fde047]'
                        : 'bg-[#111f35] border-[#334155] hover:bg-[#162a47]'
                    }`}
                  >
                    <img
                      src={getPropIconPath(eq.propId)}
                      alt=""
                      className="w-9 h-9 rounded-lg border border-white/15 shrink-0 object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-black text-[#f8fafc] truncate">{pDef.name}</span>
                        <span
                          className="text-xs font-black shrink-0"
                          style={{ color: PROP_RANK_COLORS[eq.rank] }}
                        >
                          {PROP_RANK_NAMES[eq.rank]} ({PROP_RANK_ROMAN[eq.rank]})
                        </span>
                      </div>
                      <div className="text-xs text-[#94a3b8] mt-0.5 tabular-nums">
                        Lv.{eq.level}/5 · {eq.mods.length}/2 Mods
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Prop Upgrade, Rank-Up & Modification Sockets */}
            {activeProp && def && stats && (
              <div className="md:col-span-2 bg-[#111f35] border border-[#334155] rounded-xl p-4 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <img
                      src={getPropIconPath(activeProp.propId)}
                      alt=""
                      className="w-11 h-11 rounded-xl border border-white/20 shrink-0 object-cover"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-black text-[#ffffff]">{def.name}</h3>
                        <span
                          className="px-2 py-0.5 rounded text-[11px] font-black text-[#0f172a]"
                          style={{ backgroundColor: PROP_RANK_COLORS[activeProp.rank] }}
                        >
                          Rank {PROP_RANK_ROMAN[activeProp.rank]} · {PROP_RANK_NAMES[activeProp.rank]}
                        </span>
                      </div>
                      <p className="text-xs text-[#cbd5e1] mt-1">{def.description}</p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={hud.frostCoins < 15 || (activeProp.level >= 5 && activeProp.rank >= 6)}
                      onClick={() => onWorkshopUpgrade(activeProp.propId)}
                      className="px-3 py-2 rounded-lg bg-[#38bdf8] hover:bg-[#7dd3fc] disabled:bg-[#1e293b] disabled:text-[#64748b] text-[#082032] font-black text-xs cursor-pointer disabled:cursor-not-allowed tabular-nums"
                    >
                      Upgrade Lv (15)
                    </button>
                    <button
                      type="button"
                      disabled={hud.frostCoins < rankCost || activeProp.rank >= 6}
                      onClick={() => onWorkshopRankUp(activeProp.propId)}
                      className="px-3 py-2 rounded-lg bg-[#f59e0b] hover:bg-[#fbbf24] disabled:bg-[#1e293b] disabled:text-[#64748b] text-[#0f172a] font-black text-xs cursor-pointer disabled:cursor-not-allowed tabular-nums"
                    >
                      {activeProp.rank >= 6 ? 'MAX RANK' : `Rank Up (${rankCost})`}
                    </button>
                  </div>
                </div>

                {/* Live Stats Readout */}
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-[#0c1728]">
                    <div className="text-[10px] text-[#93c5fd] uppercase font-bold">Damage</div>
                    <div className="text-sm font-black text-[#ffffff] tabular-nums">{stats.damage}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-[#0c1728]">
                    <div className="text-[10px] text-[#93c5fd] uppercase font-bold">Cadence</div>
                    <div className="text-sm font-black text-[#ffffff] tabular-nums">{stats.cooldown}s</div>
                  </div>
                  <div className="p-2 rounded-lg bg-[#0c1728]">
                    <div className="text-[10px] text-[#93c5fd] uppercase font-bold">Projectiles</div>
                    <div className="text-sm font-black text-[#ffffff] tabular-nums">{stats.projectileCount}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-[#0c1728]">
                    <div className="text-[10px] text-[#93c5fd] uppercase font-bold">Range</div>
                    <div className="text-sm font-black text-[#ffffff] tabular-nums">{stats.range}m</div>
                  </div>
                </div>

                {/* Active Mod Sockets */}
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#93c5fd] mb-2">
                    Active Modification Sockets ({activeProp.mods.length}/2)
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {[0, 1].map((slotIdx) => {
                      const modId = activeProp.mods[slotIdx];
                      const modDef = modId ? getPropModDefinition(modId) : null;
                      return (
                        <div
                          key={slotIdx}
                          className="p-2.5 rounded-lg border border-dashed border-[#475569] bg-[#0c1728]"
                        >
                          {modDef ? (
                            <>
                              <div className="text-xs font-black" style={{ color: modDef.colorHex }}>
                                {modDef.name}
                              </div>
                              <div className="text-[11px] text-[#cbd5e1]">{modDef.description}</div>
                            </>
                          ) : (
                            <div className="text-xs text-[#64748b] italic">Empty Mod Socket</div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Socketable Modifications Catalog */}
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#93c5fd] mb-2 flex items-center gap-1.5">
                    <span>Attach Modification (18</span>
                    <img src={GAME_ART_ASSETS.coin} alt="" className="w-3.5 h-3.5 object-contain inline" />
                    <span>)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PROP_MOD_CATALOG.map((mod) => {
                      const installed = activeProp.mods.includes(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          disabled={installed || hud.frostCoins < 18}
                          onClick={() => onWorkshopAttachMod(activeProp.propId, mod.id)}
                          className={`p-2 rounded-lg border text-left transition-colors cursor-pointer disabled:cursor-not-allowed flex items-center gap-2.5 ${
                            installed
                              ? 'bg-[#1e3558] border-[#fde047] opacity-80'
                              : 'bg-[#162742] hover:bg-[#1f3659] border-[#334155] disabled:opacity-50'
                          }`}
                        >
                          <img
                            src={getModIconPath(mod.id)}
                            alt=""
                            className="w-8 h-8 rounded border border-white/15 shrink-0 object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-black" style={{ color: mod.colorHex }}>
                                {mod.shortTag}
                              </span>
                              <span className="text-xs font-bold text-[#f8fafc] truncate">{mod.name}</span>
                            </div>
                            <div className="text-[10px] text-[#94a3b8] mt-0.5 leading-snug">
                              {mod.description}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
