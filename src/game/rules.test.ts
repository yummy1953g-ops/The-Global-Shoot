import test from 'node:test';
import assert from 'node:assert/strict';
import { ANIME_FAMILY_IDS, ENEMY_CATALOG, getEnemySpec, pickAnimeEliteEnemy, pickEnemyForWave } from './enemyCatalog';
import { WINTER_LEVELS, getWinterLevel } from './levelCatalog';
import { PROP_CATALOG, PROP_MOD_CATALOG } from './propCatalog';
import {
  attachModToProp,
  circleOverlapDist,
  computePropStats,
  computeWeatherParams,
  createInitialWeatherState,
  generateUpgradeChoices,
  getComboMultiplier,
  getXpToNextLevel,
  loadPersistentSave,
  mapScreenJoystickToIso,
  rankUpEquippedProp,
  registerComboHit,
  savePersistentData,
  tickComboState,
  tickWeatherState,
  upgradeEquippedProp,
} from './rules';
import type { EquippedProp } from './types';

test('Enemy catalog contains 390 unique enemies including 5 anime families with unique names, abilities, and composite genomes', () => {
  assert.ok(ENEMY_CATALOG.length >= 250, `Expected >= 250 enemies, got ${ENEMY_CATALOG.length}`);
  assert.equal(ENEMY_CATALOG.length, 390);

  const ids = new Set<number>();
  const names = new Set<string>();
  const slugs = new Set<string>();
  const animStyles = new Set<string>();
  const abilities = new Set<string>();

  for (const enemy of ENEMY_CATALOG) {
    assert.ok(!ids.has(enemy.id), `Duplicate id ${enemy.id}`);
    assert.ok(!names.has(enemy.name), `Duplicate enemy name ${enemy.name}`);
    assert.ok(!slugs.has(enemy.slug), `Duplicate slug ${enemy.slug}`);
    assert.ok(enemy.genome.partCount >= 4, `Enemy ${enemy.name} must have composite 4+ part mesh`);
    assert.ok(enemy.baseHp > 0 && enemy.baseSpeed > 0);
    ids.add(enemy.id);
    names.add(enemy.name);
    slugs.add(enemy.slug);
    animStyles.add(enemy.animStyle);
    abilities.add(enemy.abilityId);
  }

  assert.equal(animStyles.size, 16);
  assert.equal(abilities.size, 25);
  assert.equal(getEnemySpec(389).id, 389);

  for (const animeFam of ANIME_FAMILY_IDS) {
    const count = ENEMY_CATALOG.filter((e) => e.family === animeFam).length;
    assert.equal(count, 26, `Expected 26 foes in anime family ${animeFam}`);
  }

  const elite = pickAnimeEliteEnemy(0.5, () => 0.42);
  assert.ok(ANIME_FAMILY_IDS.includes(elite.family));
  assert.ok(elite.tier >= 3);
});

test('Combo multiplier scales smoothly and decays cleanly on timer expiry', () => {
  assert.equal(getComboMultiplier(0), 1.0);
  assert.equal(getComboMultiplier(2), 1.25);
  assert.equal(getComboMultiplier(10), 2.0);
  assert.equal(getComboMultiplier(35), 5.0);
  assert.equal(getComboMultiplier(85), 10.0);

  let combo = { count: 0, timer: 0, maxWindow: 4.2, maxComboReached: 0 };
  combo = registerComboHit(combo, 6, 1.0);
  assert.equal(combo.count, 6);
  assert.equal(combo.maxComboReached, 6);
  assert.equal(combo.timer, 5.2);

  combo = tickComboState(combo, 2.0);
  assert.equal(combo.count, 6);
  assert.ok(Math.abs(combo.timer - 3.2) < 1e-6);

  combo = tickComboState(combo, 4.0);
  assert.equal(combo.count, 0);
  assert.equal(combo.timer, 0);
  assert.equal(combo.maxComboReached, 6);
});

test('Prop ranking, upgrades, and modifications modify computed stats accurately', () => {
  let props: EquippedProp[] = [{ propId: 'birch_sling', rank: 1, level: 1, mods: [] }];
  const baseStats = computePropStats(props[0], 1.0);

  // Upgrade level 1 -> 5 -> Rank 2
  for (let i = 0; i < 4; i++) {
    props = upgradeEquippedProp(props, 'birch_sling');
  }
  assert.equal(props[0].level, 5);
  assert.equal(props[0].rank, 1);

  props = upgradeEquippedProp(props, 'birch_sling');
  assert.equal(props[0].rank, 2);
  assert.equal(props[0].level, 1);

  props = rankUpEquippedProp(props, 'birch_sling');
  assert.equal(props[0].rank, 3);

  props = attachModToProp(props, 'birch_sling', 'overclock');
  props = attachModToProp(props, 'birch_sling', 'heavy_avalanche');
  props = attachModToProp(props, 'birch_sling', 'ricochet'); // replaces oldest when full (max 2)
  assert.deepEqual(props[0].mods, ['heavy_avalanche', 'ricochet']);

  const upgradedStats = computePropStats(props[0], 5.0);
  assert.ok(upgradedStats.damage > baseStats.damage * 1.8);
  assert.equal(upgradedStats.ricochetBounces, 2);
  assert.ok(upgradedStats.knockback > baseStats.knockback);
});

