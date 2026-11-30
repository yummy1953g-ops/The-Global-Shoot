import type { PropModId } from './types';

// Maps props, mods, winter stages, and UI badges to cleanly cropped icons from the Snow Man Survivor art sheet
const PROP_ICON_MAP: Record<string, string> = {
  birch_sling: '/assets/extracted/icon-snowball.png',
  hearth_lantern: '/assets/extracted/icon-ember.png',
  peppermint_cane: '/assets/extracted/icon-candycane.png',
  frost_tophat: '/assets/extracted/icon-shard.png',
  clockwork_globe: '/assets/extracted/icon-rocket.png',
  pinecone_mortar: '/assets/extracted/icon-gift.png',
  starlight_bell: '/assets/extracted/icon-wand.png',
  ginger_buckler: '/assets/extracted/icon-mace.png',
  aurora_prism: '/assets/extracted/icon-shard.png',
  woolen_scarf: '/assets/extracted/icon-crown.png',
  cocoa_thermos: '/assets/extracted/icon-thermos.png',
  sleigh_chimes: '/assets/extracted/icon-horn.png',
};

const MOD_ICON_MAP: Record<PropModId, string> = {
  ricochet: '/assets/extracted/icon-shard.png',
  cryo_shatter: '/assets/extracted/snowflake.png',
  vampiric_frost: '/assets/extracted/icon-heart.png',
  overclock: '/assets/extracted/icon-lightning.png',
  heavy_avalanche: '/assets/extracted/icon-mace.png',
  combo_linked: '/assets/extracted/icon-crown.png',
  homing_aurora: '/assets/extracted/icon-wand.png',
  gilded_spark: '/assets/extracted/icon-gem.png',
};

export function getPropIconPath(propId: string): string {
  return PROP_ICON_MAP[propId] ?? '/assets/extracted/icon-snowball.png';
}

export function getModIconPath(modId: PropModId): string {
  return MOD_ICON_MAP[modId] ?? '/assets/extracted/icon-gem.png';
}

export function getStageThumbnailPath(levelIndex: number): string {
  const clamped = Math.max(0, Math.min(4, Math.floor(levelIndex)));
  return `/assets/extracted/stage-${clamped + 1}.png`;
}

export const GAME_ART_ASSETS = {
  titleVignette: '/assets/extracted/title-vignette.png',
  heroPortrait: '/assets/extracted/hero-portrait.png',
  heroVictory: '/assets/extracted/hero-victory.png',
  coin: '/assets/extracted/coin.png',
  crystal: '/assets/extracted/crystal.png',
  star: '/assets/extracted/star.png',
  snowflake: '/assets/extracted/snowflake.png',
  flame: '/assets/extracted/flame.png',
  crown: '/assets/extracted/icon-crown.png',
  weaponStaff: '/assets/extracted/wpn-staff.png',
  weaponHammer: '/assets/extracted/wpn-hammer.png',
  weaponArcane: '/assets/extracted/wpn-arcane.png',
};
