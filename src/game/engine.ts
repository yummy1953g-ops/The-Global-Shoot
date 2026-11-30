import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CozySynthAudio } from './audio';
import { ANIME_FAMILY_IDS, getEnemySpec, pickAnimeEliteEnemy, pickEnemyForWave } from './enemyCatalog';
import { animateEnemyRig, EnemyMeshFactory, type EnemyMeshRig } from './enemyMeshes';
import { getWinterLevel } from './levelCatalog';
import { getPropDefinition, PROP_MOD_CATALOG } from './propCatalog';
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
  rankUpEquippedProp,
  registerComboHit,
  savePersistentData,
  tickComboState,
  tickWeatherState,
  upgradeEquippedProp,
  WEATHER_CATALOG,
  type ComboState,
} from './rules';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import type {
  ComputedWeatherParams,
  EliteWaveAlert,
  EnvChallengeKind,
  EquippedProp,
  GamePhase,
  HudSnapshot,
  PersistentSave,
  PropModId,
  UpgradeChoice,
  WeatherKind,
  WeatherState,
  WinterLevelSpec,
} from './types';
import {
  ARENA_RADIUS,
  buildWinterArena,
  createEnvChallengeMesh,
  createSnowmanRig,
  groundHeightAt,
  type EnvChallengeVisual,
  type SnowmanRig,
  type WorldEnvironment,
} from './worldBuilder';

// Pre-allocated scratch math helpers outside animation loop (zero GC)
const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

interface ActiveEnemy {
  uid: number;
  specId: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  isBoss: boolean;
  isElite: boolean;
  abilityTimer: number;
  telegraphTimer: number;
  hitFlashTimer: number;
  koTimer: number; // > 0 when dying topple animation plays
  slowTimer: number;
  shieldTimer: number;
  orbitSign: number;
  rig: EnemyMeshRig;
}

interface Projectile {
  active: boolean;
  fromEnemy: boolean;
  shape: 'orb' | 'slash';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  knockback: number;
  radius: number;
  life: number;
  pierceLeft: number;
  ricochetLeft: number;
  homing: number;
  shatterOnKill: boolean;
  vampiric: boolean;
  coinMult: number;
  sourcePropId: string;
  isMortar: boolean;
  mesh: THREE.Mesh;
}

interface XpCrystal {
  x: number;
  z: number;
  xp: number;
  coins: number;
  heal: number;
  life: number;
  mesh: THREE.Mesh;
}

interface EnvChallenge {
  id: number;
  kind: EnvChallengeKind;
  x: number;
  z: number;
  radius: number;
  active: boolean;
  cooldown: number;
  telegraphTimer: number;
  warmthTimer: number;
  visual: EnvChallengeVisual;
}

interface RollingBoulder {
  x: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
  mesh: THREE.Mesh;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  colorHex: number;
}

interface DashTrailSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  life: number;
  maxLife: number;
}

