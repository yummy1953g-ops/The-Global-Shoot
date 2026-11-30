export type GamePhase = 'title' | 'playing' | 'paused' | 'levelup' | 'workshop' | 'gameover';

export type EnemyFamilyId =
  | 'frost_sprites'
  | 'timber_critters'
  | 'hearthlings'
  | 'toybox_automata'
  | 'crystal_elementals'
  | 'snow_beasts'
  | 'lantern_phantoms'
  | 'arctic_slimes'
  | 'winter_knights'
  | 'solstice_mythics'
  | 'frost_mecha'
  | 'arcane_golems'
  | 'kitsune_yokai'
  | 'frost_samurai'
  | 'chibi_shinobi';

export type EnemyAbilityId =
  | 'dash_lunge'
  | 'frost_bolt'
  | 'snow_nova'
  | 'orbit_flank'
  | 'shield_front'
  | 'split_on_death'
  | 'chill_aura'
  | 'ember_trail'
  | 'pull_vortex'
  | 'leap_slam'
  | 'heal_allies'
  | 'blink_step'
  | 'shield_allies'
  | 'boomerang_throw'
  | 'burrow_ambush'
  | 'thorns_carapace'
  | 'berserk_enrage'
  | 'magnet_drain'
  | 'mortar_lob'
  | 'summon_minions'
  | 'iaido_slash_wave'
  | 'arcane_magic_circle'
  | 'mecha_missile_salvo'
  | 'kitsune_fox_fire'
  | 'shinobi_afterimage';

export type EnemyAnimStyle =
  | 'hop_bob'
  | 'waddle_sway'
  | 'hover_orbit'
  | 'march_stomp'
  | 'slither_weave'
  | 'spin_whirl'
  | 'gallop_lean'
  | 'flutter_glide'
  | 'shamble_lurch'
  | 'skitter_scurry'
  | 'float_bob_pulse'
  | 'pendulum_tick'
  | 'anime_hover_cast'
  | 'katana_stance'
  | 'mecha_thruster_glide'
  | 'kitsune_prance';

export type MovementPolicy =
  | 'chaser'
  | 'kiter_ranged'
  | 'charger'
  | 'orbiter'
  | 'turret_area'
  | 'shielded_vanguard';

export type BodyProfile =
  | 'sphere_stacked'
  | 'faceted_crystal'
  | 'ginger_slab'
  | 'drum_automaton'
  | 'conical_spire'
  | 'dome_crab'
  | 'horned_brute'
  | 'wisp_cloak'
  | 'mecha_frame'
  | 'arcane_doll'
  | 'samurai_armor';

export type CrownStyle =
  | 'none'
  | 'icicle_crown'
  | 'antlers'
  | 'top_hat'
  | 'wizard_cone'
  | 'halo_ring'
  | 'windup_key'
  | 'lantern_cap'
  | 'earmuffs'
  | 'twin_horns'
  | 'crystal_crest'
  | 'knight_helm'
  | 'mecha_vfin'
  | 'kitsune_ears'
  | 'oni_mask'
  | 'shinobi_cowl';

export type AppendageStyle =
  | 'twig_arms'
  | 'frost_wings'
  | 'ice_buckler'
  | 'orbit_shards'
  | 'cannon_arms'
  | 'scarf_tail'
  | 'claw_pincers'
  | 'cape_drape'
  | 'katana_blade'
  | 'twin_tails'
  | 'thruster_wings'
  | 'grimoire_orbit';

export type TelegraphStyle = 'ring' | 'magic_circle' | 'slash_arc';

export interface EnemyVisualGenome {
  bodyProfile: BodyProfile;
  crownStyle: CrownStyle;
  appendageStyle: AppendageStyle;
  primaryHex: number;
  secondaryHex: number;
  accentHex: number;
  eyeHex: number;
  scale: number;
  stretchY: number;
  roughnessPrimary: number;
  metalnessAccent: number;
  partCount: number;
  chibiRatio?: number;
  hasAuraRing?: boolean;
  visorSlit?: boolean;
  telegraphStyle?: TelegraphStyle;
}

export interface EnemySpec {
  id: number;
  slug: string;
  name: string;
  family: EnemyFamilyId;
  familyLabel: string;
  tier: 1 | 2 | 3 | 4 | 5;
  abilityId: EnemyAbilityId;
  abilityName: string;
  abilityDesc: string;
  abilityCooldown: number;
  abilityPower: number;
  abilityRadius: number;
  animStyle: EnemyAnimStyle;
  animLabel: string;
  animFreq: number;
  animAmp: number;
  movementPolicy: MovementPolicy;
  baseHp: number;
  baseSpeed: number;
  contactDamage: number;
  xpValue: number;
  scoreValue: number;
  genome: EnemyVisualGenome;
}

export type PropRank = 1 | 2 | 3 | 4 | 5 | 6;

export type PropKind =
  | 'projectile_card'
  | 'warm_aura'
  | 'melee_sweep'
  | 'orbit_turret'
  | 'dash_trail'
  | 'mortar_bomb'
  | 'chain_chime'
  | 'orbit_buckler'
  | 'steam_regen'
  | 'prism_beam'
  | 'magnet_chime'
  | 'rapid_sling';

export interface PropDefinition {
  id: string;
  name: string;
  role: string;
  description: string;
  kind: PropKind;
  colorHex: string;
  accentHex: number;
  baseDamage: number;
  baseCooldown: number;
  baseRange: number;
  baseProjectiles: number;
}

