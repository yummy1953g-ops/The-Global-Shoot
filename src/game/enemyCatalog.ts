import type {
  AppendageStyle,
  BodyProfile,
  CrownStyle,
  EnemyAbilityId,
  EnemyAnimStyle,
  EnemyFamilyId,
  EnemySpec,
  MovementPolicy,
  TelegraphStyle,
} from './types';

interface FamilyBlueprint {
  id: EnemyFamilyId;
  label: string;
  bodyProfiles: BodyProfile[];
  crowns: CrownStyle[];
  appendages: AppendageStyle[];
  primaryColors: number[];
  secondaryColors: number[];
  accentColors: number[];
  eyeColor: number;
  animStyles: EnemyAnimStyle[];
  abilities: EnemyAbilityId[];
  policies: MovementPolicy[];
  roughness: number;
  metalness: number;
  chibiRatio?: number;
  hasAuraRing?: boolean;
  visorSlit?: boolean;
  prefixes: string[];
  nouns: string[];
}

const FAMILIES: FamilyBlueprint[] = [
  {
    id: 'frost_sprites',
    label: 'Frost Sprites',
    bodyProfiles: ['conical_spire', 'wisp_cloak', 'sphere_stacked'],
    crowns: ['icicle_crown', 'halo_ring', 'wizard_cone', 'none'],
    appendages: ['frost_wings', 'orbit_shards', 'scarf_tail'],
    primaryColors: [0xa5f3fc, 0x7dd3fc, 0xe0f2fe, 0xbae6fd],
    secondaryColors: [0x38bdf8, 0x0ea5e9, 0x818cf8, 0x67e8f9],
    accentColors: [0xfef08a, 0xffffff, 0xc084fc, 0x22d3ee],
    eyeColor: 0x0f172a,
    animStyles: ['flutter_glide', 'hover_orbit', 'spin_whirl', 'hop_bob'],
    abilities: ['frost_bolt', 'blink_step', 'chill_aura', 'snow_nova', 'orbit_flank'],
    policies: ['kiter_ranged', 'orbiter', 'chaser'],
    roughness: 0.35,
    metalness: 0.15,
    prefixes: [
      'Icicle', 'Rime', 'Glacier', 'Sleet', 'Aurora', 'Hail', 'Flurry', 'Powder', 'Crystal', 'Frost',
      'Boreal', 'Shimmer', 'Chilly', 'Cryo', 'Snowdrift', 'Sparkle', 'Glaze', 'Polar', 'Nieve', 'Tundra',
      'Perma', 'Zephyr', 'Whisper', 'Twinkle', 'Starfrost', 'Winter',
    ],
    nouns: [
      'Imp', 'Wisp', 'Pixie', 'Sprite', 'Mote', 'Darter', 'Glimmer', 'Sylph', 'Fairy', 'Chiller',
      'Jester', 'Breeze', 'Weaver', 'Spark', 'Flicker', 'Skimmer', 'Dancer', 'Pip', 'Nymph', 'Wink',
      'Dart', 'Spire', 'Twirler', 'Glint', 'Puff', 'Fae',
    ],
  },
  {
    id: 'timber_critters',
    label: 'Timber Critters',
    bodyProfiles: ['sphere_stacked', 'horned_brute', 'dome_crab'],
    crowns: ['antlers', 'earmuffs', 'none', 'top_hat'],
    appendages: ['twig_arms', 'scarf_tail', 'claw_pincers'],
    primaryColors: [0x854d0e, 0xa16207, 0x78350f, 0xd97706],
    secondaryColors: [0xfef3c7, 0xe7e5e4, 0x166534, 0x9a3412],
    accentColors: [0xef4444, 0x22c55e, 0xfbbf24, 0xf97316],
    eyeColor: 0x1c1917,
    animStyles: ['hop_bob', 'gallop_lean', 'skitter_scurry', 'waddle_sway'],
    abilities: ['dash_lunge', 'leap_slam', 'burrow_ambush', 'boomerang_throw', 'berserk_enrage'],
    policies: ['charger', 'chaser', 'orbiter'],
    roughness: 0.85,
    metalness: 0.05,
    prefixes: [
      'Pinecone', 'Acorn', 'Cedar', 'Bramble', 'Snowy', 'Birch', 'Spruce', 'Chestnut', 'Mossy', 'Fir',
      'Redwood', 'Maple', 'Hazel', 'Thistle', 'Alder', 'Rowan', 'Juniper', 'Larch', 'Balsam', 'Willow',
      'Hickory', 'Hemlock', 'Sable', 'Timber', 'Aspen', 'Briar',
    ],
    nouns: [
      'Prowler', 'Badger', 'Stag', 'Fox', 'Owlkin', 'Hare', 'Stoat', 'Marten', 'Lynx', 'Vole',
      'Squirrel', 'Mink', 'Wolverine', 'Grouse', 'Porcupine', 'Beaver', 'Elk', 'Marmot', 'Ferret', 'Chipmunk',
      'Otter', 'Caribou', 'Raven', 'Weasel', 'Boarling', 'Ranger',
    ],
  },
  {
    id: 'hearthlings',
    label: 'Gingerbread Hearthlings',
    bodyProfiles: ['ginger_slab', 'sphere_stacked', 'drum_automaton'],
    crowns: ['top_hat', 'wizard_cone', 'earmuffs', 'icicle_crown'],
    appendages: ['scarf_tail', 'twig_arms', 'ice_buckler', 'cape_drape'],
    primaryColors: [0xb45309, 0x92400e, 0xd97706, 0x78350f],
    secondaryColors: [0xfef2f2, 0xfecaca, 0xffffff, 0xfde68a],
    accentColors: [0xf43f5e, 0x22c55e, 0xfacc15, 0x38bdf8],
    eyeColor: 0x451a03,
    animStyles: ['waddle_sway', 'march_stomp', 'hop_bob', 'pendulum_tick'],
    abilities: ['ember_trail', 'heal_allies', 'mortar_lob', 'boomerang_throw', 'snow_nova'],
    policies: ['chaser', 'kiter_ranged', 'turret_area'],
    roughness: 0.78,
    metalness: 0.08,
    prefixes: [
      'Burnt', 'Icing', 'Peppermint', 'Cinnamon', 'Cocoa', 'Nutmeg', 'Sugar', 'Molasses', 'Clove', 'Butterscotch',
      'Caramel', 'Toffee', 'Vanilla', 'Marzipan', 'Chestnut', 'Shortbread', 'Gingersnap', 'Honey', 'Cardamom', 'Maple',
      'Fudge', 'Praline', 'Frosted', 'Spiced', 'Glazed', 'Toasted',
    ],
    nouns: [
      'Crumb', 'Bruiser', 'Lancer', 'Golem', 'Mage', 'Baker', 'Cracker', 'Cookie', 'Biscuit', 'Sprinter',
      'Guard', 'Puff', 'Swirler', 'Piper', 'Monk', 'Chemist', 'Brawler', 'Scribe', 'Tender', 'Hearthguard',
      'Chanter', 'Whisker', 'Kneader', 'Juggernaut', 'Pipkin', 'Friar',
    ],
  },
  {
    id: 'toybox_automata',
    label: 'Toybox Automata',
    bodyProfiles: ['drum_automaton', 'conical_spire', 'sphere_stacked'],
    crowns: ['windup_key', 'top_hat', 'knight_helm', 'lantern_cap'],
    appendages: ['cannon_arms', 'ice_buckler', 'orbit_shards', 'twig_arms'],
    primaryColors: [0xdc2626, 0x1d4ed8, 0x047857, 0xca8a04],
    secondaryColors: [0xfef08a, 0xe2e8f0, 0xfbbf24, 0x94a3b8],
    accentColors: [0xf59e0b, 0x38bdf8, 0xf43f5e, 0xa855f7],
    eyeColor: 0x020617,
    animStyles: ['pendulum_tick', 'march_stomp', 'spin_whirl', 'waddle_sway'],
    abilities: ['mortar_lob', 'frost_bolt', 'shield_front', 'summon_minions', 'dash_lunge'],
    policies: ['turret_area', 'shielded_vanguard', 'kiter_ranged'],
    roughness: 0.28,
    metalness: 0.72,
    prefixes: [
      'Tin', 'Clockwork', 'Wind-up', 'Brass', 'Porcelain', 'Copper', 'Gear', 'Spring', 'Cog', 'Velvet',
      'Painted', 'Lacquered', 'Pewter', 'Silver', 'Wooden', 'Enamel', 'Automaton', 'Musical', 'Carousel', 'Sleigh',
      'Tinker', 'Spark', 'Pendulum', 'Piston', 'Keyed', 'Festive',
    ],
    nouns: [
      'Nutcracker', 'Penguin', 'Drummer', 'Sleighbot', 'Jester', 'Soldier', 'Sentinel', 'Bugler', 'Spinner', 'Automaton',
      'Grenadier', 'Watchman', 'Clown', 'Tinkerer', 'Puppet', 'Cavalier', 'Piper', 'Chimer', 'Roller', 'Cannon',
      'Sentry', 'Harlequin', 'Cadet', 'Valet', 'Conductor', 'Mechanist',
    ],
  },
  {
    id: 'crystal_elementals',
    label: 'Crystal Elementals',
    bodyProfiles: ['faceted_crystal', 'conical_spire', 'horned_brute'],
    crowns: ['crystal_crest', 'icicle_crown', 'halo_ring'],
    appendages: ['orbit_shards', 'frost_wings', 'ice_buckler'],
    primaryColors: [0x06b6d4, 0x3b82f6, 0x8b5cf6, 0x14b8a6],
    secondaryColors: [0xcffafe, 0xe0e7ff, 0xf0abfc, 0x99f6e4],
    accentColors: [0xffffff, 0x67e8f9, 0xf472b6, 0xfde047],
    eyeColor: 0xecfeff,
    animStyles: ['hover_orbit', 'spin_whirl', 'slither_weave', 'float_bob_pulse'],
    abilities: ['split_on_death', 'snow_nova', 'thorns_carapace', 'shield_allies', 'pull_vortex'],
    policies: ['orbiter', 'turret_area', 'shielded_vanguard'],
    roughness: 0.16,
    metalness: 0.45,
    prefixes: [
      'Quartz', 'Prism', 'Sapphire', 'Permafrost', 'Diamond', 'Amethyst', 'Beryl', 'Topaz', 'Opal', 'Glacial',
      'Cobalt', 'Azure', 'Faceted', 'Refracted', 'Crystalline', 'Alabaster', 'Tourmaline', 'Zircon', 'Lapis', 'Tanzanite',
      'Shatter', 'Kyanite', 'Aquamarine', 'Moonstone', 'Starlight', 'Geode',
    ],
    nouns: [
      'Sentinel', 'Shardling', 'Monolith', 'Wyrm', 'Titan', 'Pillar', 'Golem', 'Cluster', 'Obelisk', 'Spire',
      'Watcher', 'Prism', 'Warden', 'Resonator', 'Fragment', 'Beacon', 'Vortex', 'Bastion', 'Scion', 'Aegis',
      'Slicer', 'Seeker', 'Core', 'Sovereign', 'Archon', 'Vessel',
    ],
  },
  {
    id: 'snow_beasts',
    label: 'Snow Beasts',
    bodyProfiles: ['horned_brute', 'sphere_stacked', 'dome_crab'],
    crowns: ['twin_horns', 'antlers', 'earmuffs', 'none'],
    appendages: ['claw_pincers', 'cape_drape', 'scarf_tail'],
    primaryColors: [0xf1f5f9, 0xe2e8f0, 0xcbd5e1, 0xdbeafe],
    secondaryColors: [0x64748b, 0x475569, 0x93c5fd, 0x7c2d12],
    accentColors: [0xef4444, 0x38bdf8, 0xf59e0b, 0xf8fafc],
    eyeColor: 0x991b1b,
    animStyles: ['shamble_lurch', 'gallop_lean', 'hop_bob', 'waddle_sway'],
    abilities: ['leap_slam', 'dash_lunge', 'berserk_enrage', 'thorns_carapace', 'pull_vortex'],
    policies: ['charger', 'chaser', 'shielded_vanguard'],
    roughness: 0.9,
    metalness: 0.04,
    prefixes: [
      'Yeti', 'Woolly', 'Tundra', 'Avalanche', 'Glacial', 'Polar', 'Blizzard', 'Alpine', 'Feral', 'Borean',
      'Siberian', 'Whiteout', 'Howling', 'Shaggy', 'Timber', 'Summit', 'Crag', 'Crevasse', 'Raging', 'Elder',
      'Frostmane', 'Icefang', 'Snowhorn', 'Berg', 'Drift', 'Winterfur',
    ],
    nouns: [
      'Cub', 'Ram', 'Ursine', 'Boar', 'Mammoth', 'Sasquatch', 'Beast', 'Hound', 'Wolf', 'Yak',
      'Bison', 'Mauler', 'Charger', 'Bruiser', 'Stalker', 'Prowler', 'Tusk', 'Crusher', 'Howler', 'Brute',
      'Colossus', 'Bellow', 'Tracker', 'Gnawer', 'Rammer', 'Warden',
    ],
  },
  {
    id: 'lantern_phantoms',
    label: 'Lantern Phantoms',
    bodyProfiles: ['wisp_cloak', 'conical_spire', 'faceted_crystal'],
    crowns: ['lantern_cap', 'halo_ring', 'wizard_cone', 'none'],
    appendages: ['cape_drape', 'orbit_shards', 'frost_wings'],
    primaryColors: [0x334155, 0x1e293b, 0x312e81, 0x0f766e],
    secondaryColors: [0xfbbf24, 0xf59e0b, 0x5eead4, 0xc084fc],
    accentColors: [0xfef08a, 0xf97316, 0x2dd4bf, 0xe879f9],
    eyeColor: 0xfde047,
    animStyles: ['float_bob_pulse', 'slither_weave', 'flutter_glide', 'hover_orbit'],
    abilities: ['blink_step', 'magnet_drain', 'ember_trail', 'pull_vortex', 'heal_allies'],
    policies: ['orbiter', 'kiter_ranged', 'chaser'],
    roughness: 0.42,
    metalness: 0.28,
    prefixes: [
      'Wickless', 'Candle', 'Frostbite', 'Boreal', 'Solstice', 'Tallow', 'Ember', 'Twilight', 'Midnight', 'Lantern',
      'Hollow', 'Gloom', 'Vesper', 'Dusk', 'Flicker', 'Phantom', 'Soot', 'Cinder', 'Spectral', 'Moonlit',
      'Shadow', 'Waxen', 'Hearth', 'Chill', 'Wandering', 'Whispering',
    ],
    nouns: [
      'Shade', 'Wraith', 'Spectre', 'Banshee', 'Reaper', 'Apparition', 'Lamplighter', 'Ghost', 'Spirit', 'Haunt',
      'Drifter', 'Beacon', 'Mourner', 'Siren', 'Glimmer', 'Shroud', 'Vessel', 'Guide', 'Whisperer', 'Keeper',
      'Flicker', 'Seer', 'Echo', 'Watcher', 'Herald', 'Omen',
    ],
  },
  {
    id: 'arctic_slimes',
    label: 'Arctic Crustaceans & Slimes',
    bodyProfiles: ['dome_crab', 'sphere_stacked', 'faceted_crystal'],
    crowns: ['none', 'icicle_crown', 'crystal_crest', 'halo_ring'],
    appendages: ['claw_pincers', 'orbit_shards', 'scarf_tail'],
    primaryColors: [0x22d3ee, 0x34d399, 0x60a5fa, 0x818cf8],
    secondaryColors: [0xa5f3fc, 0x6ee7b7, 0xbfdbfe, 0xc7d2fe],
    accentColors: [0xf43f5e, 0xfacc15, 0xffffff, 0xfb7185],
    eyeColor: 0x0f172a,
    animStyles: ['skitter_scurry', 'hop_bob', 'slither_weave', 'spin_whirl'],
    abilities: ['split_on_death', 'chill_aura', 'burrow_ambush', 'thorns_carapace', 'boomerang_throw'],
    policies: ['chaser', 'orbiter', 'charger'],
    roughness: 0.14,
    metalness: 0.1,
    prefixes: [
      'Slush', 'Cryo', 'Permafrost', 'Hailstone', 'Glacier', 'Brine', 'Fjord', 'Tidal', 'Sleet', 'Icicle',
      'Rime', 'Kelp', 'Coral', 'Frosted', 'Arctic', 'Polar', 'Nacre', 'Gelid', 'Chilled', 'Iceberg',
      'Snowmelt', 'Benthic', 'Pelagic', 'Crystal', 'Frost', 'Subzero',
    ],
    nouns: [
      'Blob', 'Jelly', 'Crab', 'Urchin', 'Nautilus', 'Crawdad', 'Lobster', 'Slime', 'Ooze', 'Puddle',
      'Scuttler', 'Hermit', 'Shellback', 'Pincer', 'Barnacle', 'Anemone', 'Starfish', 'Crawler', 'Glob', 'Squid',
      'Trilobite', 'Whelk', 'Sponge', 'Mite', 'Isopod', 'Krakenling',
    ],
  },
  {
    id: 'winter_knights',
    label: 'Winter Knights & Sentinels',
    bodyProfiles: ['drum_automaton', 'horned_brute', 'faceted_crystal'],
    crowns: ['knight_helm', 'icicle_crown', 'twin_horns', 'top_hat'],
    appendages: ['ice_buckler', 'cape_drape', 'cannon_arms', 'orbit_shards'],
    primaryColors: [0x475569, 0x334155, 0x1e3a8a, 0x0f172a],
    secondaryColors: [0x94a3b8, 0xe2e8f0, 0x60a5fa, 0x38bdf8],
    accentColors: [0xfacc15, 0x38bdf8, 0xf43f5e, 0xa855f7],
    eyeColor: 0x38bdf8,
    animStyles: ['march_stomp', 'shamble_lurch', 'pendulum_tick', 'gallop_lean'],
    abilities: ['shield_front', 'shield_allies', 'dash_lunge', 'leap_slam', 'snow_nova'],
    policies: ['shielded_vanguard', 'charger', 'chaser'],
    roughness: 0.3,
    metalness: 0.8,
    prefixes: [
      'Sleet', 'Hoarfrost', 'Blizzard', 'Icebound', 'Frostforged', 'Glacial', 'Iron', 'Cobalt', 'Silver', 'Northwind',
      'Avalanche', 'Boreal', 'Vanguard', 'Bastion', 'Winter', 'Steel', 'Tempered', 'Gilded', 'Rimeplate', 'Cryo',
      'Oathbound', 'Tundra', 'Rune', 'Crown', 'Sentinel', 'Polar',
    ],
    nouns: [
      'Squire', 'Halberdier', 'Paladin', 'Bastion', 'Crownbreaker', 'Knight', 'Templar', 'Lancer', 'Bulwark', 'Warden',
      'Champion', 'Cavalier', 'Dragoon', 'Valkyrie', 'Marshal', 'Pikeman', 'Executor', 'Shieldbearer', 'Crusader', 'Garrison',
      'Captain', 'Centurion', 'Juggernaut', 'Guard', 'Chevalier', 'Commander',
    ],
  },
  {
    id: 'solstice_mythics',
    label: 'Solstice Bosses & Mythics',
    bodyProfiles: ['horned_brute', 'faceted_crystal', 'wisp_cloak', 'conical_spire'],
    crowns: ['icicle_crown', 'antlers', 'halo_ring', 'twin_horns', 'knight_helm'],
    appendages: ['frost_wings', 'cape_drape', 'orbit_shards', 'cannon_arms'],
    primaryColors: [0x4c1d95, 0x831843, 0x0c4a6e, 0x14532d],
    secondaryColors: [0xfde047, 0xf472b6, 0x38bdf8, 0x34d399],
    accentColors: [0xffffff, 0xfef08a, 0xfb7185, 0x22d3ee],
    eyeColor: 0xfef08a,
    animStyles: ['hover_orbit', 'float_bob_pulse', 'spin_whirl', 'shamble_lurch'],
    abilities: ['summon_minions', 'snow_nova', 'mortar_lob', 'pull_vortex', 'berserk_enrage'],
    policies: ['turret_area', 'charger', 'kiter_ranged', 'orbiter'],
    roughness: 0.25,
    metalness: 0.65,
    prefixes: [
      'Krampus', 'Boreas', 'Hearthbane', 'Eternity', 'Solstice', 'Abyssal', 'Celestial', 'Primeval', 'Sovereign', 'Mythic',
      'Astral', 'Eldritch', 'Arch', 'Grand', 'Imperial', 'Immortal', 'Apex', 'Dread', 'Radiant', 'Wintertide',
      'Nightfall', 'Dawnfrost', 'Polaris', 'Cryomancer', 'Vortex', 'Titan',
    ],
    nouns: [
      'Herald', 'Regent', 'Dragon', 'Glacier', 'Sovereign', 'Emperor', 'Monarch', 'Overlord', 'Avatar', 'Leviathan',
      'Colossus', 'Archon', 'Deity', 'Behemoth', 'Harbinger', 'Oracle', 'Valkyr', 'Seraph', 'Wyvern', 'Djinn',
      'warden', 'Patron', 'Matriarch', 'Patriarch', 'Paragon', 'Incarnate',
    ],
  },
  {
    id: 'frost_mecha',
    label: 'Frost Mecha Units',
    bodyProfiles: ['mecha_frame', 'drum_automaton', 'samurai_armor'],
    crowns: ['mecha_vfin', 'knight_helm', 'crystal_crest', 'halo_ring'],
    appendages: ['thruster_wings', 'cannon_arms', 'katana_blade', 'ice_buckler'],
    primaryColors: [0xe2e8f0, 0x3b82f6, 0x1e293b, 0x0ea5e9],
    secondaryColors: [0x1e3a8a, 0xf8fafc, 0x38bdf8, 0x64748b],
    accentColors: [0xf59e0b, 0x22d3ee, 0xf43f5e, 0xfde047],
    eyeColor: 0x22d3ee,
    animStyles: ['mecha_thruster_glide', 'march_stomp', 'katana_stance', 'hover_orbit'],
    abilities: ['mecha_missile_salvo', 'iaido_slash_wave', 'shield_front', 'mortar_lob', 'dash_lunge'],
    policies: ['kiter_ranged', 'shielded_vanguard', 'charger'],
    roughness: 0.22,
    metalness: 0.82,
    chibiRatio: 1.18,
    hasAuraRing: true,
    visorSlit: true,
    prefixes: [
      'Aegis-01', 'Valkyrie', 'Cryo-Frame', 'Gundam-Rime', 'Mecha-Zero', 'Orbital', 'Tactical', 'Nova-Core', 'Titanium', 'Hyperion',
      'Subzero', 'Booster', 'Vanguard-X', 'Jetstream', 'Boreal-Mk', 'Glacier-Unit', 'Cobalt-Wing', 'Stratos', 'Aether-Mech', 'Photon',
      'Rail-Frost', 'Aurora-Unit', 'Sentinel-7', 'Sovereign-Mk', 'Apex-Frame', 'Solstice-RX',
    ],
    nouns: [
      'Valkyrie', 'Frame', 'Trooper', 'Breaker', 'Striker', 'Interceptor', 'Dragoon', 'Lancer', 'Gundam', 'Paladin',
      'Bastion', 'Wing', 'Exosuit', 'Buster', 'Gunner', 'Gear', 'Raptor', 'Seraph', 'Knight', 'Titan',
      'Guardian', 'Scout', 'Sniper', 'Enforcer', 'Ace', 'Commandant',
    ],
  },
  {
    id: 'arcane_golems',
    label: 'Arcane Rune Golems',
    bodyProfiles: ['arcane_doll', 'faceted_crystal', 'mecha_frame'],
    crowns: ['crystal_crest', 'halo_ring', 'wizard_cone', 'mecha_vfin'],
    appendages: ['grimoire_orbit', 'orbit_shards', 'thruster_wings', 'ice_buckler'],
    primaryColors: [0x312e81, 0x4c1d95, 0x0f766e, 0x1e293b],
    secondaryColors: [0xc4b5fd, 0x67e8f9, 0xfde68a, 0x99f6e4],
    accentColors: [0xa855f7, 0xfde047, 0x38bdf8, 0xf472b6],
    eyeColor: 0xfde047,
    animStyles: ['anime_hover_cast', 'float_bob_pulse', 'hover_orbit', 'spin_whirl'],
    abilities: ['arcane_magic_circle', 'snow_nova', 'pull_vortex', 'shield_allies', 'heal_allies'],
    policies: ['turret_area', 'orbiter', 'shielded_vanguard'],
    roughness: 0.24,
    metalness: 0.52,
    chibiRatio: 1.24,
    hasAuraRing: true,
    prefixes: [
      'Runic', 'Astral', 'Sigil', 'Chrono', 'Arcana', 'Mana-Forged', 'Aether', 'Starlight', 'Grimoire', 'Celestial',
      'Hexed', 'Orichalcum', 'Mystic', 'Prism-Rune', 'Sanctum', 'Eldritch', 'Lunar', 'Solstice', 'Spellbound', 'Covenant',
      'Chant-Core', 'Obsidian', 'Alchemical', 'Valkyr-Rune', 'Voidfrost', 'Archmage',
    ],
    nouns: [
      'Automaton', 'Golem', 'Idol', 'Doll', 'Keeper', 'Conduit', 'Relic', 'Colossus', 'Mage', 'Vessel',
      'Construct', 'Magus', 'Invoker', 'Oracle', 'Anchor', 'Arbiter', 'Chanter', 'Warden', 'Caster', 'Familiar',
      'Sentinel', 'Tome', 'Monolith', 'Seraph', 'Sovereign', 'Hierophant',
    ],
  },
  {
    id: 'kitsune_yokai',
    label: 'Kitsune & Yokai Spirits',
    bodyProfiles: ['arcane_doll', 'wisp_cloak', 'sphere_stacked'],
    crowns: ['kitsune_ears', 'halo_ring', 'lantern_cap', 'oni_mask'],
    appendages: ['twin_tails', 'scarf_tail', 'frost_wings', 'grimoire_orbit'],
    primaryColors: [0xf8fafc, 0xfecdd3, 0xe0f2fe, 0xfef3c7],
    secondaryColors: [0xf43f5e, 0x2dd4bf, 0xf97316, 0x818cf8],
    accentColors: [0xfef08a, 0x22d3ee, 0xe11d48, 0xc084fc],
    eyeColor: 0xe11d48,
    animStyles: ['kitsune_prance', 'flutter_glide', 'hover_orbit', 'hop_bob'],
    abilities: ['kitsune_fox_fire', 'blink_step', 'orbit_flank', 'arcane_magic_circle', 'magnet_drain'],
    policies: ['orbiter', 'kiter_ranged', 'chaser'],
    roughness: 0.45,
    metalness: 0.15,
    chibiRatio: 1.28,
    hasAuraRing: true,
    prefixes: [
      'Shrine', 'Nine-Tail', 'Foxfire', 'Inari', 'Snow-Yokai', 'Sakura-Frost', 'Tamamo', 'Spirit', 'Lantern-Fox', 'Torii',
      'Haku', 'Kyubi', 'Yuki-Onna', 'Kitsune', 'Miko', 'Tengu-Rime', 'Moon-Fox', 'Obon', 'Bell-Shrine', 'Silver-Tail',
      'Frost-Kami', 'Glimmer-Fox', 'Winter-Tama', 'Star-Miko', 'Boreal-Kami', 'Sacred',
    ],
    nouns: [
      'Kitsune', 'Yokai', 'Miko', 'Spirit', 'Trickster', 'Familiar', 'Dancer', 'Sprite', 'Foxling', 'Phantom',
      'Wisp', 'Shrine-Guard', 'Maiden', 'Acolyte', 'Chanter', 'Tail-Bearer', 'Enchantress', 'Oracle', 'Apparition', 'Pip',
      'Harbinger', 'Messenger', 'Nymph', 'Illusionist', 'Empress', 'Avatar',
    ],
  },
  {
    id: 'frost_samurai',
    label: 'Frost Samurai & Oni',
    bodyProfiles: ['samurai_armor', 'horned_brute', 'mecha_frame'],
    crowns: ['oni_mask', 'knight_helm', 'twin_horns', 'mecha_vfin'],
    appendages: ['katana_blade', 'cape_drape', 'ice_buckler', 'thruster_wings'],
    primaryColors: [0x1e1b4b, 0x7f1d1d, 0x0f172a, 0x164e63],
    secondaryColors: [0xe2e8f0, 0xfca5a5, 0x38bdf8, 0xfde047],
    accentColors: [0x38bdf8, 0xf43f5e, 0xfacc15, 0xffffff],
    eyeColor: 0xf43f5e,
    animStyles: ['katana_stance', 'gallop_lean', 'march_stomp', 'spin_whirl'],
    abilities: ['iaido_slash_wave', 'dash_lunge', 'leap_slam', 'berserk_enrage', 'boomerang_throw'],
    policies: ['charger', 'chaser', 'shielded_vanguard'],
    roughness: 0.34,
    metalness: 0.68,
    chibiRatio: 1.2,
    hasAuraRing: true,
    visorSlit: true,
    prefixes: [
      'Ronin', 'Iaido', 'Kensei', 'Shogun', 'Oni-Frost', 'Muramasa', 'Tachi', 'Battojutsu', 'Crimson-Snow', 'Ashen-Blade',
      'Gale-Slash', 'Yukiguni', 'Kabuto', 'Rime-Daimyo', 'Moon-Cut', 'Blizzard-Oni', 'O-Dachi', 'Hattori', 'Ashigaru', 'Samurai',
      'Katana', 'Kuro-Snow', 'Vortex-Edge', 'Dread-Shogun', 'Celestial-Oni', 'Immortal-Blade',
    ],
    nouns: [
      'Ronin', 'Blademaster', 'Oni', 'Samurai', 'Swordsman', 'Duelist', 'Executioner', 'Warlord', 'Vanguard', 'Slayer',
      'Lancer', 'Guardian', 'Berserker', 'Champion', 'Demon', 'Daimyo', 'General', 'Reaver', 'Striker', 'Kensei',
      'Shogun', 'Ogre', 'Marauder', 'Warden', 'Asura', 'Overlord',
    ],
  },
  {
    id: 'chibi_shinobi',
    label: 'Chibi Mages & Shinobi',
    bodyProfiles: ['arcane_doll', 'wisp_cloak', 'samurai_armor'],
    crowns: ['shinobi_cowl', 'wizard_cone', 'kitsune_ears', 'halo_ring'],
    appendages: ['grimoire_orbit', 'katana_blade', 'twin_tails', 'scarf_tail'],
    primaryColors: [0x312e81, 0x0f172a, 0x581c87, 0x0c4a6e],
    secondaryColors: [0xa5f3fc, 0xf472b6, 0x38bdf8, 0xfde047],
    accentColors: [0xfde047, 0x22d3ee, 0xf43f5e, 0xe879f9],
    eyeColor: 0x38bdf8,
    animStyles: ['anime_hover_cast', 'katana_stance', 'kitsune_prance', 'skitter_scurry'],
    abilities: ['shinobi_afterimage', 'arcane_magic_circle', 'kitsune_fox_fire', 'iaido_slash_wave', 'blink_step'],
    policies: ['orbiter', 'kiter_ranged', 'charger'],
    roughness: 0.36,
    metalness: 0.35,
    chibiRatio: 1.32,
    hasAuraRing: true,
    prefixes: [
      'Chibi', 'Kunoichi', 'Shinobi', 'Mahou', 'Starlight', 'Shadow-Frost', 'Ninjutsu', 'Kunai', 'Mirage', 'Twilight-Art',
      'Boreal-Ninja', 'Ice-Scroll', 'Hex-Witch', 'Crystal-Mage', 'Phantom-Step', 'Snow-Petal', 'Comet', 'Aurora-Witch', 'Rime-Ninja', 'Sylph',
      'Nebula', 'Vesper', 'Midnight-Star', 'Frost-Sensei', 'Lunar-Ninja', 'Grand-Sorceress',
    ],
    nouns: [
      'Shinobi', 'Witch', 'Kunoichi', 'Mage', 'Ninja', 'Enchanter', 'Illusionist', 'Assassin', 'Sorceress', 'Acrobat',
      'Rogue', 'Mystic', 'Caster', 'Stalker', 'Apprentice', 'Trickster', 'Dancer', 'Shadow', 'Scribe', 'Scholar',
      'Starlet', 'Conjurer', 'Master', 'Phantom', 'Prodigy', 'Arch-Ninja',
    ],
  },
];