test('Upgrade choices always return 3 valid distinct options', () => {
  const props: EquippedProp[] = [{ propId: 'birch_sling', rank: 1, level: 1, mods: [] }];
  const choices = generateUpgradeChoices(props, PROP_MOD_CATALOG.map((m) => m.id), () => 0.37);
  assert.equal(choices.length, 3);
  const uniqueIds = new Set(choices.map((c) => c.id));
  assert.equal(uniqueIds.size, 3);
  assert.ok(PROP_CATALOG.length >= 12);
});

test('Winter level progression catalog, XP curve, wave picks, and save storage work cleanly', () => {
  assert.equal(WINTER_LEVELS.length, 5);
  assert.equal(getWinterLevel(99).index, 4);
  assert.ok(getXpToNextLevel(5) > getXpToNextLevel(1));

  const picked = pickEnemyForWave(WINTER_LEVELS[0].allowedFamilies, 0.5, () => 0.42);
  assert.ok(WINTER_LEVELS[0].allowedFamilies.includes(picked.family));

  assert.ok(circleOverlapDist(0, 0, 1, 1.5, 0, 1) > 0);
  assert.equal(circleOverlapDist(0, 0, 1, 5, 0, 1), 0);

  const mem = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => { mem.set(k, v); },
  };
  savePersistentData(
    { bestScore: 12450, highestUnlockedLevel: 3, discoveredEnemyIds: [1, 14, 259], totalKills: 92 },
    mockStorage,
  );
  const loaded = loadPersistentSave(mockStorage);
  assert.equal(loaded.bestScore, 12450);
  assert.equal(loaded.highestUnlockedLevel, 3);
  assert.deepEqual(loaded.discoveredEnemyIds, [1, 14, 259]);
});

test('Mobile joystick maps screen axes to isometric movement directions accurately', () => {
  const dead = mapScreenJoystickToIso(0.02, -0.02);
  assert.equal(dead.x, 0);
  assert.equal(dead.z, 0);

  const up = mapScreenJoystickToIso(0, -1);
  assert.ok(up.x < -0.7 && up.z < -0.7);

  const right = mapScreenJoystickToIso(1, 0);
  assert.ok(right.x > 0.7 && right.z < -0.7);
});

test('Dynamic weather system transitions periodically and modulates enemy movement speed', () => {
  let weather = createInitialWeatherState('light_flurries');
  let params = computeWeatherParams(weather);
  assert.equal(params.kind, 'light_flurries');
  assert.equal(params.enemySpeedMult, 1.0);

  // Advance past light_flurries (18s) -> snow_squall
  let res = tickWeatherState(weather, 18.1);
  assert.equal(res.changed, true);
  weather = res.state;
  assert.equal(weather.currentKind, 'snow_squall');

  // Mid-transition (1.5s into 3.0s crossfade) blends smoothly between 1.0 and 0.88
  res = tickWeatherState(weather, 1.5);
  assert.equal(res.changed, false);
  weather = res.state;
  params = computeWeatherParams(weather);
  assert.ok(params.enemySpeedMult < 1.0 && params.enemySpeedMult > 0.88);
  assert.ok(params.windX > 2.0);

  // Advance to heavy_blizzard -> slows enemies cleanly (-28%)
  res = tickWeatherState(weather, 17.0);
  assert.equal(res.changed, true);
  weather = res.state;
  assert.equal(weather.currentKind, 'heavy_blizzard');
  res = tickWeatherState(weather, 3.5);
  weather = res.state;
  params = computeWeatherParams(weather);
  assert.ok(Math.abs(params.enemySpeedMult - 0.72) < 1e-5);
  assert.equal(params.snowDensityRatio, 1.0);

  // Advance to crisp_sunbreak -> slightly faster enemies (+8%) and clear air
  res = tickWeatherState(weather, 17.0);
  assert.equal(res.changed, true);
  weather = res.state;
  assert.equal(weather.currentKind, 'crisp_sunbreak');
  res = tickWeatherState(weather, 3.5);
  weather = res.state;
  params = computeWeatherParams(weather);
  assert.ok(Math.abs(params.enemySpeedMult - 1.08) < 1e-5);
  assert.ok(params.snowDensityRatio < 0.35);
});

test('All prop, mod, stage, and HUD art asset mappings resolve to extracted public files', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { GAME_ART_ASSETS, getModIconPath, getPropIconPath, getStageThumbnailPath } = await import('./assetIcons');

  const checkPublicAsset = (webPath: string) => {
    const diskPath = path.resolve(process.cwd(), 'public', webPath.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing extracted asset file: ${diskPath}`);
  };

  for (const prop of PROP_CATALOG) {
    checkPublicAsset(getPropIconPath(prop.id));
  }
  for (const mod of PROP_MOD_CATALOG) {
    checkPublicAsset(getModIconPath(mod.id));
  }
  for (let i = 0; i < WINTER_LEVELS.length; i++) {
    checkPublicAsset(getStageThumbnailPath(i));
  }
  for (const val of Object.values(GAME_ART_ASSETS)) {
    checkPublicAsset(val);
  }
});