export type PropModId =
  | 'ricochet'
  | 'cryo_shatter'
  | 'vampiric_frost'
  | 'overclock'
  | 'heavy_avalanche'
  | 'combo_linked'
  | 'homing_aurora'
  | 'gilded_spark';

export interface PropModDefinition {
  id: PropModId;
  name: string;
  shortTag: string;
  description: string;
  colorHex: string;
}

export interface EquippedProp {
  propId: string;
  rank: PropRank;
  level: number; // 1..5
  mods: PropModId[]; // up to 2 mods
}

export interface ComputedPropStats {
  damage: number;
  cooldown: number;
  range: number;
  projectileCount: number;
  knockback: number;
  pierce: number;
  ricochetBounces: number;
  shatterOnKill: boolean;
  vampiricOnTen: boolean;
  homingStrength: number;
  coinBonusMult: number;
}

export type UpgradeCardKind =
  | 'new_prop'
  | 'upgrade_prop'
  | 'rank_up_prop'
  | 'attach_mod'
  | 'stat_boost';

export interface UpgradeChoice {
  id: string;
  kind: UpgradeCardKind;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  accentHex: string;
  propId?: string;
  modId?: PropModId;
  statKey?: 'maxHp' | 'moveSpeed' | 'pickupRadius' | 'armor' | 'dashCooldown';
}

export type EnvChallengeKind =
  | 'hearth_brazier'
  | 'thin_ice'
  | 'avalanche_boulder'
  | 'frost_geyser'
  | 'workshop_shrine'
  | 'gift_crate';

export interface EnvChallengeState {
  id: number;
  kind: EnvChallengeKind;
  x: number;
  z: number;
  radius: number;
  active: boolean;
  cooldown: number;
  telegraphTimer: number;
  triggered: boolean;
}

export interface WinterLevelSpec {
  index: number; // 0..4
  id: string;
  name: string;
  subtitle: string;
  durationSeconds: number;
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  groundTint: number;
  groundHighlight: number;
  sunColor: number;
  sunIntensity: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  allowedFamilies: EnemyFamilyId[];
  bossEnemyId: number;
  spawnIntervalBase: number;
  maxActiveEnemies: number;
  challengeCounts: {
    braziers: number;
    thinIce: number;
    boulders: number;
    geysers: number;
    shrines: number;
    crates: number;
  };
}

export type WeatherKind =
  | 'light_flurries'
  | 'snow_squall'
  | 'heavy_blizzard'
  | 'crisp_sunbreak';

export interface WeatherSpec {
  kind: WeatherKind;
  label: string;
  effectLabel: string;
  durationSeconds: number;
  enemySpeedMult: number;
  windX: number;
  windZ: number;
  snowFallSpeed: number;
  snowDensityRatio: number; // 0..1 of snowfall particle pool
  snowScale: number;
  fogDensityMult: number;
  sunIntensityMult: number;
  fogTintHex: number;
}

export interface WeatherState {
  currentKind: WeatherKind;
  previousKind: WeatherKind;
  elapsedInPhase: number;
  phaseDuration: number;
  transitionElapsed: number;
  transitionDuration: number;
}

export interface ComputedWeatherParams {
  kind: WeatherKind;
  label: string;
  effectLabel: string;
  blend: number;
  enemySpeedMult: number;
  windX: number;
  windZ: number;
  snowFallSpeed: number;
  snowDensityRatio: number;
  snowScale: number;
  fogDensityMult: number;
  sunIntensityMult: number;
  fogTintHex: number;
}

export interface FocusAuraParams {
  tier: number;
  label: string;
  intensity: number; // 0..1
  emissionRate: number; // particles/sec
  ringRadius: number;
  orbitSpeed: number;
  primaryHex: number;
  secondaryHex: number;
}

export interface EliteWaveAlert {
  id: number;
  championName: string;
  familyLabel: string;
  escortCount: number;
  accentHex: string;
  progressRatio: number; // 1..0
}

export interface HudSnapshot {
  phase: GamePhase;
  outcome: 'none' | 'victory' | 'defeat';
  levelIndex: number;
  levelName: string;
  elapsedTime: number;
  levelDuration: number;
  hp: number;
  maxHp: number;
  xp: number;
  xpToNext: number;
  snowmanLevel: number;
  score: number;
  bestScore: number;
  frostCoins: number;
  kills: number;
  uniqueEnemiesSeen: number;
  comboCount: number;
  comboMultiplier: number;
  comboTimerRatio: number; // 0..1
  focusAuraTier: number;
  focusAuraLabel: string;
  dashCooldownRatio: number; // 0..1 (0 = ready)
  weatherKind: WeatherKind;
  weatherLabel: string;
  weatherEffectLabel: string;
  weatherEnemySpeedMult: number;
  equippedProps: EquippedProp[];
  unlockedModInventory: PropModId[];
  pendingChoices: UpgradeChoice[];
  nearbyPrompt: string | null;
  eliteCallout: string | null;
  eliteWave: EliteWaveAlert | null;
  bossName: string | null;
  bossHpRatio: number | null;
  muted: boolean;
  highestUnlockedLevel: number;
  discoveredEnemyIds: number[];
  maxComboRun: number;
}

export interface PersistentSave {
  bestScore: number;
  highestUnlockedLevel: number;
  discoveredEnemyIds: number[];
  totalKills: number;
}
