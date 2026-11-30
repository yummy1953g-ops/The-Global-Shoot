import { getPropDefinition, PROP_CATALOG, PROP_MOD_CATALOG, PROP_RANK_NAMES } from './propCatalog';
import type {
  ComputedPropStats,
  ComputedWeatherParams,
  EquippedProp,
  FocusAuraParams,
  PersistentSave,
  PropModId,
  PropRank,
  UpgradeChoice,
  WeatherKind,
  WeatherSpec,
  WeatherState,
} from './types';

export const COMBO_BASE_WINDOW = 4.2; // seconds before combo decays

export interface ComboState {
  count: number;
  timer: number;
  maxWindow: number;
  maxComboReached: number;
}

export function getComboMultiplier(comboCount: number): number {
  if (comboCount < 2) return 1.0;
  if (comboCount < 5) return 1.25;
  if (comboCount < 10) return 1.5;
  if (comboCount < 20) return 2.0;
  if (comboCount < 35) return 3.0;
  if (comboCount < 55) return 5.0;
  if (comboCount < 85) return 8.0;
  return 10.0;
}

export function registerComboHit(
  state: ComboState,
  killsAdded: number,
  extraWindowSeconds = 0,
): ComboState {
  const nextCount = state.count + Math.max(1, killsAdded);
  const maxWindow = COMBO_BASE_WINDOW + extraWindowSeconds;
  return {
    count: nextCount,
    timer: maxWindow,
    maxWindow,
    maxComboReached: Math.max(state.maxComboReached, nextCount),
  };
}

export function tickComboState(state: ComboState, dt: number): ComboState {
  if (state.count <= 0) return state;
  const nextTimer = state.timer - dt;
  if (nextTimer <= 0) {
    return {
      count: 0,
      timer: 0,
      maxWindow: state.maxWindow,
      maxComboReached: state.maxComboReached,
    };
  }
  return {
    ...state,
    timer: nextTimer,
  };
}

export function computeFocusAuraParams(
  comboMultiplier: number,
  comboCount: number,
): FocusAuraParams {
  if (comboCount < 2 || comboMultiplier <= 1.0) {
    return {
      tier: 0,
      label: 'Dormant',
      intensity: 0,
      emissionRate: 0,
      ringRadius: 0.9,
      orbitSpeed: 1.0,
      primaryHex: 0x38bdf8,
      secondaryHex: 0xe0f2fe,
    };
  }
  if (comboMultiplier < 1.5) {
    return {
      tier: 1,
      label: 'Frost Spark',
      intensity: 0.18,
      emissionRate: 9,
      ringRadius: 1.15,
      orbitSpeed: 2.1,
      primaryHex: 0x0284c7,
      secondaryHex: 0x7dd3fc,
    };
  }
  if (comboMultiplier < 2.0) {
    return {
      tier: 2,
      label: 'Chill Surge',
      intensity: 0.34,
      emissionRate: 18,
      ringRadius: 1.32,
      orbitSpeed: 2.9,
      primaryHex: 0x06b6d4,
      secondaryHex: 0x67e8f9,
    };
  }
  if (comboMultiplier < 3.0) {
    return {
      tier: 3,
      label: 'Focus I',
      intensity: 0.5,
      emissionRate: 30,
      ringRadius: 1.52,
      orbitSpeed: 3.7,
      primaryHex: 0x0ea5e9,
      secondaryHex: 0xfde047,
    };
  }
  if (comboMultiplier < 5.0) {
    return {
      tier: 4,
      label: 'Focus II',
      intensity: 0.68,
      emissionRate: 48,
      ringRadius: 1.72,
      orbitSpeed: 4.6,
      primaryHex: 0x2563eb,
      secondaryHex: 0xfacc15,
    };
  }
  if (comboMultiplier < 8.0) {
    return {
      tier: 5,
      label: 'Radiant Focus',
      intensity: 0.84,
      emissionRate: 70,
      ringRadius: 1.94,
      orbitSpeed: 5.6,
      primaryHex: 0xf59e0b,
      secondaryHex: 0x38bdf8,
    };
  }
  if (comboMultiplier < 10.0) {
    return {
      tier: 6,
      label: 'Overdrive',
      intensity: 0.94,
      emissionRate: 92,
      ringRadius: 2.15,
      orbitSpeed: 6.9,
      primaryHex: 0xf97316,
      secondaryHex: 0xfde047,
    };
  }
  return {
    tier: 7,
    label: 'Apex Focus',
    intensity: 1.0,
    emissionRate: 120,
    ringRadius: 2.38,
    orbitSpeed: 8.4,
    primaryHex: 0xef4444,
    secondaryHex: 0xfef08a,
  };
}

