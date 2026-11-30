import React, { useMemo, useState } from 'react';
import { ENEMY_CATALOG, ENEMY_FAMILY_LABELS } from '../game/enemyCatalog';
import type { EnemyFamilyId } from '../game/types';

interface BestiaryModalProps {
  discoveredEnemyIds: number[];
  onClose: () => void;
}

export const BestiaryModal: React.FC<BestiaryModalProps> = ({
  discoveredEnemyIds,
  onClose,
}) => {
  const [familyFilter, setFamilyFilter] = useState<'all' | EnemyFamilyId>('all');
  const [query, setQuery] = useState('');

  const discoveredSet = useMemo(() => new Set(discoveredEnemyIds), [discoveredEnemyIds]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ENEMY_CATALOG.filter((e) => {
      if (familyFilter !== 'all' && e.family !== familyFilter) return false;
      if (
        q &&
        !e.name.toLowerCase().includes(q) &&
        !e.abilityName.toLowerCase().includes(q) &&
        !e.animLabel.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [familyFilter, query]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060d18]/82 p-4">
      <div className="w-full max-w-5xl bg-[#0d192b] border-2 border-[#7dd3fc]/45 rounded-2xl p-6 shadow-2xl flex flex-col max-h-[88vh]">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1e3556]">
          <div>
            <h2 className="text-xl font-black text-[#f8fafc]">
              Winter Bestiary · {ENEMY_CATALOG.length} Unique Enemies
            </h2>
            <p className="text-xs text-[#93c5fd] tabular-nums">
              Discovered {discoveredSet.size} / {ENEMY_CATALOG.length} unique foes · Every foe features a distinct ability, animation &amp; 3D composite build
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#082032] font-black text-xs uppercase tracking-wider cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-wrap items-center gap-2 py-3">
          <label className="sr-only" htmlFor="bestiary-search">
            Search enemies
          </label>
          <input
            id="bestiary-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, ability, or animation..."
            className="px-3 py-2 rounded-lg bg-[#111f35] border border-[#334155] text-xs text-[#f8fafc] placeholder-[#64748b] min-w-[230px]"
          />

          <button
            type="button"
            onClick={() => setFamilyFilter('all')}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer border ${
              familyFilter === 'all'
                ? 'bg-[#f59e0b] text-[#0f172a] border-[#fde68a]'
                : 'bg-[#162742] text-[#cbd5e1] border-[#334155]'
            }`}
          >
            All ({ENEMY_CATALOG.length})
          </button>
          {ENEMY_FAMILY_LABELS.map((fam) => (
            <button
              key={fam.id}
              type="button"
              onClick={() => setFamilyFilter(fam.id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer border ${
                familyFilter === fam.id
                  ? 'bg-[#38bdf8] text-[#082032] border-[#e0f2fe]'
                  : 'bg-[#162742] text-[#cbd5e1] border-[#334155]'
              }`}
            >
              {fam.label}
            </button>
          ))}
        </div>

        {/* Grid of Unique Enemies */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pr-1">
          {filtered.map((enemy) => {
            const seen = discoveredSet.has(enemy.id);
            const hexStr = `#${enemy.genome.primaryHex.toString(16).padStart(6, '0')}`;
            const accStr = `#${enemy.genome.accentHex.toString(16).padStart(6, '0')}`;
            return (
              <div
                key={enemy.id}
                className={`p-3 rounded-xl border ${
                  seen
                    ? 'bg-[#13233c] border-[#7dd3fc]/40'
                    : 'bg-[#0f1a2d] border-[#1e293b]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-sm shrink-0 border border-white/30"
                      style={{ backgroundColor: hexStr, boxShadow: `inset 0 0 0 2px ${accStr}` }}
                    />
                    <span className="text-sm font-black text-[#f8fafc] truncate">
                      #{enemy.id + 1} {enemy.name}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-black px-1.5 py-0.5 rounded uppercase shrink-0 ${
                      seen ? 'bg-[#22c55e]/20 text-[#4ade80]' : 'bg-[#1e293b] text-[#94a3b8]'
                    }`}
                  >
                    {seen ? 'Met' : `Tier ${enemy.tier}`}
                  </span>
                </div>

                <div className="text-[11px] font-bold text-[#93c5fd] mb-1">
                  {enemy.familyLabel} · {enemy.animLabel} · {enemy.movementPolicy.replace('_', ' ')}
                </div>
                <div className="text-xs font-extrabold text-[#fde68a]">{enemy.abilityName}</div>
                <p className="text-[11px] text-[#cbd5e1] mt-0.5 leading-snug">{enemy.abilityDesc}</p>
                <div className="flex gap-3 mt-2 text-[10px] font-bold text-[#94a3b8] tabular-nums">
                  <span>HP {enemy.baseHp}</span>
                  <span>SPD {enemy.baseSpeed}</span>
                  <span>DMG {enemy.contactDamage}</span>
                  <span>{enemy.genome.partCount} Parts</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