export class FrostboundEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private audio = new CozySynthAudio();

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private worldEnv: WorldEnvironment | null = null;
  private snowman: SnowmanRig;
  private enemyFactory: EnemyMeshFactory;

  // Pooled particles (InstancedMesh)
  private snowFlakesMesh: THREE.InstancedMesh;
  private snowFlakePositions: Float32Array;
  private burstMesh: THREE.InstancedMesh;
  private burstPool: Particle[] = [];
  private burstCursor = 0;

  // Pooled Dash Visual Trail (afterimage silhouettes + ground frost wake rings)
  private dashGhostMesh: THREE.InstancedMesh;
  private dashWakeMesh: THREE.InstancedMesh;
  private dashTrailPool: DashTrailSlot[] = [];
  private dashTrailCursor = 0;
  private dashTrailStampTimer = 0;

  // Shared projectile / crystal geometries
  private projGeo = new THREE.SphereGeometry(0.22, 10, 8);
  private slashGeo = new THREE.BoxGeometry(0.95, 0.12, 0.34);
  private crystalGeo = new THREE.OctahedronGeometry(0.22, 0);
  private boulderGeo = new THREE.DodecahedronGeometry(0.85, 0);

  // Simulation state
  private phase: GamePhase = 'title';
  private outcome: 'none' | 'victory' | 'defeat' = 'none';
  private currentLevel: WinterLevelSpec = getWinterLevel(0);
  private save: PersistentSave;
  private discoveredSet = new Set<number>();

  private playerX = 0;
  private playerZ = 0;
  private playerVx = 0;
  private playerVz = 0;
  private playerFacing = 0;
  private distTraveled = 0;
  private playerHp = 100;
  private playerMaxHp = 100;
  private playerSpeedMult = 1;
  private playerInvulnTimer = 0;
  private playerHitFlash = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashBaseCooldown = 2.0;
  private dashDirX = 0;
  private dashDirZ = 1;
  private squashX = 1;
  private squashY = 1;

  private xp = 0;
  private snowmanLevel = 1;
  private score = 0;
  private frostCoins = 0;
  private kills = 0;
  private elapsedTime = 0;
  private spawnTimer = 0.6;
  private eliteSpawnTimer = 8.0;
  private eliteCalloutText: string | null = null;
  private eliteCalloutTimer = 0;
  private eliteWaveId = 0;
  private eliteWaveData: EliteWaveAlert | null = null;
  private bossSpawned = false;
  private hitstopTimer = 0;
  private trauma = 0;
  private simTime = 0;
  private uidCounter = 1;
  private vampiricHitCounter = 0;

  private combo: ComboState = {
    count: 0,
    timer: 0,
    maxWindow: 4.2,
    maxComboReached: 0,
  };
  private weather: WeatherState = createInitialWeatherState('light_flurries');
  private weatherParams: ComputedWeatherParams = computeWeatherParams(this.weather);
  private levelBaseFogColor = new THREE.Color();
  private levelBaseSkyColor = new THREE.Color();
  private weatherTintColor = new THREE.Color();

  private equippedProps: EquippedProp[] = [
    { propId: 'birch_sling', rank: 1, level: 1, mods: [] },
  ];
  private propCooldowns = new Map<string, number>();
  private unlockedMods: PropModId[] = PROP_MOD_CATALOG.map((m) => m.id);
  private pendingChoices: UpgradeChoice[] = [];

  private enemies: ActiveEnemy[] = [];
  private projectiles: Projectile[] = [];
  private crystals: XpCrystal[] = [];
  private challenges: EnvChallenge[] = [];
  private boulders: RollingBoulder[] = [];

  private heldKeys = new Set<string>();
  private justPressed = new Set<string>();
  private virtualMoveX = 0;
  private virtualMoveZ = 0;
  private lastHudPush = 0;
  private lastTime = performance.now();
  private frameId = 0;
  private disposed = false;
  private camPos = new THREE.Vector3(15.5, 19.5, 15.5);
  private camLook = new THREE.Vector3(0, 0.9, 0);

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    autostart: boolean,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.save = loadPersistentSave();
    this.save.discoveredEnemyIds.forEach((id) => this.discoveredSet.add(id));

    // Software WebGL guard
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(36, aspect, 0.5, 160);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // 3-point winter lighting
    this.hemiLight = new THREE.HemisphereLight(0xaed7ff, 0x7c97b8, 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe9c2, 2.1);
    this.sunLight.position.set(16, 26, 12);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.left = -22;
    this.sunLight.shadow.camera.right = 22;
    this.sunLight.shadow.camera.top = 22;
    this.sunLight.shadow.camera.bottom = -22;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 65;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    rimLight.position.set(-14, 10, -16);
    this.scene.add(rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.enemyFactory = new EnemyMeshFactory(this.textures.contactShadowMap);

    // Hero Snowman
    this.snowman = createSnowmanRig(this.textures);
    this.snowman.syncEquippedProps(this.equippedProps);
    this.scene.add(this.snowman.root);

    // Pooled ambient & blizzard snowfall (560 flakes modulated by dynamic weather)
    const flakeCount = 560;
    const flakeGeo = new THREE.OctahedronGeometry(0.085, 0);
    const flakeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 });
    this.snowFlakesMesh = new THREE.InstancedMesh(flakeGeo, flakeMat, flakeCount);
    this.snowFlakesMesh.frustumCulled = false;
    this.snowFlakePositions = new Float32Array(flakeCount * 3);
    for (let i = 0; i < flakeCount; i++) {
      this.snowFlakePositions[i * 3] = (Math.random() - 0.5) * 52;
      this.snowFlakePositions[i * 3 + 1] = Math.random() * 18;
      this.snowFlakePositions[i * 3 + 2] = (Math.random() - 0.5) * 52;
    }
    this.scene.add(this.snowFlakesMesh);

    // Pooled burst particles (180 slots)
    const burstCount = 180;
    const burstGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const burstMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.burstMesh = new THREE.InstancedMesh(burstGeo, burstMat, burstCount);
    this.burstMesh.frustumCulled = false;
    for (let i = 0; i < burstCount; i++) {
      this.burstPool.push({
        active: false,
        x: 0,
        y: -20,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        size: 1,
        colorHex: 0xffffff,
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.burstMesh.setMatrixAt(i, _dummy.matrix);
      _color.setHex(0xffffff);
      this.burstMesh.setColorAt(i, _color);
    }
    this.burstMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.burstMesh);

    // Pooled Dash Afterimage Snowmen + Frost Wake Rings (18 slots, zero GC)
    const trailCount = 18;
    const ghostGeo = new THREE.CapsuleGeometry(0.36, 0.72, 6, 12);
    const ghostMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    this.dashGhostMesh = new THREE.InstancedMesh(ghostGeo, ghostMat, trailCount);
    this.dashGhostMesh.frustumCulled = false;

    const wakeGeo = new THREE.RingGeometry(0.48, 0.86, 18);
    wakeGeo.rotateX(-Math.PI / 2);
    const wakeMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.dashWakeMesh = new THREE.InstancedMesh(wakeGeo, wakeMat, trailCount);
    this.dashWakeMesh.frustumCulled = false;

    for (let i = 0; i < trailCount; i++) {
      this.dashTrailPool.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        yaw: 0,
        life: 0,
        maxLife: 0.36,
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.dashGhostMesh.setMatrixAt(i, _dummy.matrix);
      this.dashWakeMesh.setMatrixAt(i, _dummy.matrix);
      _color.setHex(0x7dd3fc);
      this.dashGhostMesh.setColorAt(i, _color);
    }
    this.dashGhostMesh.instanceMatrix.needsUpdate = true;
    this.dashWakeMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.dashGhostMesh, this.dashWakeMesh);

    this.loadLevelWorld(0);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();

    if (autostart) {
      this.startRun(0);
    } else {
      this.setPhase('title');
      this.pushHud(true);
    }

    this.lastTime = performance.now();
    this.scheduleNextTick();
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);
    window.addEventListener('resize', this.handleResize);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (!this.heldKeys.has(code)) {
      this.justPressed.add(code);
    }
    this.heldKeys.add(code);

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      e.preventDefault();
      this.startRun(this.currentLevel.index);
      return;
    }

    if ((code === 'Escape' || code === 'KeyP') && (this.phase === 'playing' || this.phase === 'paused' || this.phase === 'workshop')) {
      e.preventDefault();
      if (this.phase === 'playing') this.setPhase('paused');
      else if (this.phase === 'paused' || this.phase === 'workshop') this.setPhase('playing');
      return;
    }

    if (code === 'Tab' && (this.phase === 'playing' || this.phase === 'workshop')) {
      e.preventDefault();
      this.setPhase(this.phase === 'playing' ? 'workshop' : 'playing');
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private handleBlur = (): void => {
    this.heldKeys.clear();
    this.justPressed.clear();
    this.virtualMoveX = 0;
    this.virtualMoveZ = 0;
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.heldKeys.clear();
      this.justPressed.clear();
      this.virtualMoveX = 0;
      this.virtualMoveZ = 0;
    }
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private setPhase(next: GamePhase): void {
    this.phase = next;
    if (next === 'gameover') {
      document.body.dataset.state = 'gameover';
    } else if (next === 'paused' || next === 'levelup' || next === 'workshop') {
      document.body.dataset.state = 'paused';
    } else if (next === 'playing') {
      document.body.dataset.state = 'playing';
      this.heldKeys.clear();
      this.justPressed.clear();
    } else {
      document.body.dataset.state = 'title';
    }
    if (next !== 'playing') {
      this.virtualMoveX = 0;
      this.virtualMoveZ = 0;
    }
    this.pushHud(true);
  }

  public setVirtualInput(worldX: number, worldZ: number): void {
    this.virtualMoveX = worldX;
    this.virtualMoveZ = worldZ;
  }

  public triggerDash(): void {
    if (this.phase !== 'playing') return;
    this.justPressed.add('Space');
  }

  public triggerInteract(): void {
    if (this.phase !== 'playing') return;
    this.justPressed.add('KeyE');
  }

  public toggleMute(): void {
    this.audio.toggleMute();
    this.pushHud(true);
  }

  public resumeGame(): void {
    if (this.phase === 'paused' || this.phase === 'workshop') {
      this.audio.unlock();
      this.setPhase('playing');
    }
  }

  public pauseGame(): void {
    if (this.phase === 'playing') {
      this.setPhase('paused');
    }
  }

  public openWorkshop(): void {
    if (this.phase === 'playing' || this.phase === 'paused') {
      this.setPhase('workshop');
    }
  }

  public returnToTitle(): void {
    this.loadLevelWorld(this.currentLevel.index);
    this.setPhase('title');
  }

  public selectTitleLevel(levelIdx: number): void {
    if (levelIdx > this.save.highestUnlockedLevel) return;
    this.loadLevelWorld(levelIdx);
    this.pushHud(true);
  }

  public startRun(levelIdx = this.currentLevel.index): void {
    this.audio.unlock();
    this.outcome = 'none';
    this.loadLevelWorld(levelIdx);
    this.playerX = 0;
    this.playerZ = 0;
    this.playerVx = 0;
    this.playerVz = 0;
    this.playerHp = 100;
    this.playerMaxHp = 100;
    this.playerSpeedMult = 1;
    this.playerInvulnTimer = 0.8;
    this.playerHitFlash = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashBaseCooldown = 2.0;
    this.xp = 0;
    this.snowmanLevel = 1;
    this.score = 0;
    this.frostCoins = 20;
    this.kills = 0;
    this.elapsedTime = 0;
    this.spawnTimer = 0.5;
    const urlParams =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const forceImmediateElite = urlParams?.get('elite') === '1';
    this.eliteSpawnTimer = forceImmediateElite ? 0.25 : 8.0;
    this.eliteCalloutText = null;
    this.eliteCalloutTimer = 0;
    this.eliteWaveData = null;
    this.bossSpawned = false;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.combo = { count: 0, timer: 0, maxWindow: 4.2, maxComboReached: 0 };
    const urlWeather = urlParams?.get('weather') as WeatherKind | null;
    const initialWeather: WeatherKind =
      urlWeather && urlWeather in WEATHER_CATALOG ? urlWeather : 'light_flurries';
    this.weather = createInitialWeatherState(initialWeather);
    this.weatherParams = computeWeatherParams(this.weather);
    this.applyWeatherVisuals();
    this.equippedProps = [{ propId: 'birch_sling', rank: 1, level: 1, mods: [] }];
    this.propCooldowns.clear();
    this.pendingChoices = [];
    this.snowman.syncEquippedProps(this.equippedProps);
    this.snowman.root.position.set(0, groundHeightAt(0, 0), 0);

    // Spawn 5 varied opening wave foes in clear view (including early anime-family mobs)
    const allowedAnime = this.currentLevel.allowedFamilies.filter((f) => ANIME_FAMILY_IDS.includes(f));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.35;
      const r = 7.5 + (i % 2) * 2.5;
      const useAnime = i < 2 && allowedAnime.length > 0;
      const spec = pickEnemyForWave(
        useAnime ? allowedAnime : this.currentLevel.allowedFamilies,
        0.15 + i * 0.08,
      );
      this.spawnEnemyAt(spec.id, Math.cos(a) * r, Math.sin(a) * r, false, false);
    }

    this.setPhase('playing');
  }

  public applyUpgradeChoice(choiceId: string): void {
    const choice = this.pendingChoices.find((c) => c.id === choiceId);
    if (!choice) return;
    this.audio.unlock();
    this.audio.playChallengeTrigger();

    if (choice.kind === 'new_prop' || choice.kind === 'upgrade_prop') {
      if (choice.propId) {
        this.equippedProps = upgradeEquippedProp(this.equippedProps, choice.propId);
      }
    } else if (choice.kind === 'rank_up_prop') {
      if (choice.propId) {
        this.equippedProps = rankUpEquippedProp(this.equippedProps, choice.propId);
      }
    } else if (choice.kind === 'attach_mod') {
      if (choice.propId && choice.modId) {
        this.equippedProps = attachModToProp(this.equippedProps, choice.propId, choice.modId);
      }
    } else if (choice.kind === 'stat_boost') {
      if (choice.statKey === 'maxHp') {
        this.playerMaxHp += 25;
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 30);
      } else if (choice.statKey === 'moveSpeed') {
        this.playerSpeedMult += 0.12;
      } else if (choice.statKey === 'dashCooldown') {
        this.dashBaseCooldown = Math.max(0.75, this.dashBaseCooldown * 0.8);
      }
    }

    this.snowman.syncEquippedProps(this.equippedProps);
    this.pendingChoices = [];
    this.setPhase('playing');
  }

  public workshopUpgradeProp(propId: string): void {
    const cost = 15;
    if (this.frostCoins < cost) return;
    this.frostCoins -= cost;
    this.equippedProps = upgradeEquippedProp(this.equippedProps, propId);
    this.snowman.syncEquippedProps(this.equippedProps);
    this.audio.playLevelUp();
    this.pushHud(true);
  }

  public workshopRankUpProp(propId: string): void {
    const eq = this.equippedProps.find((p) => p.propId === propId);
    if (!eq || eq.rank >= 6) return;
    const cost = 25 * eq.rank;
    if (this.frostCoins < cost) return;
    this.frostCoins -= cost;
    this.equippedProps = rankUpEquippedProp(this.equippedProps, propId);
    this.snowman.syncEquippedProps(this.equippedProps);
    this.audio.playVictory();
    this.pushHud(true);
  }

  public workshopAttachMod(propId: string, modId: PropModId): void {
    const cost = 18;
    if (this.frostCoins < cost) return;
    this.frostCoins -= cost;
    this.equippedProps = attachModToProp(this.equippedProps, propId, modId);
    this.snowman.syncEquippedProps(this.equippedProps);
    this.audio.playChallengeTrigger();
    this.pushHud(true);
  }

  private clearDynamicEntities(): void {
    for (const e of this.enemies) {
      this.scene.remove(e.rig.root);
      e.rig.disposeMaterials();
    }
    this.enemies = [];

    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
      if (!Array.isArray(p.mesh.material)) p.mesh.material.dispose();
    }
    this.projectiles = [];

    for (const c of this.crystals) {
      this.scene.remove(c.mesh);
      if (!Array.isArray(c.mesh.material)) c.mesh.material.dispose();
    }
    this.crystals = [];

    for (const ch of this.challenges) {
      this.scene.remove(ch.visual.group);
    }
    this.challenges = [];

    for (const b of this.boulders) {
      this.scene.remove(b.mesh);
      if (!Array.isArray(b.mesh.material)) b.mesh.material.dispose();
    }
    this.boulders = [];

    for (let i = 0; i < this.dashTrailPool.length; i++) {
      this.dashTrailPool[i].active = false;
      _dummy.position.set(0, -50, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.dashGhostMesh.setMatrixAt(i, _dummy.matrix);
      this.dashWakeMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.dashGhostMesh.instanceMatrix.needsUpdate = true;
    this.dashWakeMesh.instanceMatrix.needsUpdate = true;
  }

  private loadLevelWorld(levelIdx: number): void {
    this.clearDynamicEntities();
    if (this.worldEnv) {
      this.scene.remove(this.worldEnv.group);
      this.worldEnv.dispose();
    }

    this.currentLevel = getWinterLevel(levelIdx);
    this.levelBaseSkyColor.setHex(this.currentLevel.skyColor);
    this.levelBaseFogColor.setHex(this.currentLevel.fogColor);
    this.scene.background = new THREE.Color(this.currentLevel.skyColor);
    this.scene.fog = new THREE.FogExp2(this.currentLevel.fogColor, this.currentLevel.fogDensity);
    this.sunLight.color.setHex(this.currentLevel.sunColor);
    this.sunLight.intensity = this.currentLevel.sunIntensity;
    this.hemiLight.color.setHex(this.currentLevel.hemiSkyColor);
    this.hemiLight.groundColor.setHex(this.currentLevel.hemiGroundColor);

    this.worldEnv = buildWinterArena(this.currentLevel, this.textures);
    this.scene.add(this.worldEnv.group);
    this.applyWeatherVisuals();

    this.spawnEnvironmentalChallenges();
  }

  private applyWeatherVisuals(): void {
    const wp = this.weatherParams;
    this.weatherTintColor.setHex(wp.fogTintHex);
    const stormBlend = Math.max(0, Math.min(0.65, (wp.fogDensityMult - 0.65) * 0.45));

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = this.currentLevel.fogDensity * wp.fogDensityMult;
      this.scene.fog.color.copy(this.levelBaseFogColor).lerp(this.weatherTintColor, stormBlend);
    }
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(this.levelBaseSkyColor).lerp(this.weatherTintColor, stormBlend * 0.8);
    }
    this.sunLight.intensity = this.currentLevel.sunIntensity * wp.sunIntensityMult;
  }

  private spawnEnvironmentalChallenges(): void {
    const counts = this.currentLevel.challengeCounts;
    const specs: { kind: EnvChallengeKind; count: number; minR: number; maxR: number; rad: number }[] = [
      { kind: 'hearth_brazier', count: counts.braziers, minR: 7, maxR: 18, rad: 1.5 },
      { kind: 'thin_ice', count: counts.thinIce, minR: 5, maxR: 19, rad: 2.3 },
      { kind: 'avalanche_boulder', count: counts.boulders, minR: 11, maxR: 22, rad: 1.4 },
      { kind: 'frost_geyser', count: counts.geysers, minR: 6, maxR: 20, rad: 2.1 },
      { kind: 'workshop_shrine', count: counts.shrines, minR: 8, maxR: 17, rad: 1.7 },
      { kind: 'gift_crate', count: counts.crates, minR: 5, maxR: 21, rad: 1.2 },
    ];

    let cid = 1;
    for (const sp of specs) {
      for (let i = 0; i < sp.count; i++) {
        const angle = ((cid * 2.39996 + i * 1.1) % (Math.PI * 2));
        const dist = sp.minR + (((cid * 7 + i * 3) % 10) / 10) * (sp.maxR - sp.minR);
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        const visual = createEnvChallengeMesh(sp.kind, x, z, this.textures);
        this.scene.add(visual.group);
        this.challenges.push({
          id: cid++,
          kind: sp.kind,
          x,
          z,
          radius: sp.rad,
          active: true,
          cooldown: sp.kind === 'frost_geyser' ? 4 + i * 2.2 : 0,
          telegraphTimer: 0,
          warmthTimer: 0,
          visual,
        });
      }
    }
  }

  private spawnEnemyAt(specId: number, x: number, z: number, isBoss: boolean, isElite = false): void {
    const spec = getEnemySpec(specId);
    const rig = this.enemyFactory.createEnemyRig(spec, isElite);
    if (isBoss) {
      rig.root.scale.multiplyScalar(1.65);
    } else if (isElite) {
      rig.root.scale.multiplyScalar(1.36);
    }
    const y = groundHeightAt(x, z);
    rig.root.position.set(x, y, z);
    this.scene.add(rig.root);

    const lvlScale = 1 + this.currentLevel.index * 0.35 + (this.elapsedTime / 60) * 0.25;
    const maxHp = Math.round(spec.baseHp * lvlScale * (isBoss ? 7.5 : isElite ? 2.5 : 1));

    this.enemies.push({
      uid: this.uidCounter++,
      specId: spec.id,
      x,
      z,
      vx: 0,
      vz: 0,
      hp: maxHp,
      maxHp,
      radius: (0.65 * spec.genome.scale) * (isBoss ? 1.55 : isElite ? 1.3 : 1),
      speed: spec.baseSpeed * (isBoss ? 0.92 : isElite ? 1.08 : 1),
      isBoss,
      isElite,
      abilityTimer: isElite ? 1.1 : 1.5 + Math.random() * spec.abilityCooldown,
      telegraphTimer: 0,
      hitFlashTimer: 0,
      koTimer: 0,
      slowTimer: 0,
      shieldTimer: 0,
      orbitSign: Math.random() < 0.5 ? 1 : -1,
      rig,
    });

    if (!this.discoveredSet.has(spec.id)) {
      this.discoveredSet.add(spec.id);
    }
  }

  private emitBurst(x: number, y: number, z: number, count: number, colorHex: number, speed = 5.5): void {
    for (let i = 0; i < count; i++) {
      const p = this.burstPool[this.burstCursor];
      this.burstCursor = (this.burstCursor + 1) % this.burstPool.length;
      const a = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = Math.cos(a) * spd;
      p.vy = 2.0 + Math.random() * speed * 0.8;
      p.vz = Math.sin(a) * spd;
      p.maxLife = 0.28 + Math.random() * 0.32;
      p.life = p.maxLife;
      p.size = 0.7 + Math.random() * 0.9;
      p.colorHex = colorHex;
    }
  }

  private spawnProjectile(opts: {
    fromEnemy: boolean;
    shape?: 'orb' | 'slash';
    x: number;
    y: number;
    z: number;
    vx: number;
    vy?: number;
    vz: number;
    damage: number;
    knockback?: number;
    radius?: number;
    life?: number;
    colorHex: number;
    pierce?: number;
    ricochet?: number;
    homing?: number;
    shatterOnKill?: boolean;
    vampiric?: boolean;
    coinMult?: number;
    sourcePropId?: string;
    isMortar?: boolean;
  }): void {
    const shape = opts.shape ?? 'orb';
    const mat = new THREE.MeshStandardMaterial({
      color: opts.colorHex,
      emissive: opts.colorHex,
      emissiveIntensity: shape === 'slash' ? 0.85 : 0.45,
      roughness: 0.22,
    });
    const mesh = new THREE.Mesh(shape === 'slash' ? this.slashGeo : this.projGeo, mat);
    const r = opts.radius ?? 0.28;
    if (shape === 'slash') {
      mesh.scale.setScalar(r / 0.36);
      mesh.rotation.y = Math.atan2(opts.vx, opts.vz);
    } else {
      mesh.scale.setScalar(r / 0.22);
    }
    mesh.position.set(opts.x, opts.y, opts.z);
    this.scene.add(mesh);

    this.projectiles.push({
      active: true,
      fromEnemy: opts.fromEnemy,
      shape,
      x: opts.x,
      y: opts.y,
      z: opts.z,
      vx: opts.vx,
      vy: opts.vy ?? 0,
      vz: opts.vz,
      damage: opts.damage,
      knockback: opts.knockback ?? 3.5,
      radius: r,
      life: opts.life ?? 1.8,
      pierceLeft: opts.pierce ?? 1,
      ricochetLeft: opts.ricochet ?? 0,
      homing: opts.homing ?? 0,
      shatterOnKill: opts.shatterOnKill ?? false,
      vampiric: opts.vampiric ?? false,
      coinMult: opts.coinMult ?? 1,
      sourcePropId: opts.sourcePropId ?? 'birch_sling',
      isMortar: opts.isMortar ?? false,
      mesh,
    });
  }

  private spawnCrystal(x: number, z: number, xp: number, coins: number, heal = 0): void {
    const mat = new THREE.MeshStandardMaterial({
      color: heal > 0 ? 0x4ade80 : coins > 2 ? 0xfacc15 : 0x38bdf8,
      emissive: heal > 0 ? 0x22c55e : coins > 2 ? 0xeab308 : 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.18,
      metalness: 0.4,
    });
    const mesh = new THREE.Mesh(this.crystalGeo, mat);
    mesh.position.set(x, groundHeightAt(x, z) + 0.35, z);
    this.scene.add(mesh);
    this.crystals.push({ x, z, xp, coins, heal, life: 22, mesh });
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) this.tick();
      });
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.min(Math.max((now - this.lastTime) / 1000, 0.001), 0.12);
    this.lastTime = now;

    // Sub-step clamped at <= 0.04s so collisions never tunnel even at lower FPS
    const steps = Math.ceil(rawDt / 0.04);
    const stepDt = rawDt / steps;

    for (let s = 0; s < steps; s++) {
      this.updateVisualParticles(stepDt);

      if (this.phase === 'title') {
        this.simTime += stepDt;
        this.updateTitleCamera(stepDt);
        this.animateSnowmanIdle(stepDt);
      } else if (this.phase === 'playing') {
        this.updatePlaying(stepDt);
      } else {
        this.updateGameplayCamera(stepDt);
      }
      this.justPressed.clear();
    }

    this.renderer.render(this.scene, this.camera);

    if (now - this.lastHudPush > 110) {
      this.pushHud(false);
    }

    this.scheduleNextTick();
  }

  private updateTitleCamera(dt: number): void {
    const orbitA = this.simTime * 0.22;
    _v3A.set(Math.cos(orbitA) * 14.5, 11.2, Math.sin(orbitA) * 14.5);
    const alpha = 1 - Math.exp(-3 * dt);
    this.camPos.lerp(_v3A, alpha);
    _v3B.set(0, 1.4, 0);
    this.camLook.lerp(_v3B, alpha);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  private animateSnowmanIdle(dt: number): void {
    const y = groundHeightAt(0, 0);
    this.snowman.root.position.set(0, y, 0);
    this.snowman.bodyGroup.position.y = Math.sin(this.simTime * 2.2) * 0.05;
    this.snowman.scarfTail.rotation.z = 0.32 + Math.sin(this.simTime * 3.8) * 0.14;
    this.snowman.orbitPropsGroup.rotation.y += dt * 1.3;
  }

  private updateGameplayCamera(dt: number): void {
    const alpha = 1 - Math.exp(-8 * dt);
    _v3A.set(this.playerX + 15.5, 19.5, this.playerZ + 15.5);
    this.camPos.lerp(_v3A, alpha);
    _v3B.set(this.playerX, 0.9, this.playerZ);
    this.camLook.lerp(_v3B, alpha);

    // Trauma-squared screen shake
    const shakeMag = this.trauma * this.trauma * 0.75;
    this.trauma = Math.max(0, this.trauma - dt * 2.4);
    const sx = shakeMag > 0.001 ? (Math.random() - 0.5) * shakeMag : 0;
    const sz = shakeMag > 0.001 ? (Math.random() - 0.5) * shakeMag : 0;

    // Subtle FOV speed kick during dash
    const targetFov = this.dashTimer > 0 ? 38.8 : 36;
    if (Math.abs(this.camera.fov - targetFov) > 0.02) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 14, dt);
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.set(this.camPos.x + sx, this.camPos.y, this.camPos.z + sz);
    this.camera.lookAt(this.camLook);
  }

  private stampDashTrail(): void {
    const slot = this.dashTrailPool[this.dashTrailCursor];
    this.dashTrailCursor = (this.dashTrailCursor + 1) % this.dashTrailPool.length;
    slot.active = true;
    slot.x = this.playerX;
    slot.y = groundHeightAt(this.playerX, this.playerZ);
    slot.z = this.playerZ;
    slot.yaw = this.playerFacing;
    slot.maxLife = 0.36;
    slot.life = slot.maxLife;
  }

  private updateVisualParticles(dt: number): void {
    // Update snowfall modulated by active weather wind, density, and fall speed
    const wp = this.weatherParams;
    const count = this.snowFlakePositions.length / 3;
    const activeCount = Math.max(1, Math.round(count * wp.snowDensityRatio));
    const windMag = Math.hypot(wp.windX, wp.windZ);
    const windYaw = windMag > 0.2 ? Math.atan2(wp.windX, wp.windZ) : 0;
    const windTilt = Math.min(0.85, windMag * 0.065);
    const stretch = 1 + Math.min(2.6, windMag * 0.2);

    for (let i = 0; i < count; i++) {
      if (i >= activeCount) {
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.snowFlakesMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      const idx = i * 3;
      const swirl = Math.sin(this.simTime * 1.4 + i * 0.7) * (0.4 + windMag * 0.12);
      this.snowFlakePositions[idx] += (wp.windX + swirl) * dt;
      this.snowFlakePositions[idx + 1] -= (wp.snowFallSpeed + (i % 4) * 0.45) * dt;
      this.snowFlakePositions[idx + 2] += (wp.windZ + Math.cos(this.simTime * 1.2 + i) * 0.35) * dt;

      if (this.snowFlakePositions[idx + 1] < 0) {
        this.snowFlakePositions[idx] = this.playerX + (Math.random() - 0.5) * 52;
        this.snowFlakePositions[idx + 1] = 16 + Math.random() * 4;
        this.snowFlakePositions[idx + 2] = this.playerZ + (Math.random() - 0.5) * 52;
      }

      // Wrap horizontally relative to player so strong blizzard wind stays dense across view
      const dx = this.snowFlakePositions[idx] - this.playerX;
      if (dx > 26) this.snowFlakePositions[idx] -= 52;
      else if (dx < -26) this.snowFlakePositions[idx] += 52;

      const dz = this.snowFlakePositions[idx + 2] - this.playerZ;
      if (dz > 26) this.snowFlakePositions[idx + 2] -= 52;
      else if (dz < -26) this.snowFlakePositions[idx + 2] += 52;

      _dummy.position.set(
        this.snowFlakePositions[idx],
        this.snowFlakePositions[idx + 1],
        this.snowFlakePositions[idx + 2],
      );
      if (windMag > 3.0) {
        _dummy.rotation.set(windTilt, windYaw, 0);
        _dummy.scale.set(wp.snowScale * 0.85, wp.snowScale * 0.85, wp.snowScale * stretch);
      } else {
        _dummy.rotation.set(this.simTime + i, this.simTime * 0.7, 0);
        _dummy.scale.setScalar(wp.snowScale);
      }
      _dummy.updateMatrix();
      this.snowFlakesMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.snowFlakesMesh.instanceMatrix.needsUpdate = true;

    // Update burst pool
    let anyBurstChanged = false;
    for (let i = 0; i < this.burstPool.length; i++) {
      const p = this.burstPool[i];
      if (!p.active) continue;
      anyBurstChanged = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.burstMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.size * (p.life / p.maxLife);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.life * 6, p.life * 4, 0);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      this.burstMesh.setMatrixAt(i, _dummy.matrix);
      _color.setHex(p.colorHex);
      this.burstMesh.setColorAt(i, _color);
    }
    if (anyBurstChanged) {
      this.burstMesh.instanceMatrix.needsUpdate = true;
      if (this.burstMesh.instanceColor) this.burstMesh.instanceColor.needsUpdate = true;
    }

    // Update Dash Trail Ghosts + Ground Wake Rings
    let anyTrailChanged = false;
    for (let i = 0; i < this.dashTrailPool.length; i++) {
      const g = this.dashTrailPool[i];
      if (!g.active) continue;
      anyTrailChanged = true;
      g.life -= dt;
      if (g.life <= 0) {
        g.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.dashGhostMesh.setMatrixAt(i, _dummy.matrix);
        this.dashWakeMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      const ratio = g.life / g.maxLife;
      // Afterimage silhouette shrinks smoothly & lifts slightly
      _dummy.position.set(g.x, g.y + 0.78 + (1 - ratio) * 0.25, g.z);
      _dummy.rotation.set(0, g.yaw, 0);
      _dummy.scale.set(0.75 * ratio, 0.92 * ratio, 0.75 * ratio);
      _dummy.updateMatrix();
      this.dashGhostMesh.setMatrixAt(i, _dummy.matrix);
      _color.setHex(ratio > 0.5 ? 0xbae6fd : 0x38bdf8);
      this.dashGhostMesh.setColorAt(i, _color);

      // Ground frost wake expands outward then vanishes
      const wakeScale = 0.75 + (1 - ratio) * 1.45;
      _dummy.position.set(g.x, g.y + 0.04, g.z);
      _dummy.rotation.set(0, g.yaw, 0);
      _dummy.scale.set(wakeScale, 1, wakeScale);
      _dummy.updateMatrix();
      this.dashWakeMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (anyTrailChanged) {
      this.dashGhostMesh.instanceMatrix.needsUpdate = true;
      this.dashWakeMesh.instanceMatrix.needsUpdate = true;
      if (this.dashGhostMesh.instanceColor) this.dashGhostMesh.instanceColor.needsUpdate = true;
    }
  }

  private updatePlaying(realDt: number): void {
    this.simTime += realDt;
    this.playerHitFlash = Math.max(0, this.playerHitFlash - realDt);
    this.playerInvulnTimer = Math.max(0, this.playerInvulnTimer - realDt);

    // Hitstop pauses gameplay simulation while keeping flashes & camera shake alive
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= realDt;
      this.updateGameplayCamera(realDt);
      return;
    }

    const dt = realDt;
    this.elapsedTime += dt;

    if (this.eliteCalloutTimer > 0) {
      this.eliteCalloutTimer -= dt;
      if (this.eliteCalloutTimer <= 0) {
        this.eliteCalloutText = null;
        this.eliteWaveData = null;
        this.pushHud(true);
      } else if (this.eliteWaveData) {
        this.eliteWaveData.progressRatio = Math.max(0, Math.min(1, this.eliteCalloutTimer / 3.6));
      }
    }

    // Periodic dynamic weather transition
    const weatherTick = tickWeatherState(this.weather, dt);
    this.weather = weatherTick.state;
    this.weatherParams = computeWeatherParams(this.weather);
    this.applyWeatherVisuals();
    if (weatherTick.changed) {
      const isStorm =
        this.weather.currentKind === 'snow_squall' ||
        this.weather.currentKind === 'heavy_blizzard';
      this.audio.playWeatherShift(isStorm);
      this.pushHud(true);
    }

    // Combo decay (Woolen Knit Scarf extends combo decay window!)
    const hasScarf = this.equippedProps.some((p) => p.propId === 'woolen_scarf');
    const prevCount = this.combo.count;
    this.combo = tickComboState(this.combo, dt);
    if (prevCount > 0 && this.combo.count === 0) {
      this.pushHud(true);
    }

    // 1. Movement & Dash (keyboard + mobile virtual joystick)
    let ix = this.virtualMoveX;
    let iz = this.virtualMoveZ;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) { ix -= 1; iz -= 1; }
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) { ix += 1; iz += 1; }
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) { ix -= 1; iz += 1; }
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) { ix += 1; iz -= 1; }

    const inputLen = Math.hypot(ix, iz);
    if (inputLen > 1) {
      ix /= inputLen;
      iz /= inputLen;
    }
    if (inputLen > 0.08) {
      this.dashDirX = ix / Math.max(1, inputLen);
      this.dashDirZ = iz / Math.max(1, inputLen);
      const dLen = Math.hypot(this.dashDirX, this.dashDirZ);
      if (dLen > 0.01) {
        this.dashDirX /= dLen;
        this.dashDirZ /= dLen;
      }
    }

    // Check thin ice speed boost
    let onIce = false;
    for (const ch of this.challenges) {
      if (ch.kind === 'thin_ice' && ch.active) {
        if (Math.hypot(this.playerX - ch.x, this.playerZ - ch.z) < ch.radius) {
          onIce = true;
          break;
        }
      }
    }

    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if ((this.justPressed.has('Space') || this.justPressed.has('ShiftLeft')) && this.dashCooldown <= 0) {
      this.dashTimer = 0.26;
      this.dashCooldown = this.dashBaseCooldown;
      this.dashTrailStampTimer = 0;
      this.playerInvulnTimer = Math.max(this.playerInvulnTimer, 0.32);
      this.squashX = 0.8;
      this.squashY = 1.26;
      this.audio.playDash();
      this.stampDashTrail();
      this.emitBurst(this.playerX, 0.6, this.playerZ, 12, 0xa5f3fc, 6.2);

      // Dash trail prop drops freezing frost blooms
      if (hasScarf) {
        this.damageEnemiesInRadius(this.playerX, this.playerZ, 3.6, 26, 5.5, 'woolen_scarf', 0xef4444);
      }
    }

    const baseSpeed = 6.8 * this.playerSpeedMult * (onIce ? 1.35 : 1.0);
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.playerVx = this.dashDirX * baseSpeed * 2.6;
      this.playerVz = this.dashDirZ * baseSpeed * 2.6;
      this.dashTrailStampTimer -= dt;
      if (this.dashTrailStampTimer <= 0) {
        this.dashTrailStampTimer = 0.032;
        this.stampDashTrail();
        this.emitBurst(
          this.playerX - this.dashDirX * 0.45,
          0.45,
          this.playerZ - this.dashDirZ * 0.45,
          3,
          0xbae6fd,
          3.4,
        );
      }
    } else {
      const accel = 1 - Math.exp(-14 * dt);
      this.playerVx = THREE.MathUtils.lerp(this.playerVx, ix * baseSpeed, accel);
      this.playerVz = THREE.MathUtils.lerp(this.playerVz, iz * baseSpeed, accel);
    }

    this.playerX += this.playerVx * dt;
    this.playerZ += this.playerVz * dt;

    // Clamp to circular clearing perimeter
    const pr = Math.hypot(this.playerX, this.playerZ);
    if (pr > ARENA_RADIUS - 0.8) {
      const s = (ARENA_RADIUS - 0.8) / pr;
      this.playerX *= s;
      this.playerZ *= s;
    }

    const stepDist = Math.hypot(this.playerVx * dt, this.playerVz * dt);
    this.distTraveled += stepDist;
    if (Math.hypot(this.playerVx, this.playerVz) > 0.35) {
      const targetYaw = Math.atan2(this.playerVx, this.playerVz);
      let diff = targetYaw - this.playerFacing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerFacing += diff * (1 - Math.exp(-14 * dt));
    }

    // Damped squash & stretch + gait-synced bounce
    this.squashX = THREE.MathUtils.damp(this.squashX, 1, 12, dt);
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 12, dt);
    const groundY = groundHeightAt(this.playerX, this.playerZ);
    this.snowman.root.position.set(this.playerX, groundY, this.playerZ);
    this.snowman.root.rotation.y = this.playerFacing;
    this.snowman.bodyGroup.scale.set(this.squashX, this.squashY, this.squashX);
    this.snowman.bodyGroup.position.y = Math.abs(Math.sin(this.distTraveled * 2.1)) * 0.14;
    this.snowman.scarfTail.rotation.z = 0.32 + Math.sin(this.simTime * 5 + this.distTraveled) * 0.22;
    this.snowman.orbitPropsGroup.rotation.y += dt * 1.9;

    // Snowman hit flash
    for (const m of this.snowman.snowMats) {
      if (this.playerHitFlash > 0) {
        m.emissive.setHex(0xf43f5e);
        m.emissiveIntensity = 0.85;
      } else {
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      }
    }

    // Sun shadow follows player
    this.sunLight.position.set(this.playerX + 16, 26, this.playerZ + 12);
    this.sunLight.target.position.set(this.playerX, 0, this.playerZ);
    this.sunLight.target.updateMatrixWorld();

    // 2. Equipped Props Auto-Combat
    this.updateEquippedProps(dt);

    // 3. Environmental Challenges
    this.updateEnvironmentalChallenges(dt);

    // 4. Rolling Avalanche Boulders
    this.updateRollingBoulders(dt);

    // 5. Wave Spawner & Boss Encounter
    this.updateSpawner(dt);

    // 6. Enemies AI, Telegraphs, Abilities & Animations
    this.updateEnemies(dt);

    // 7. Projectiles & Pickups
    this.updateProjectiles(dt);
    this.updateCrystals(dt);

    // 8. Camera
    this.updateGameplayCamera(dt);
  }

  private updateEquippedProps(dt: number): void {
    const comboMult = getComboMultiplier(this.combo.count);

    for (const eq of this.equippedProps) {
      const def = getPropDefinition(eq.propId);
      const stats = computePropStats(eq, comboMult);
      const curCd = (this.propCooldowns.get(eq.propId) ?? 0) - dt;
      if (curCd > 0) {
        this.propCooldowns.set(eq.propId, curCd);
        continue;
      }
      this.propCooldowns.set(eq.propId, stats.cooldown);

      // Cocoa Thermos heals slowly on trigger
      if (def.kind === 'steam_regen' && this.playerHp < this.playerMaxHp) {
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 1);
      }

      if (def.kind === 'warm_aura' || def.kind === 'steam_regen' || def.kind === 'magnet_chime') {
        const hitAny = this.damageEnemiesInRadius(
          this.playerX,
          this.playerZ,
          stats.range,
          stats.damage,
          stats.knockback * 0.45,
          eq.propId,
          def.accentHex,
          stats.coinBonusMult,
          stats.shatterOnKill,
          stats.vampiricOnTen,
        );
        if (hitAny > 0) {
          this.emitBurst(this.playerX, 0.7, this.playerZ, 5, def.accentHex, 3.2);
        }
        continue;
      }

      if (def.kind === 'melee_sweep') {
        this.damageEnemiesInRadius(
          this.playerX,
          this.playerZ,
          stats.range,
          stats.damage,
          stats.knockback * 1.4,
          eq.propId,
          def.accentHex,
          stats.coinBonusMult,
          stats.shatterOnKill,
          stats.vampiricOnTen,
        );
        this.emitBurst(this.playerX, 0.9, this.playerZ, 8, def.accentHex, 5.2);
        this.audio.playThrow(0.82);
        continue;
      }

      if (def.kind === 'orbit_turret' || def.kind === 'orbit_buckler') {
        const count = Math.max(2, stats.projectileCount);
        for (let k = 0; k < count; k++) {
          const ang = this.simTime * 2.6 + (k / count) * Math.PI * 2;
          const ox = this.playerX + Math.cos(ang) * stats.range;
          const oz = this.playerZ + Math.sin(ang) * stats.range;
          this.damageEnemiesInRadius(
            ox,
            oz,
            1.25,
            stats.damage,
            stats.knockback,
            eq.propId,
            def.accentHex,
            stats.coinBonusMult,
            stats.shatterOnKill,
            stats.vampiricOnTen,
          );
        }
        continue;
      }

      // Targeted projectile props
      const target = this.findNearestEnemy(this.playerX, this.playerZ, stats.range + 4);
      if (!target) continue;

      const dx = target.x - this.playerX;
      const dz = target.z - this.playerZ;
      const baseAng = Math.atan2(dz, dx);
      const count = stats.projectileCount;
      const spread = count > 1 ? 0.22 : 0;

      this.audio.playThrow(1 + Math.min(0.3, eq.rank * 0.04));

      for (let i = 0; i < count; i++) {
        const offset = count === 1 ? 0 : (i - (count - 1) / 2) * spread;
        const ang = baseAng + offset;
        const speed = def.kind === 'prism_beam' ? 21 : def.kind === 'mortar_bomb' ? 11 : 14.5;
        this.spawnProjectile({
          fromEnemy: false,
          x: this.playerX,
          y: 1.05,
          z: this.playerZ,
          vx: Math.cos(ang) * speed,
          vy: def.kind === 'mortar_bomb' ? 6.5 : 0,
          vz: Math.sin(ang) * speed,
          damage: stats.damage,
          knockback: stats.knockback,
          radius: def.kind === 'mortar_bomb' ? 0.42 : 0.34,
          life: def.kind === 'prism_beam' ? 1.1 : 1.6,
          colorHex: def.accentHex,
          pierce: def.kind === 'prism_beam' ? stats.pierce + 2 : stats.pierce,
          ricochet: stats.ricochetBounces,
          homing: stats.homingStrength,
          shatterOnKill: stats.shatterOnKill,
          vampiric: stats.vampiricOnTen,
          coinMult: stats.coinBonusMult,
          sourcePropId: eq.propId,
          isMortar: def.kind === 'mortar_bomb',
        });
      }
    }
  }

  private findNearestEnemy(x: number, z: number, maxRange: number, excludeUid = -1): ActiveEnemy | null {
    let best: ActiveEnemy | null = null;
    let bestDistSq = maxRange * maxRange;
    for (const e of this.enemies) {
      if (e.koTimer > 0 || e.uid === excludeUid) continue;
      const d2 = (e.x - x) * (e.x - x) + (e.z - z) * (e.z - z);
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        best = e;
      }
    }
    return best;
  }

  private updateEnvironmentalChallenges(dt: number): void {
    const interactPressed = this.justPressed.has('KeyE');

    for (const ch of this.challenges) {
      const dist = Math.hypot(this.playerX - ch.x, this.playerZ - ch.z);
      ch.cooldown = Math.max(0, ch.cooldown - dt);

      if (ch.kind === 'hearth_brazier') {
        if (ch.warmthTimer > 0) {
          ch.warmthTimer -= dt;
          ch.visual.coreMat.emissiveIntensity = 1.6 + Math.sin(this.simTime * 12) * 0.4;
          ch.visual.telegraphRing.visible = true;
          ch.visual.telegraphRing.scale.setScalar(1.9);
          // Burn nearby enemies
          if (Math.floor((ch.warmthTimer + dt) * 2) !== Math.floor(ch.warmthTimer * 2)) {
            this.damageEnemiesInRadius(ch.x, ch.z, 4.3, 18, 2.0, 'hearth_lantern', 0xfb923c);
          }
          if (ch.warmthTimer <= 0) {
            ch.visual.telegraphRing.visible = false;
            ch.visual.coreMat.emissiveIntensity = 0.2;
          }
        } else if (ch.cooldown <= 0 && (dist < ch.radius + 0.8 && (interactPressed || this.dashTimer > 0))) {
          ch.warmthTimer = 6.0;
          ch.cooldown = 12.0;
          this.audio.playChallengeTrigger();
          this.emitBurst(ch.x, 1.0, ch.z, 14, 0xfb923c, 5.0);
        }
      } else if (ch.kind === 'thin_ice') {
        if (ch.active && dist < ch.radius && this.dashTimer > 0) {
          // Shatter ice into freezing sinkhole!
          ch.active = false;
          ch.cooldown = 14.0;
          ch.visual.coreMat.color.setHex(0x0c4a6e);
          ch.visual.coreMat.opacity = 0.72;
          this.audio.playHit(true);
          this.emitBurst(ch.x, 0.3, ch.z, 16, 0x7dd3fc, 6.0);
          for (const e of this.enemies) {
            if (Math.hypot(e.x - ch.x, e.z - ch.z) < 4.5) {
              e.slowTimer = 4.0;
              this.applyDamageToEnemy(e, 24, 0, 0, 'ice_crack', 0x38bdf8);
            }
          }
        } else if (!ch.active) {
          // Freezing pool slows enemies passing through
          for (const e of this.enemies) {
            if (Math.hypot(e.x - ch.x, e.z - ch.z) < ch.radius) {
              e.slowTimer = Math.max(e.slowTimer, 0.6);
            }
          }
          if (ch.cooldown <= 0) {
            ch.active = true;
            ch.visual.coreMat.color.setHex(0xffffff);
            ch.visual.coreMat.opacity = 0.85;
          }
        }
      } else if (ch.kind === 'avalanche_boulder') {
        if (ch.active && dist < ch.radius + 0.7 && (interactPressed || this.dashTimer > 0)) {
          ch.active = false;
          ch.cooldown = 16.0;
          ch.visual.indicatorMesh.visible = false;
          this.audio.playChallengeTrigger();
          this.trauma = Math.min(1, this.trauma + 0.35);

          // Launch rolling boulder outward toward enemies or away from player
          let dx = ch.x - this.playerX;
          let dz = ch.z - this.playerZ;
          const len = Math.max(0.01, Math.hypot(dx, dz));
          dx /= len;
          dz /= len;
          const bMesh = new THREE.Mesh(
            this.boulderGeo,
            new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 }),
          );
          bMesh.position.set(ch.x, groundHeightAt(ch.x, ch.z) + 0.85, ch.z);
          this.scene.add(bMesh);
          this.boulders.push({ x: ch.x, z: ch.z, vx: dx * 13.5, vz: dz * 13.5, life: 3.4, mesh: bMesh });
        } else if (!ch.active && ch.cooldown <= 0) {
          ch.active = true;
          ch.visual.indicatorMesh.visible = true;
        }
      } else if (ch.kind === 'frost_geyser') {
        if (ch.telegraphTimer > 0) {
          ch.telegraphTimer -= dt;
          ch.visual.telegraphRing.visible = true;
          const pulse = 1 + (1 - ch.telegraphTimer / 0.9) * 0.6;
          ch.visual.telegraphRing.scale.setScalar(pulse);
          if (ch.telegraphTimer <= 0) {
            ch.visual.telegraphRing.visible = false;
            ch.cooldown = 9.5;
            this.emitBurst(ch.x, 0.8, ch.z, 18, 0x67e8f9, 7.0);
            // Hits enemies AND knocks back careless player
            this.damageEnemiesInRadius(ch.x, ch.z, 3.3, 32, 8.0, 'frost_geyser', 0x67e8f9);
            if (dist < 2.5 && this.playerInvulnTimer <= 0) {
              this.damagePlayer(9, ch.x, ch.z);
            }
          }
        } else if (ch.cooldown <= 0 && dist < 12) {
          ch.telegraphTimer = 0.9;
          this.audio.playTelegraph();
        }
      } else if (ch.kind === 'workshop_shrine') {
        ch.visual.indicatorMesh.rotation.y += dt * 1.8;
        ch.visual.telegraphRing.visible = ch.cooldown <= 0;
        if (ch.cooldown <= 0 && dist < ch.radius + 0.6 && interactPressed) {
          ch.cooldown = 28.0;
          this.audio.playLevelUp();
          this.frostCoins += 25;
          this.setPhase('workshop');
        }
      } else if (ch.kind === 'gift_crate') {
        if (ch.active && dist < ch.radius + 0.5) {
          ch.active = false;
          ch.cooldown = 22.0;
          ch.visual.group.visible = false;
          this.audio.playChallengeTrigger();
          this.emitBurst(ch.x, 0.7, ch.z, 14, 0xfacc15, 5.5);
          this.spawnCrystal(ch.x + 0.5, ch.z, 22, 8, 12);
          this.spawnCrystal(ch.x - 0.5, ch.z, 18, 6, 0);
        } else if (!ch.active && ch.cooldown <= 0) {
          ch.active = true;
          ch.visual.group.visible = true;
        }
      }
    }
  }

  private updateRollingBoulders(dt: number): void {
    for (let i = this.boulders.length - 1; i >= 0; i--) {
      const b = this.boulders[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.mesh.position.set(b.x, groundHeightAt(b.x, b.z) + 0.85, b.z);
      b.mesh.rotation.x += dt * 7;
      b.mesh.rotation.z += dt * 5;

      this.damageEnemiesInRadius(b.x, b.z, 1.85, 55, 11, 'avalanche_boulder', 0xe2e8f0);

      if (b.life <= 0 || Math.hypot(b.x, b.z) > ARENA_RADIUS + 1) {
        this.emitBurst(b.x, 0.8, b.z, 12, 0xf8fafc, 5.5);
        this.scene.remove(b.mesh);
        if (!Array.isArray(b.mesh.material)) b.mesh.material.dispose();
        this.boulders.splice(i, 1);
      }
    }
  }

  private updateSpawner(dt: number): void {
    const progress = Math.min(1, this.elapsedTime / this.currentLevel.durationSeconds);

    // Spawn Level Boss when timer hits 88%
    if (!this.bossSpawned && progress >= 0.88) {
      this.bossSpawned = true;
      const ang = Math.random() * Math.PI * 2;
      this.spawnEnemyAt(
        this.currentLevel.bossEnemyId,
        Math.cos(ang) * 19,
        Math.sin(ang) * 19,
        true,
      );
      this.audio.playTelegraph();
      this.pushHud(true);
    }

    // Check victory condition (survived full duration AND boss defeated)
    if (progress >= 1 && this.bossSpawned && !this.enemies.some((e) => e.isBoss && e.koTimer === 0)) {
      this.triggerVictory();
      return;
    }

    this.spawnTimer -= dt;
    const cap = Math.round(this.currentLevel.maxActiveEnemies * (0.45 + progress * 0.55));
    if (this.spawnTimer <= 0 && this.enemies.length < cap) {
      const interval = Math.max(0.38, this.currentLevel.spawnIntervalBase * (1 - progress * 0.52));
      this.spawnTimer = interval;

      const batch = progress > 0.55 ? 2 : 1;
      for (let i = 0; i < batch; i++) {
        const ang = Math.random() * Math.PI * 2;
        const r = 17 + Math.random() * 6;
        const sx = THREE.MathUtils.clamp(this.playerX + Math.cos(ang) * r, -(ARENA_RADIUS - 2), ARENA_RADIUS - 2);
        const sz = THREE.MathUtils.clamp(this.playerZ + Math.sin(ang) * r, -(ARENA_RADIUS - 2), ARENA_RADIUS - 2);
        const spec = pickEnemyForWave(this.currentLevel.allowedFamilies, progress);
        this.spawnEnemyAt(spec.id, sx, sz, false, false);
      }
    }

    // Periodic Elite Anime Wave Spawn (1 Anime Elite Champion + 2 Anime Escorts + Screen Shake + Cut-In Callout)
    this.eliteSpawnTimer -= dt;
    if (this.eliteSpawnTimer <= 0 && this.enemies.length < cap + 4) {
      this.eliteSpawnTimer = 25.0;
      const spec = pickAnimeEliteEnemy(progress);
      const ang = Math.random() * Math.PI * 2;
      const r = 8.2 + Math.random() * 2.4;
      const sx = THREE.MathUtils.clamp(this.playerX + Math.cos(ang) * r, -(ARENA_RADIUS - 2), ARENA_RADIUS - 2);
      const sz = THREE.MathUtils.clamp(this.playerZ + Math.sin(ang) * r, -(ARENA_RADIUS - 2), ARENA_RADIUS - 2);
      this.spawnEnemyAt(spec.id, sx, sz, false, true);

      // Spawn 2 matching anime escort units flanking the champion
      const escortOffsets = [-0.36, 0.36];
      for (const off of escortOffsets) {
        const escortSpec = pickEnemyForWave([spec.family], Math.max(0.25, progress));
        const ex = THREE.MathUtils.clamp(
          this.playerX + Math.cos(ang + off) * (r + 1.4),
          -(ARENA_RADIUS - 2),
          ARENA_RADIUS - 2,
        );
        const ez = THREE.MathUtils.clamp(
          this.playerZ + Math.sin(ang + off) * (r + 1.4),
          -(ARENA_RADIUS - 2),
          ARENA_RADIUS - 2,
        );
        this.spawnEnemyAt(escortSpec.id, ex, ez, false, false);
      }

      // Heavy Elite Anime Wave screen shake, FOV kick, audio sting & HUD cut-in banner
      this.trauma = Math.min(1, this.trauma + 0.88);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
      this.camera.fov = 33.4;
      this.camera.updateProjectionMatrix();
      this.eliteCalloutText = `Elite Anime Wave: ${spec.name}!`;
      this.eliteCalloutTimer = 3.6;
      this.eliteWaveData = {
        id: ++this.eliteWaveId,
        championName: spec.name,
        familyLabel: spec.familyLabel,
        escortCount: 2,
        accentHex: `#${spec.genome.accentHex.toString(16).padStart(6, '0')}`,
        progressRatio: 1,
      };
      this.audio.playEliteWaveAlert();
      this.emitBurst(sx, 1.2, sz, 22, 0xfde047, 7.2);
      this.pushHud(true);
    }
  }

  private updateEnemies(dt: number): void {
    let activeAttackerTokens = 0;
    const maxTokens = 4;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const spec = getEnemySpec(e.specId);

      // KO topple transition
      if (e.koTimer > 0) {
        e.rig.telegraphRing.visible = false;
        e.rig.magicCircleGroup.visible = false;
        e.rig.slashArcMesh.visible = false;
        e.koTimer -= dt;
        const t = Math.max(0, e.koTimer / 0.28);
        e.rig.root.scale.setScalar(spec.genome.scale * t);
        e.rig.root.rotation.x += dt * 7;
        if (e.koTimer <= 0) {
          this.scene.remove(e.rig.root);
          e.rig.disposeMaterials();
          this.enemies.splice(i, 1);
        }
        continue;
      }

      e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
      e.slowTimer = Math.max(0, e.slowTimer - dt);
      e.shieldTimer = Math.max(0, e.shieldTimer - dt);

      const dx = this.playerX - e.x;
      const dz = this.playerZ - e.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      const nx = dx / dist;
      const nz = dz / dist;

      const slowFactor = e.slowTimer > 0 ? 0.45 : 1.0;
      const enrageFactor = spec.abilityId === 'berserk_enrage' && e.hp < e.maxHp * 0.45 ? 1.5 : 1.0;
      const spd = e.speed * slowFactor * enrageFactor * this.weatherParams.enemySpeedMult;

      // Distinct Movement Policies
      let targetVx = nx * spd;
      let targetVz = nz * spd;

      switch (spec.movementPolicy) {
        case 'kiter_ranged':
          if (dist < 7.0) {
            targetVx = -nx * spd * 0.7;
            targetVz = -nz * spd * 0.7;
          } else if (dist < 10.5) {
            targetVx = -nz * spd * 0.85 * e.orbitSign;
            targetVz = nx * spd * 0.85 * e.orbitSign;
          }
          break;
        case 'orbiter':
          if (dist < 7.5) {
            targetVx = (-nz * 0.9 * e.orbitSign + nx * 0.35) * spd;
            targetVz = (nx * 0.9 * e.orbitSign + nz * 0.35) * spd;
          }
          break;
        case 'turret_area':
          if (dist < 9.0) {
            targetVx = nx * spd * 0.22;
            targetVz = nz * spd * 0.22;
          }
          break;
        case 'charger':
        case 'shielded_vanguard':
        case 'chaser':
          break;
      }

      // Enemy ability telegraphs & crowd attack token pool
      e.abilityTimer -= dt;
      if (e.telegraphTimer > 0) {
        e.telegraphTimer -= dt;
        const progress = 1 - Math.max(0, e.telegraphTimer / 0.48);
        const tStyle = spec.genome.telegraphStyle ?? 'ring';
        if (tStyle === 'magic_circle') {
          e.rig.magicCircleGroup.visible = true;
          e.rig.magicCircleGroup.rotation.y += dt * 4.8;
          e.rig.magicCircleGroup.scale.setScalar(1.0 + 0.42 * progress);
          e.rig.telegraphRing.visible = false;
          e.rig.slashArcMesh.visible = false;
        } else if (tStyle === 'slash_arc') {
          e.rig.slashArcMesh.visible = true;
          e.rig.slashArcMesh.scale.set(1.0 + 0.2 * progress, 1, 0.7 + 0.65 * progress);
          e.rig.telegraphRing.visible = false;
          e.rig.magicCircleGroup.visible = false;
        } else {
          e.rig.telegraphRing.visible = true;
          e.rig.telegraphRing.scale.setScalar(1.0 + 0.35 * progress);
          e.rig.magicCircleGroup.visible = false;
          e.rig.slashArcMesh.visible = false;
        }
        targetVx *= 0.22;
        targetVz *= 0.22;
        if (e.telegraphTimer <= 0) {
          e.rig.telegraphRing.visible = false;
          e.rig.magicCircleGroup.visible = false;
          e.rig.slashArcMesh.visible = false;
          this.executeEnemyAbility(e, nx, nz, dist);
        }
      } else if (e.abilityTimer <= 0 && dist < 14.5 && activeAttackerTokens < maxTokens) {
        activeAttackerTokens++;
        e.telegraphTimer = 0.48;
        e.abilityTimer = spec.abilityCooldown;
        this.audio.playTelegraph();
      }

      // Apply movement + soft enemy separation
      e.vx = THREE.MathUtils.lerp(e.vx, targetVx, 1 - Math.exp(-8 * dt));
      e.vz = THREE.MathUtils.lerp(e.vz, targetVz, 1 - Math.exp(-8 * dt));
      e.x += e.vx * dt;
      e.z += e.vz * dt;

      // Clamp to arena
      const er = Math.hypot(e.x, e.z);
      if (er > ARENA_RADIUS - 0.8) {
        const s = (ARENA_RADIUS - 0.8) / er;
        e.x *= s;
        e.z *= s;
      }

      const gy = groundHeightAt(e.x, e.z);
      e.rig.root.position.set(e.x, gy, e.z);
      e.rig.root.rotation.y = Math.atan2(dx, dz);

      animateEnemyRig(
        e.rig,
        spec.animStyle,
        spec.animFreq,
        spec.animAmp,
        this.simTime + e.uid * 0.4,
        e.hitFlashTimer,
      );

      if (e.rig.eliteAura) {
        e.rig.eliteAura.update(this.simTime + e.uid * 0.25, dt, e.vx, e.vz);
      }

      // Contact damage check
      if (circleOverlapDist(this.playerX, this.playerZ, 0.58, e.x, e.z, e.radius) > 0) {
        if (this.playerInvulnTimer <= 0) {
          this.damagePlayer(spec.contactDamage, e.x, e.z);
        }
      }
    }
  }

  private executeEnemyAbility(e: ActiveEnemy, nx: number, nz: number, dist: number): void {
    const spec = getEnemySpec(e.specId);
    switch (spec.abilityId) {
      case 'dash_lunge':
      case 'leap_slam':
      case 'burrow_ambush':
        e.vx = nx * spec.baseSpeed * 3.4;
        e.vz = nz * spec.baseSpeed * 3.4;
        this.emitBurst(e.x, 0.4, e.z, 6, spec.genome.accentHex, 4);
        break;
      case 'frost_bolt':
      case 'boomerang_throw':
      case 'mortar_lob':
        this.spawnProjectile({
          fromEnemy: true,
          x: e.x,
          y: 0.9,
          z: e.z,
          vx: nx * 8.5,
          vz: nz * 8.5,
          damage: Math.round(spec.abilityPower),
          radius: 0.28,
          life: 2.3,
          colorHex: 0xf43f5e,
        });
        break;
      case 'snow_nova':
      case 'chill_aura':
      case 'ember_trail':
        this.emitBurst(e.x, 0.6, e.z, 10, spec.genome.accentHex, 4.8);
        if (dist < spec.abilityRadius && this.playerInvulnTimer <= 0) {
          this.damagePlayer(Math.round(spec.abilityPower * 0.8), e.x, e.z);
        }
        break;
      case 'pull_vortex':
        if (dist < spec.abilityRadius) {
          this.playerVx -= nx * 6.5;
          this.playerVz -= nz * 6.5;
        }
        break;
      case 'blink_step':
        e.x += nx * Math.min(4.2, Math.max(1.5, dist - 2.5));
        e.z += nz * Math.min(4.2, Math.max(1.5, dist - 2.5));
        this.emitBurst(e.x, 0.8, e.z, 8, spec.genome.accentHex, 4.5);
        break;
      case 'heal_allies':
        for (const ally of this.enemies) {
          if (Math.hypot(ally.x - e.x, ally.z - e.z) < spec.abilityRadius) {
            ally.hp = Math.min(ally.maxHp, ally.hp + 14);
          }
        }
        this.emitBurst(e.x, 1.0, e.z, 6, 0x4ade80, 3);
        break;
      case 'shield_allies':
      case 'shield_front':
        e.shieldTimer = 2.6;
        break;
      case 'summon_minions':
        if (this.enemies.length < this.currentLevel.maxActiveEnemies) {
          this.spawnEnemyAt(e.specId % 10, e.x + 1.4, e.z + 1.2, false, false);
        }
        break;
      case 'iaido_slash_wave':
        this.emitBurst(e.x, 0.9, e.z, 10, spec.genome.accentHex, 5.5);
        this.spawnProjectile({
          fromEnemy: true,
          shape: 'slash',
          x: e.x,
          y: 0.95,
          z: e.z,
          vx: nx * 11.5,
          vz: nz * 11.5,
          damage: Math.round(spec.abilityPower),
          radius: 0.55,
          life: 2.0,
          colorHex: spec.genome.accentHex,
        });
        break;
      case 'arcane_magic_circle': {
        this.emitBurst(e.x, 1.0, e.z, 14, spec.genome.accentHex, 6.0);
        const bolts = 6;
        const baseA = Math.atan2(nz, nx);
        for (let b = 0; b < bolts; b++) {
          const a = baseA + (b / bolts) * Math.PI * 2;
          this.spawnProjectile({
            fromEnemy: true,
            x: e.x,
            y: 0.9,
            z: e.z,
            vx: Math.cos(a) * 7.6,
            vz: Math.sin(a) * 7.6,
            damage: Math.round(spec.abilityPower * 0.85),
            radius: 0.28,
            life: 2.2,
            colorHex: spec.genome.accentHex,
          });
        }
        break;
      }
      case 'mecha_missile_salvo': {
        const baseA = Math.atan2(nz, nx);
        for (let m = -1; m <= 1; m++) {
          const a = baseA + m * 0.24;
          this.spawnProjectile({
            fromEnemy: true,
            x: e.x,
            y: 1.0,
            z: e.z,
            vx: Math.cos(a) * 9.5,
            vz: Math.sin(a) * 9.5,
            damage: Math.round(spec.abilityPower * 0.85),
            radius: 0.27,
            life: 2.3,
            colorHex: 0x38bdf8,
          });
        }
        this.emitBurst(e.x, 1.0, e.z, 8, 0x38bdf8, 4.5);
        break;
      }
      case 'kitsune_fox_fire': {
        const baseA = Math.atan2(nz, nx);
        for (const offset of [-0.32, 0.32]) {
          const a = baseA + offset;
          this.spawnProjectile({
            fromEnemy: true,
            x: e.x,
            y: 0.95,
            z: e.z,
            vx: Math.cos(a) * 6.5,
            vz: Math.sin(a) * 6.5,
            damage: Math.round(spec.abilityPower * 0.9),
            radius: 0.3,
            life: 2.8,
            homing: 1.85,
            colorHex: 0x2dd4bf,
          });
        }
        this.emitBurst(e.x, 0.9, e.z, 8, 0x2dd4bf, 4.2);
        break;
      }
      case 'shinobi_afterimage': {
        this.emitBurst(e.x, 0.9, e.z, 10, 0xf472b6, 5.2);
        e.x = THREE.MathUtils.clamp(e.x + -nz * 2.2 * e.orbitSign, -(ARENA_RADIUS - 1.5), ARENA_RADIUS - 1.5);
        e.z = THREE.MathUtils.clamp(e.z + nx * 2.2 * e.orbitSign, -(ARENA_RADIUS - 1.5), ARENA_RADIUS - 1.5);
        const baseA = Math.atan2(this.playerZ - e.z, this.playerX - e.x);
        for (let s = -1; s <= 1; s++) {
          const a = baseA + s * 0.28;
          this.spawnProjectile({
            fromEnemy: true,
            shape: 'slash',
            x: e.x,
            y: 0.9,
            z: e.z,
            vx: Math.cos(a) * 10.2,
            vz: Math.sin(a) * 10.2,
            damage: Math.round(spec.abilityPower * 0.8),
            radius: 0.38,
            life: 1.9,
            colorHex: spec.genome.accentHex,
          });
        }
        break;
      }
      default:
        break;
    }
  }

  private damagePlayer(rawDmg: number, srcX: number, srcZ: number): void {
    const dmg = Math.max(2, Math.round(rawDmg));
    this.playerHp = Math.max(0, this.playerHp - dmg);
    this.playerInvulnTimer = 0.55;
    this.playerHitFlash = 0.16;
    this.hitstopTimer = 0.04;
    this.trauma = Math.min(1, this.trauma + 0.55);
    this.audio.playHurt();

    const dx = this.playerX - srcX;
    const dz = this.playerZ - srcZ;
    const len = Math.max(0.01, Math.hypot(dx, dz));
    this.playerVx += (dx / len) * 6.5;
    this.playerVz += (dz / len) * 6.5;
    this.emitBurst(this.playerX, 1.0, this.playerZ, 12, 0xf43f5e, 5.5);

    if (this.playerHp <= 0) {
      this.triggerDefeat();
    } else {
      this.pushHud(true);
    }
  }

  private damageEnemiesInRadius(
    cx: number,
    cz: number,
    radius: number,
    damage: number,
    knockback: number,
    sourceId: string,
    colorHex: number,
    coinMult = 1,
    shatterOnKill = false,
    vampiric = false,
  ): number {
    let hitCount = 0;
    for (const e of this.enemies) {
      if (e.koTimer > 0) continue;
      if (circleOverlapDist(cx, cz, radius, e.x, e.z, e.radius) > 0) {
        const dx = e.x - cx;
        const dz = e.z - cz;
        const len = Math.max(0.01, Math.hypot(dx, dz));
        this.applyDamageToEnemy(
          e,
          damage,
          (dx / len) * knockback,
          (dz / len) * knockback,
          sourceId,
          colorHex,
          coinMult,
          shatterOnKill,
          vampiric,
        );
        hitCount++;
      }
    }
    return hitCount;
  }

  private applyDamageToEnemy(
    e: ActiveEnemy,
    rawDmg: number,
    kbX: number,
    kbZ: number,
    sourceId: string,
    colorHex: number,
    coinMult = 1,
    shatterOnKill = false,
    vampiric = false,
  ): void {
    const spec = getEnemySpec(e.specId);
    const dmg = e.shieldTimer > 0 ? Math.max(1, Math.round(rawDmg * 0.45)) : Math.round(rawDmg);
    e.hp -= dmg;
    e.hitFlashTimer = 0.08;
    e.vx += kbX;
    e.vz += kbZ;

    if (vampiric) {
      this.vampiricHitCounter++;
      if (this.vampiricHitCounter >= 10) {
        this.vampiricHitCounter = 0;
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 2);
      }
    }

    if (e.hp <= 0) {
      e.koTimer = 0.28;
      this.kills++;
      const hasScarf = this.equippedProps.some((p) => p.propId === 'woolen_scarf');
      this.combo = registerComboHit(this.combo, 1, hasScarf ? 1.5 : 0);
      const mult = getComboMultiplier(this.combo.count);
      const pts = Math.round(spec.scoreValue * mult * coinMult * (e.isElite ? 2.5 : 1));
      this.score += pts;
      this.hitstopTimer = Math.max(this.hitstopTimer, e.isBoss ? 0.07 : e.isElite ? 0.05 : 0.03);
      this.trauma = Math.min(1, this.trauma + (e.isBoss ? 0.65 : e.isElite ? 0.32 : 0.14));
      this.audio.playKill(this.combo.count);
      this.emitBurst(e.x, 0.8, e.z, e.isBoss ? 28 : e.isElite ? 18 : 10, colorHex, 6.5);

      this.spawnCrystal(
        e.x,
        e.z,
        spec.xpValue * (e.isElite ? 2 : 1),
        Math.max(1, Math.round((spec.tier + 1) * coinMult * (e.isElite ? 3 : 1))),
        e.isBoss ? 25 : e.isElite ? 15 : 0,
      );

      if (shatterOnKill) {
        for (let s = 0; s < 3; s++) {
          const a = (s / 3) * Math.PI * 2 + Math.random();
          this.spawnProjectile({
            fromEnemy: false,
            x: e.x,
            y: 0.8,
            z: e.z,
            vx: Math.cos(a) * 10,
            vz: Math.sin(a) * 10,
            damage: Math.round(dmg * 0.55),
            radius: 0.18,
            life: 0.55,
            colorHex: 0x67e8f9,
            sourcePropId: sourceId,
          });
        }
      }

      if (spec.abilityId === 'split_on_death' && !e.isBoss && this.enemies.length < this.currentLevel.maxActiveEnemies) {
        this.spawnEnemyAt(0, e.x + 0.6, e.z, false, false);
      }
    } else {
      this.audio.playHit(false);
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;

      if (p.homing > 0) {
        if (!p.fromEnemy) {
          const target = this.findNearestEnemy(p.x, p.z, 9);
          if (target) {
            const dx = target.x - p.x;
            const dz = target.z - p.z;
            const len = Math.max(0.01, Math.hypot(dx, dz));
            const spd = Math.hypot(p.vx, p.vz);
            p.vx = THREE.MathUtils.lerp(p.vx, (dx / len) * spd, Math.min(1, p.homing * dt));
            p.vz = THREE.MathUtils.lerp(p.vz, (dz / len) * spd, Math.min(1, p.homing * dt));
          }
        } else {
          const dx = this.playerX - p.x;
          const dz = this.playerZ - p.z;
          const len = Math.max(0.01, Math.hypot(dx, dz));
          const spd = Math.hypot(p.vx, p.vz);
          p.vx = THREE.MathUtils.lerp(p.vx, (dx / len) * spd, Math.min(1, p.homing * dt));
          p.vz = THREE.MathUtils.lerp(p.vz, (dz / len) * spd, Math.min(1, p.homing * dt));
        }
      }

      if (p.isMortar) {
        p.vy -= 14 * dt;
        p.y += p.vy * dt;
      }

      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, Math.max(groundHeightAt(p.x, p.z) + 0.25, p.y), p.z);
      if (p.shape === 'slash') {
        p.mesh.rotation.y = Math.atan2(p.vx, p.vz);
      }

      let remove = p.life <= 0 || Math.hypot(p.x, p.z) > ARENA_RADIUS + 3;

      if (p.isMortar && p.y <= groundHeightAt(p.x, p.z) + 0.35) {
        this.damageEnemiesInRadius(
          p.x,
          p.z,
          3.1,
          p.damage,
          p.knockback,
          p.sourcePropId,
          0xf59e0b,
          p.coinMult,
          p.shatterOnKill,
          p.vampiric,
        );
        this.emitBurst(p.x, 0.5, p.z, 12, 0xf59e0b, 6.0);
        this.audio.playHit(true);
        remove = true;
      } else if (p.fromEnemy) {
        if (circleOverlapDist(this.playerX, this.playerZ, 0.58, p.x, p.z, p.radius) > 0) {
          if (this.playerInvulnTimer <= 0) {
            this.damagePlayer(p.damage, p.x, p.z);
          }
          remove = true;
        }
      } else {
        for (const e of this.enemies) {
          if (e.koTimer > 0) continue;
          if (circleOverlapDist(p.x, p.z, p.radius, e.x, e.z, e.radius) > 0) {
            const spd = Math.max(0.1, Math.hypot(p.vx, p.vz));
            this.applyDamageToEnemy(
              e,
              p.damage,
              (p.vx / spd) * p.knockback,
              (p.vz / spd) * p.knockback,
              p.sourcePropId,
              0xa5f3fc,
              p.coinMult,
              p.shatterOnKill,
              p.vampiric,
            );
            this.emitBurst(p.x, 0.8, p.z, 4, 0xffffff, 3.5);

            if (p.ricochetLeft > 0) {
              p.ricochetLeft--;
              const nextTarget = this.findNearestEnemy(p.x, p.z, 8, e.uid);
              if (nextTarget) {
                const dx = nextTarget.x - p.x;
                const dz = nextTarget.z - p.z;
                const len = Math.max(0.01, Math.hypot(dx, dz));
                p.vx = (dx / len) * spd;
                p.vz = (dz / len) * spd;
              }
            } else {
              p.pierceLeft--;
              if (p.pierceLeft <= 0) {
                remove = true;
              }
            }
            break;
          }
        }
      }

      if (remove) {
        this.scene.remove(p.mesh);
        if (!Array.isArray(p.mesh.material)) p.mesh.material.dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateCrystals(dt: number): void {
    const hasChimes = this.equippedProps.some((p) => p.propId === 'sleigh_chimes');
    const magnetRange = 4.2 + (hasChimes ? 3.2 : 0) + Math.min(2.5, getComboMultiplier(this.combo.count) * 0.25);

    for (let i = this.crystals.length - 1; i >= 0; i--) {
      const c = this.crystals[i];
      c.life -= dt;
      c.mesh.rotation.y += dt * 2.5;
      const dx = this.playerX - c.x;
      const dz = this.playerZ - c.z;
      const dist = Math.hypot(dx, dz);

      if (dist < magnetRange && dist > 0.05) {
        const pull = 12.5 * dt;
        c.x += (dx / dist) * pull;
        c.z += (dz / dist) * pull;
        c.mesh.position.set(c.x, groundHeightAt(c.x, c.z) + 0.35, c.z);
      }

      if (dist < 1.05) {
        this.xp += c.xp;
        this.frostCoins += c.coins;
        if (c.heal > 0) {
          this.playerHp = Math.min(this.playerMaxHp, this.playerHp + c.heal);
        }
        this.audio.playPickup(this.combo.count);

        this.scene.remove(c.mesh);
        if (!Array.isArray(c.mesh.material)) c.mesh.material.dispose();
        this.crystals.splice(i, 1);

        const needed = getXpToNextLevel(this.snowmanLevel);
        if (this.xp >= needed) {
          this.xp -= needed;
          this.snowmanLevel++;
          this.pendingChoices = generateUpgradeChoices(this.equippedProps, this.unlockedMods);
          this.audio.playLevelUp();
          this.setPhase('levelup');
          return;
        }
        continue;
      }

      if (c.life <= 0) {
        this.scene.remove(c.mesh);
        if (!Array.isArray(c.mesh.material)) c.mesh.material.dispose();
        this.crystals.splice(i, 1);
      }
    }
  }

  private persistRunStats(won: boolean): void {
    this.save.bestScore = Math.max(this.save.bestScore, this.score);
    if (won) {
      this.save.highestUnlockedLevel = Math.min(4, Math.max(this.save.highestUnlockedLevel, this.currentLevel.index + 1));
    }
    this.save.discoveredEnemyIds = Array.from(this.discoveredSet);
    this.save.totalKills += this.kills;
    savePersistentData(this.save);
  }

  private triggerVictory(): void {
    this.outcome = 'victory';
    this.persistRunStats(true);
    this.audio.playVictory();
    this.setPhase('gameover');
  }

  private triggerDefeat(): void {
    this.outcome = 'defeat';
    this.persistRunStats(false);
    this.audio.playDefeat();
    this.setPhase('gameover');
  }

  private getNearbyPrompt(): string | null {
    for (const ch of this.challenges) {
      const dist = Math.hypot(this.playerX - ch.x, this.playerZ - ch.z);
      if (dist > ch.radius + 1.2) continue;
      if (ch.kind === 'hearth_brazier' && ch.cooldown <= 0 && ch.warmthTimer <= 0) {
        return '[E] or Dash: Ignite Hearth Brazier';
      }
      if (ch.kind === 'avalanche_boulder' && ch.active) {
        return '[E] or Dash: Launch Avalanche Boulder';
      }
      if (ch.kind === 'workshop_shrine' && ch.cooldown <= 0) {
        return '[E]: Open Prop Rank & Mod Shrine (+25 Coins)';
      }
      if (ch.kind === 'thin_ice' && ch.active) {
        return 'Thin Ice (+35% Speed · Dash to Shatter)';
      }
    }
    return null;
  }

  private pushHud(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 100) return;
    this.lastHudPush = now;

    const boss = this.enemies.find((e) => e.isBoss && e.koTimer === 0);

    this.onHudUpdate({
      phase: this.phase,
      outcome: this.outcome,
      levelIndex: this.currentLevel.index,
      levelName: this.currentLevel.name,
      elapsedTime: this.elapsedTime,
      levelDuration: this.currentLevel.durationSeconds,
      hp: Math.round(this.playerHp),
      maxHp: Math.round(this.playerMaxHp),
      xp: Math.round(this.xp),
      xpToNext: getXpToNextLevel(this.snowmanLevel),
      snowmanLevel: this.snowmanLevel,
      score: Math.round(this.score),
      bestScore: Math.max(this.save.bestScore, Math.round(this.score)),
      frostCoins: Math.round(this.frostCoins),
      kills: this.kills,
      uniqueEnemiesSeen: this.discoveredSet.size,
      comboCount: this.combo.count,
      comboMultiplier: getComboMultiplier(this.combo.count),
      comboTimerRatio: this.combo.count > 0 ? Math.max(0, this.combo.timer / this.combo.maxWindow) : 0,
      dashCooldownRatio: Math.max(0, this.dashCooldown / this.dashBaseCooldown),
      weatherKind: this.weatherParams.kind,
      weatherLabel: this.weatherParams.label,
      weatherEffectLabel: this.weatherParams.effectLabel,
      weatherEnemySpeedMult: Number(this.weatherParams.enemySpeedMult.toFixed(2)),
      equippedProps: this.equippedProps.map((p) => ({ ...p, mods: [...p.mods] })),
      unlockedModInventory: this.unlockedMods,
      pendingChoices: this.pendingChoices,
      nearbyPrompt: this.phase === 'playing' ? this.getNearbyPrompt() : null,
      bossName: boss ? getEnemySpec(boss.specId).name : null,
      bossHpRatio: boss ? Math.max(0, boss.hp / boss.maxHp) : null,
      eliteCallout: this.eliteCalloutTimer > 0 ? this.eliteCalloutText : null,
      eliteWave:
        this.eliteCalloutTimer > 0 && this.eliteWaveData ? { ...this.eliteWaveData } : null,
      muted: this.audio.isMuted(),
      highestUnlockedLevel: this.save.highestUnlockedLevel,
      discoveredEnemyIds: Array.from(this.discoveredSet),
      maxComboRun: this.combo.maxComboReached,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    window.removeEventListener('resize', this.handleResize);

    this.clearDynamicEntities();
    if (this.worldEnv) this.worldEnv.dispose();
    this.enemyFactory.dispose();
    this.textures.dispose();
    this.projGeo.dispose();
    this.slashGeo.dispose();
    this.crystalGeo.dispose();
    this.boulderGeo.dispose();
    this.snowFlakesMesh.geometry.dispose();
    (this.snowFlakesMesh.material as THREE.Material).dispose();
    this.burstMesh.geometry.dispose();
    (this.burstMesh.material as THREE.Material).dispose();
    this.dashGhostMesh.geometry.dispose();
    (this.dashGhostMesh.material as THREE.Material).dispose();
    this.dashWakeMesh.geometry.dispose();
    (this.dashWakeMesh.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