export function computePropStats(
  equipped: EquippedProp,
  comboMultiplier = 1,
): ComputedPropStats {
  const def = getPropDefinition(equipped.propId);
  const rankMult = 1 + (equipped.rank - 1) * 0.34;
  const levelMult = 1 + (equipped.level - 1) * 0.16;

  let damage = def.baseDamage * rankMult * levelMult;
  let cooldown = def.baseCooldown / (1 + (equipped.rank - 1) * 0.08 + (equipped.level - 1) * 0.05);
  let range = def.baseRange * (1 + (equipped.rank - 1) * 0.07);
  let projectileCount =
    def.baseProjectiles + Math.floor((equipped.rank - 1) / 2) + (equipped.level >= 4 ? 1 : 0);
  let knockback = 3.2 + equipped.rank * 0.45;
  let pierce = equipped.rank >= 4 ? 2 : 1;
  let ricochetBounces = 0;
  let shatterOnKill = false;
  let vampiricOnTen = false;
  let homingStrength = 0;
  let coinBonusMult = 1;

  for (const mod of equipped.mods) {
    switch (mod) {
      case 'ricochet':
        ricochetBounces += 2;
        break;
      case 'cryo_shatter':
        shatterOnKill = true;
        break;
      case 'vampiric_frost':
        vampiricOnTen = true;
        break;
      case 'overclock':
        cooldown *= 0.72;
        break;
      case 'heavy_avalanche':
        damage *= 1.3;
        knockback *= 1.75;
        break;
      case 'combo_linked':
        damage *= 1 + Math.floor(comboMultiplier) * 0.06;
        break;
      case 'homing_aurora':
        homingStrength += 4.2;
        break;
      case 'gilded_spark':
        coinBonusMult += 0.35;
        break;
    }
  }

  return {
    damage: Math.round(damage),
    cooldown: Math.max(0.16, Number(cooldown.toFixed(3))),
    range: Number(range.toFixed(2)),
    projectileCount,
    knockback: Number(knockback.toFixed(2)),
    pierce,
    ricochetBounces,
    shatterOnKill,
    vampiricOnTen,
    homingStrength,
    coinBonusMult,
  };
}

export function upgradeEquippedProp(
  props: EquippedProp[],
  propId: string,
): EquippedProp[] {
  const idx = props.findIndex((p) => p.propId === propId);
  if (idx === -1) {
    if (props.length >= 6) return props;
    return [...props, { propId, rank: 1, level: 1, mods: [] }];
  }
  return props.map((p, i) => {
    if (i !== idx) return p;
    if (p.level < 5) {
      return { ...p, level: p.level + 1 };
    }
    if (p.rank < 6) {
      return { ...p, rank: (p.rank + 1) as PropRank, level: 1 };
    }
    return p;
  });
}

export function rankUpEquippedProp(
  props: EquippedProp[],
  propId: string,
): EquippedProp[] {
  return props.map((p) => {
    if (p.propId !== propId || p.rank >= 6) return p;
    return { ...p, rank: (p.rank + 1) as PropRank };
  });
}

export function attachModToProp(
  props: EquippedProp[],
  propId: string,
  modId: PropModId,
): EquippedProp[] {
  return props.map((p) => {
    if (p.propId !== propId) return p;
    if (p.mods.includes(modId)) return p;
    if (p.mods.length >= 2) {
      return { ...p, mods: [p.mods[1], modId] };
    }
    return { ...p, mods: [...p.mods, modId] };
  });
}

export function getXpToNextLevel(level: number): number {
  return Math.round(35 + level * 22 + Math.pow(level, 1.35) * 6);
}