export const ANIME_FAMILY_IDS: EnemyFamilyId[] = [
  'frost_mecha',
  'arcane_golems',
  'kitsune_yokai',
  'frost_samurai',
  'chibi_shinobi',
];

const ABILITY_META: Record<
  EnemyAbilityId,
  { name: string; desc: string; cd: number; power: number; radius: number; telegraph?: TelegraphStyle }
> = {
  dash_lunge: { name: 'Frost Lunge', desc: 'Telegraphs a crouch and lunges rapidly along line of sight.', cd: 4.2, power: 14, radius: 1.5, telegraph: 'slash_arc' },
  frost_bolt: { name: 'Ice Bolt', desc: 'Fires a chilled crystal projectile from range.', cd: 3.1, power: 10, radius: 0.6 },
  snow_nova: { name: 'Rime Nova', desc: 'Charges a ring telegraph and bursts radial ice shards.', cd: 5.5, power: 13, radius: 4.2, telegraph: 'magic_circle' },
  orbit_flank: { name: 'Cyclone Flank', desc: 'Orbits sideways to surround the snowman before striking.', cd: 3.8, power: 9, radius: 2.0 },
  shield_front: { name: 'Glacier Buckler', desc: 'Front ice shield absorbs 55% frontal projectile damage.', cd: 6.0, power: 0.55, radius: 1.3 },
  split_on_death: { name: 'Fracture Split', desc: 'Shatters into two fast mini-shards when defeated.', cd: 0, power: 2, radius: 1.8 },
  chill_aura: { name: 'Permafrost Aura', desc: 'Radiates an icy ring that slows nearby movement.', cd: 2.2, power: 0.25, radius: 3.4 },
  ember_trail: { name: 'Warm Cinder Trail', desc: 'Drops melting hearth sparks that scorch snow HP.', cd: 2.6, power: 8, radius: 1.4 },
  pull_vortex: { name: 'Blizzard Pull', desc: 'Telegraphs a wind swirl that tugs the snowman inward.', cd: 6.2, power: 5.5, radius: 6.5, telegraph: 'magic_circle' },
  leap_slam: { name: 'Avalanche Leap', desc: 'Springs into the air and slams a snowy shockwave.', cd: 4.8, power: 16, radius: 3.2 },
  heal_allies: { name: 'Cozy Carol', desc: 'Pulses warm harmonic waves restoring nearby allies.', cd: 5.2, power: 18, radius: 4.8, telegraph: 'magic_circle' },
  blink_step: { name: 'Flurry Blink', desc: 'Vanishes in a snow poof and reappears closer.', cd: 4.5, power: 4.5, radius: 1.2 },
  shield_allies: { name: 'Frost Aegis', desc: 'Grants temporary crystal armor to nearby squadmates.', cd: 6.4, power: 0.4, radius: 4.5, telegraph: 'magic_circle' },
  boomerang_throw: { name: 'Icicle Glaive', desc: 'Hurls a spinning ice blade that curves back.', cd: 4.0, power: 11, radius: 0.8, telegraph: 'slash_arc' },
  burrow_ambush: { name: 'Snowdrift Burrow', desc: 'Ducks beneath the snow at high speed before surfacing.', cd: 5.4, power: 1.8, radius: 1.5 },
  thorns_carapace: { name: 'Rime Spines', desc: 'Reflects an icy splinter when struck at close range.', cd: 1.8, power: 7, radius: 2.5 },
  berserk_enrage: { name: 'Whiteout Fury', desc: 'Surges in speed and size when below half health.', cd: 1.0, power: 1.55, radius: 1.4 },
  magnet_drain: { name: 'Static Chill', desc: 'Disrupts nearby combo momentum while humming with frost.', cd: 3.0, power: 0.6, radius: 4.0 },
  mortar_lob: { name: 'Hailstone Mortar', desc: 'Lobs a high-arcing snow bomb onto a target ring.', cd: 4.6, power: 15, radius: 2.4 },
  summon_minions: { name: 'Winter Muster', desc: 'Summons miniature snow sprites to bolster the wave.', cd: 8.5, power: 2, radius: 3.0, telegraph: 'magic_circle' },
  iaido_slash_wave: { name: 'Iaido Frost Slash', desc: 'Projects a blade telegraph lane and unleashes a wide crescent ice wave.', cd: 3.8, power: 15, radius: 1.2, telegraph: 'slash_arc' },
  arcane_magic_circle: { name: 'Rune Magic Circle', desc: 'Inscribes a rotating arcane sigil before firing a 6-way rune burst.', cd: 4.6, power: 13, radius: 4.5, telegraph: 'magic_circle' },
  mecha_missile_salvo: { name: 'Cryo Pod Salvo', desc: 'Locks on and fires a triple-spread volley of cryo missiles.', cd: 4.0, power: 11, radius: 0.9, telegraph: 'slash_arc' },
  kitsune_fox_fire: { name: 'Kitsune Fox-Fire', desc: 'Manifests a shrine magic circle that sends homing spirit wisps.', cd: 4.2, power: 12, radius: 1.1, telegraph: 'magic_circle' },
  shinobi_afterimage: { name: 'Mirage Clone Dash', desc: 'Vanishes in an icy petal flash and hurls triple crescent shurikens.', cd: 3.9, power: 11, radius: 1.3, telegraph: 'slash_arc' },
};