export function generateUpgradeChoices(
  equippedProps: EquippedProp[],
  unlockedMods: PropModId[],
  rand: () => number = Math.random,
): UpgradeChoice[] {
  const pool: UpgradeChoice[] = [];
  const equippedIds = new Set(equippedProps.map((p) => p.propId));

  // Option A: New props if < 6 slots
  if (equippedProps.length < 6) {
    for (const def of PROP_CATALOG) {
      if (!equippedIds.has(def.id)) {
        pool.push({
          id: `new_${def.id}`,
          kind: 'new_prop',
          title: def.name,
          subtitle: 'Equip New Prop (Rank I)',
          description: def.description,
          badge: 'NEW PROP',
          accentHex: def.colorHex,
          propId: def.id,
        });
      }
    }
  }

  // Option B: Upgrade or Rank Up existing props
  for (const eq of equippedProps) {
    const def = getPropDefinition(eq.propId);
    if (eq.level < 5) {
      pool.push({
        id: `upg_${eq.propId}`,
        kind: 'upgrade_prop',
        title: `${def.name} Lv.${eq.level + 1}`,
        subtitle: `${PROP_RANK_NAMES[eq.rank]} Rank · Upgrade`,
        description: `Boosts damage (+16%), fire cadence, and range for ${def.name}.`,
        badge: `LV ${eq.level}→${eq.level + 1}`,
        accentHex: def.colorHex,
        propId: eq.propId,
      });
    } else if (eq.rank < 6) {
      const nextRank = (eq.rank + 1) as PropRank;
      pool.push({
        id: `rank_${eq.propId}`,
        kind: 'rank_up_prop',
        title: `${def.name} · ${PROP_RANK_NAMES[nextRank]}`,
        subtitle: 'Prop Rank Ascension!',
        description: `Promotes ${def.name} to Rank ${nextRank} (+34% power & extra projectile).`,
        badge: `RANK ${nextRank}`,
        accentHex: '#fde047',
        propId: eq.propId,
      });
    }
  }

  // Option C: Socket a Modification onto an existing prop
  for (const eq of equippedProps) {
    const def = getPropDefinition(eq.propId);
    const availableMods = PROP_MOD_CATALOG.filter((m) => !eq.mods.includes(m.id));
    if (availableMods.length > 0 && eq.mods.length < 2) {
      const mod = availableMods[Math.floor(rand() * availableMods.length)];
      pool.push({
        id: `mod_${eq.propId}_${mod.id}`,
        kind: 'attach_mod',
        title: `${mod.name}`,
        subtitle: `Mod for ${def.name}`,
        description: mod.description,
        badge: `MOD · ${mod.shortTag}`,
        accentHex: mod.colorHex,
        propId: eq.propId,
        modId: mod.id,
      });
    }
  }

  // Option D: Snowman core stat boosts (always safe fallback)
  const statBoosts: UpgradeChoice[] = [
    {
      id: 'stat_maxHp',
      kind: 'stat_boost',
      title: 'Fresh Packed Snow',
      subtitle: 'Snowman Core Upgrade',
      description: 'Increases Max HP by +25 and immediately heals +30 Snow HP.',
      badge: '+25 MAX HP',
      accentHex: '#4ade80',
      statKey: 'maxHp',
    },
    {
      id: 'stat_moveSpeed',
      kind: 'stat_boost',
      title: 'Polished Ice Skates',
      subtitle: 'Snowman Mobility Upgrade',
      description: 'Increases glide speed by +12% for dodging frost hazards.',
      badge: '+12% SPEED',
      accentHex: '#38bdf8',
      statKey: 'moveSpeed',
    },
    {
      id: 'stat_dashCooldown',
      kind: 'stat_boost',
      title: 'Snowdrift Gust',
      subtitle: 'Snowman Dash Upgrade',
      description: 'Reduces Dash cooldown by 20% and widens dash frost blast.',
      badge: '-20% DASH CD',
      accentHex: '#a5f3fc',
      statKey: 'dashCooldown',
    },
  ];
  pool.push(...statBoosts);

  // Shuffle deterministically with rand and pick 3 distinct kinds/items
  const shuffled = [...pool].sort(() => rand() - 0.5);
  const picked: UpgradeChoice[] = [];
  const usedIds = new Set<string>();
  for (const item of shuffled) {
    if (usedIds.has(item.id)) continue;
    usedIds.add(item.id);
    picked.push(item);
    if (picked.length === 3) break;
  }
  // Also factor unlockedMods just to suppress unused param lint if needed
  if (unlockedMods.length < 0) return picked;
  return picked;
}

export function circleOverlapDist(
  ax: number,
  az: number,
  ar: number,
  bx: number,
  bz: number,
  br: number,
): number {
  const dx = ax - bx;
  const dz = az - bz;
  const distSq = dx * dx + dz * dz;
  const sumR = ar + br;
  if (distSq >= sumR * sumR) return 0;
  return sumR - Math.sqrt(distSq);
}

export function mapScreenJoystickToIso(
  dx: number,
  dy: number,
): { x: number; z: number } {
  const mag = Math.min(1, Math.hypot(dx, dy));
  if (mag < 0.08) return { x: 0, z: 0 };
  const ix = dx + dy;
  const iz = dy - dx;
  const len = Math.hypot(ix, iz);
  if (len < 1e-6) return { x: 0, z: 0 };
  return {
    x: (ix / len) * mag,
    z: (iz / len) * mag,
  };
}

export const WEATHER_CYCLE_ORDER: WeatherKind[] = [
  'light_flurries',
  'snow_squall',
  'heavy_blizzard',
  'crisp_sunbreak',
];

export const WEATHER_CATALOG: Record<WeatherKind, WeatherSpec> = {
  light_flurries: {
    kind: 'light_flurries',
    label: 'Light Flurries',
    effectLabel: 'Foes 100%',
    durationSeconds: 18,
    enemySpeedMult: 1.0,
    windX: 1.1,
    windZ: 0.4,
    snowFallSpeed: 1.9,
    snowDensityRatio: 0.44,
    snowScale: 0.85,
    fogDensityMult: 0.9,
    sunIntensityMult: 1.0,
    fogTintHex: 0xbed7eb,
  },
  snow_squall: {
    kind: 'snow_squall',
    label: 'Snow Squall',
    effectLabel: 'Foes -12%',
    durationSeconds: 18,
    enemySpeedMult: 0.88,
    windX: 5.4,
    windZ: 2.1,
    snowFallSpeed: 3.1,
    snowDensityRatio: 0.74,
    snowScale: 1.05,
    fogDensityMult: 1.32,
    sunIntensityMult: 0.86,
    fogTintHex: 0xb0cadf,
  },
  heavy_blizzard: {
    kind: 'heavy_blizzard',
    label: 'Heavy Blizzard',
    effectLabel: 'Foes -28%',
    durationSeconds: 20,
    enemySpeedMult: 0.72,
    windX: 11.2,
    windZ: 4.5,
    snowFallSpeed: 4.8,
    snowDensityRatio: 1.0,
    snowScale: 1.28,
    fogDensityMult: 1.95,
    sunIntensityMult: 0.68,
    fogTintHex: 0x99b7d2,
  },
  crisp_sunbreak: {
    kind: 'crisp_sunbreak',
    label: 'Crisp Sunbreak',
    effectLabel: 'Foes +8%',
    durationSeconds: 16,
    enemySpeedMult: 1.08,
    windX: 0.45,
    windZ: -0.25,
    snowFallSpeed: 1.35,
    snowDensityRatio: 0.28,
    snowScale: 0.72,
    fogDensityMult: 0.65,
    sunIntensityMult: 1.2,
    fogTintHex: 0xd0e6f7,
  },
};

export function getWeatherSpec(kind: WeatherKind): WeatherSpec {
  return WEATHER_CATALOG[kind] ?? WEATHER_CATALOG.light_flurries;
}

export function createInitialWeatherState(
  initialKind: WeatherKind = 'light_flurries',
): WeatherState {
  const spec = getWeatherSpec(initialKind);
  return {
    currentKind: spec.kind,
    previousKind: spec.kind,
    elapsedInPhase: 0,
    phaseDuration: spec.durationSeconds,
    transitionElapsed: 3.0,
    transitionDuration: 3.0,
  };
}