const ANIM_LABELS: Record<EnemyAnimStyle, string> = {
  hop_bob: 'Bouncy Hop',
  waddle_sway: 'Cozy Waddle',
  hover_orbit: 'Orbital Float',
  march_stomp: 'Toybox March',
  slither_weave: 'Serpentine Weave',
  spin_whirl: 'Cyclone Spin',
  gallop_lean: 'Bound & Lean',
  flutter_glide: 'Winged Flutter',
  shamble_lurch: 'Heavy Shamble',
  skitter_scurry: 'Crab Scurry',
  float_bob_pulse: 'Spectral Pulse',
  pendulum_tick: 'Clockwork Tick',
  anime_hover_cast: 'Arcane Float Cast',
  katana_stance: 'Iaido Blade Stance',
  mecha_thruster_glide: 'Mecha Thruster Glide',
  kitsune_prance: 'Kitsune Spirit Prance',
};

function buildCatalog(): EnemySpec[] {
  const list: EnemySpec[] = [];
  const usedNames = new Set<string>();
  let idCounter = 0;

  for (let fIdx = 0; fIdx < FAMILIES.length; fIdx++) {
    const fam = FAMILIES[fIdx];
    const isBossFamily = fam.id === 'solstice_mythics';
    const isAnimeFamily = ANIME_FAMILY_IDS.includes(fam.id);
    for (let sIdx = 0; sIdx < 26; sIdx++) {
      const prefix = fam.prefixes[sIdx];
      const rawNoun = fam.nouns[sIdx];
      const noun = rawNoun.charAt(0).toUpperCase() + rawNoun.slice(1);
      let name = `${prefix} ${noun}`;
      if (usedNames.has(name)) {
        name = `${prefix} ${fam.label.split(' ')[0]} ${noun}`;
      }
      usedNames.add(name);

      const tier = (Math.floor((sIdx / 26) * 5) + 1) as 1 | 2 | 3 | 4 | 5;
      const abilityId = fam.abilities[(sIdx * 3 + fIdx) % fam.abilities.length];
      const abMeta = ABILITY_META[abilityId];
      const animStyle = fam.animStyles[(sIdx + fIdx) % fam.animStyles.length];
      const movementPolicy = fam.policies[(sIdx * 2 + fIdx) % fam.policies.length];

      const bodyProfile = fam.bodyProfiles[(sIdx + fIdx) % fam.bodyProfiles.length];
      const crownStyle = fam.crowns[(sIdx * 2 + 1) % fam.crowns.length];
      const appendageStyle = fam.appendages[(sIdx + 2) % fam.appendages.length];

      const primaryHex = fam.primaryColors[sIdx % fam.primaryColors.length];
      const secondaryHex = fam.secondaryColors[(sIdx + 1) % fam.secondaryColors.length];
      const accentHex = fam.accentColors[(sIdx + 2) % fam.accentColors.length];

      const scale = 0.78 + tier * 0.14 + ((sIdx % 4) * 0.04);
      const stretchY = 0.88 + ((sIdx % 5) * 0.07);
      const partCount = 3 + (crownStyle !== 'none' ? 1 : 0) + 2 + (isAnimeFamily ? 1 : 0);

      const baseHp = Math.round(
        (22 + tier * 20 + fIdx * 4 + sIdx * 1.4) * (isBossFamily ? 1.8 : isAnimeFamily ? 1.18 : 1),
      );
      const baseSpeed = Number(
        (2.2 + ((26 - sIdx) % 6) * 0.25 + (movementPolicy === 'charger' ? 0.5 : 0)).toFixed(2),
      );
      const contactDamage = Math.round(6 + tier * 2.5 + (isBossFamily ? 5 : isAnimeFamily ? 2 : 0));

      list.push({
        id: idCounter,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        name,
        family: fam.id,
        familyLabel: fam.label,
        tier,
        abilityId,
        abilityName: `${abMeta.name} (${tier === 5 ? 'Apex' : `Mk.${tier}`})`,
        abilityDesc: abMeta.desc,
        abilityCooldown: Math.max(1.4, Number((abMeta.cd - tier * 0.18).toFixed(2))),
        abilityPower: Number((abMeta.power * (1 + (tier - 1) * 0.16)).toFixed(2)),
        abilityRadius: Number((abMeta.radius * (1 + (tier - 1) * 0.06)).toFixed(2)),
        animStyle,
        animLabel: ANIM_LABELS[animStyle],
        animFreq: Number((2.2 + ((sIdx * 7 + fIdx) % 11) * 0.32).toFixed(2)),
        animAmp: Number((0.08 + ((sIdx + fIdx * 3) % 7) * 0.025).toFixed(3)),
        movementPolicy,
        baseHp,
        baseSpeed,
        contactDamage,
        xpValue: 6 + tier * 4 + (isBossFamily ? 15 : isAnimeFamily ? 4 : 0),
        scoreValue: 25 + tier * 15 + fIdx * 4,
        genome: {
          bodyProfile,
          crownStyle,
          appendageStyle,
          primaryHex,
          secondaryHex,
          accentHex,
          eyeHex: fam.eyeColor,
          scale: Number(scale.toFixed(2)),
          stretchY: Number(stretchY.toFixed(2)),
          roughnessPrimary: fam.roughness,
          metalnessAccent: fam.metalness,
          partCount,
          chibiRatio: fam.chibiRatio ?? 1.0,
          hasAuraRing: fam.hasAuraRing ?? false,
          visorSlit: fam.visorSlit ?? false,
          telegraphStyle: abMeta.telegraph ?? 'ring',
        },
      });
      idCounter++;
    }
  }

  return list;
}