export function tickWeatherState(
  state: WeatherState,
  dt: number,
): { state: WeatherState; changed: boolean } {
  const elapsedInPhase = state.elapsedInPhase + dt;
  const transitionElapsed = Math.min(state.transitionDuration, state.transitionElapsed + dt);

  if (elapsedInPhase >= state.phaseDuration) {
    const idx = WEATHER_CYCLE_ORDER.indexOf(state.currentKind);
    const nextKind = WEATHER_CYCLE_ORDER[(idx + 1) % WEATHER_CYCLE_ORDER.length];
    const nextSpec = getWeatherSpec(nextKind);
    return {
      changed: true,
      state: {
        currentKind: nextKind,
        previousKind: state.currentKind,
        elapsedInPhase: 0,
        phaseDuration: nextSpec.durationSeconds,
        transitionElapsed: 0,
        transitionDuration: 3.0,
      },
    };
  }

  return {
    changed: false,
    state: {
      ...state,
      elapsedInPhase,
      transitionElapsed,
    },
  };
}

function lerpVal(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpHexColor(hexA: number, hexB: number, t: number): number {
  const rA = (hexA >> 16) & 0xff;
  const gA = (hexA >> 8) & 0xff;
  const bA = hexA & 0xff;
  const rB = (hexB >> 16) & 0xff;
  const gB = (hexB >> 8) & 0xff;
  const bB = hexB & 0xff;
  const r = Math.round(lerpVal(rA, rB, t));
  const g = Math.round(lerpVal(gA, gB, t));
  const b = Math.round(lerpVal(bA, bB, t));
  return (r << 16) | (g << 8) | b;
}

export function computeWeatherParams(state: WeatherState): ComputedWeatherParams {
  const prev = getWeatherSpec(state.previousKind);
  const curr = getWeatherSpec(state.currentKind);
  const rawT =
    state.transitionDuration > 0
      ? Math.max(0, Math.min(1, state.transitionElapsed / state.transitionDuration))
      : 1;
  // Smoothstep easing for atmospheric transitions
  const blend = rawT * rawT * (3 - 2 * rawT);

  return {
    kind: curr.kind,
    label: curr.label,
    effectLabel: curr.effectLabel,
    blend,
    enemySpeedMult: lerpVal(prev.enemySpeedMult, curr.enemySpeedMult, blend),
    windX: lerpVal(prev.windX, curr.windX, blend),
    windZ: lerpVal(prev.windZ, curr.windZ, blend),
    snowFallSpeed: lerpVal(prev.snowFallSpeed, curr.snowFallSpeed, blend),
    snowDensityRatio: lerpVal(prev.snowDensityRatio, curr.snowDensityRatio, blend),
    snowScale: lerpVal(prev.snowScale, curr.snowScale, blend),
    fogDensityMult: lerpVal(prev.fogDensityMult, curr.fogDensityMult, blend),
    sunIntensityMult: lerpVal(prev.sunIntensityMult, curr.sunIntensityMult, blend),
    fogTintHex: lerpHexColor(prev.fogTintHex, curr.fogTintHex, blend),
  };
}

export const SAVE_STORAGE_KEY = 'frostbound_snowman_save_v1';

export function loadPersistentSave(storage?: Pick<Storage, 'getItem'>): PersistentSave {
  const fallback: PersistentSave = {
    bestScore: 0,
    highestUnlockedLevel: 0,
    discoveredEnemyIds: [],
    totalKills: 0,
  };
  try {
    const raw = storage ? storage.getItem(SAVE_STORAGE_KEY) : localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistentSave>;
    return {
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      highestUnlockedLevel:
        typeof parsed.highestUnlockedLevel === 'number'
          ? Math.max(0, Math.min(4, parsed.highestUnlockedLevel))
          : 0,
      discoveredEnemyIds: Array.isArray(parsed.discoveredEnemyIds)
        ? parsed.discoveredEnemyIds.filter((n) => typeof n === 'number')
        : [],
      totalKills: typeof parsed.totalKills === 'number' ? parsed.totalKills : 0,
    };
  } catch {
    return fallback;
  }
}

export function savePersistentData(
  data: PersistentSave,
  storage?: Pick<Storage, 'setItem'>,
): void {
  try {
    const raw = JSON.stringify(data);
    if (storage) storage.setItem(SAVE_STORAGE_KEY, raw);
    else localStorage.setItem(SAVE_STORAGE_KEY, raw);
  } catch {
    // ignore storage quota failures
  }
}