export const ENEMY_CATALOG: EnemySpec[] = buildCatalog();

export const ENEMY_FAMILY_LABELS: { id: EnemyFamilyId; label: string }[] = FAMILIES.map((f) => ({
  id: f.id,
  label: f.label,
}));

export function getEnemySpec(id: number): EnemySpec {
  return ENEMY_CATALOG[id] ?? ENEMY_CATALOG[0];
}

export function pickEnemyForWave(
  allowedFamilies: EnemyFamilyId[],
  progressRatio: number,
  rand: () => number = Math.random,
): EnemySpec {
  const family = allowedFamilies[Math.floor(rand() * allowedFamilies.length)];
  const pool = ENEMY_CATALOG.filter((e) => e.family === family);
  const maxTier = Math.min(5, Math.max(1, Math.ceil(progressRatio * 5) + (rand() < 0.25 ? 1 : 0)));
  const candidates = pool.filter((e) => e.tier <= maxTier);
  const pickPool = candidates.length > 0 ? candidates : pool;
  return pickPool[Math.floor(rand() * pickPool.length)];
}

export function pickAnimeEliteEnemy(
  progressRatio: number,
  rand: () => number = Math.random,
): EnemySpec {
  const family = ANIME_FAMILY_IDS[Math.floor(rand() * ANIME_FAMILY_IDS.length)];
  const minTier = Math.min(5, Math.max(3, Math.ceil(progressRatio * 4) + 1));
  const pool = ENEMY_CATALOG.filter((e) => e.family === family && e.tier >= minTier);
  const fallback = pool.length > 0 ? pool : ENEMY_CATALOG.filter((e) => e.family === family);
  return fallback[Math.floor(rand() * fallback.length)];
}
