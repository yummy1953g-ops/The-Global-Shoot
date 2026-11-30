import * as THREE from 'three';
import { AnimeAuraGeoPool, createAnimeEliteAura, type AnimeEliteAuraRig } from './animeAuraShader';
import type { EnemyAnimStyle, EnemySpec } from './types';

// Shared geometry pool so 390 unique enemy types never duplicate BufferGeometries
class EnemyGeoPool {
  sphere = new THREE.SphereGeometry(0.45, 16, 12);
  sphereSmall = new THREE.SphereGeometry(0.32, 14, 10);
  octa = new THREE.OctahedronGeometry(0.46, 0);
  boxSlab = new THREE.BoxGeometry(0.72, 0.88, 0.34);
  cylinder = new THREE.CylinderGeometry(0.38, 0.42, 0.86, 14);
  cone = new THREE.ConeGeometry(0.48, 1.05, 12);
  dome = new THREE.SphereGeometry(0.54, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
  horn = new THREE.ConeGeometry(0.1, 0.42, 8);
  eye = new THREE.SphereGeometry(0.072, 8, 8);
  torus = new THREE.TorusGeometry(0.36, 0.06, 8, 18);
  shard = new THREE.OctahedronGeometry(0.15, 0);
  twig = new THREE.CylinderGeometry(0.04, 0.055, 0.52, 6);
  wing = new THREE.BoxGeometry(0.46, 0.24, 0.06);
  buckler = new THREE.CylinderGeometry(0.34, 0.34, 0.09, 10);
  shadowDisc = new THREE.CircleGeometry(0.62, 16);

  // Anime silhouette & telegraph geometries
  katanaBlade = new THREE.BoxGeometry(0.07, 0.96, 0.15);
  vFin = new THREE.BoxGeometry(0.42, 0.075, 0.075);
  visorBar = new THREE.BoxGeometry(0.36, 0.075, 0.08);
  foxEar = new THREE.ConeGeometry(0.11, 0.36, 4);
  tailPlume = new THREE.ConeGeometry(0.12, 0.54, 7);
  grimoire = new THREE.BoxGeometry(0.24, 0.3, 0.08);
  auraRing = new THREE.RingGeometry(0.58, 0.72, 24);
  magicOuter = new THREE.RingGeometry(0.95, 1.12, 6);
  magicInner = new THREE.RingGeometry(0.55, 0.67, 3);
  slashLane = new THREE.PlaneGeometry(0.62, 3.6);

  constructor() {
    this.auraRing.rotateX(-Math.PI / 2);
    this.magicOuter.rotateX(-Math.PI / 2);
    this.magicInner.rotateX(-Math.PI / 2);
    this.slashLane.rotateX(-Math.PI / 2);
  }

  dispose(): void {
    this.sphere.dispose();
    this.sphereSmall.dispose();
    this.octa.dispose();
    this.boxSlab.dispose();
    this.cylinder.dispose();
    this.cone.dispose();
    this.dome.dispose();
    this.horn.dispose();
    this.eye.dispose();
    this.torus.dispose();
    this.shard.dispose();
    this.twig.dispose();
    this.wing.dispose();
    this.buckler.dispose();
    this.shadowDisc.dispose();
    this.katanaBlade.dispose();
    this.vFin.dispose();
    this.visorBar.dispose();
    this.foxEar.dispose();
    this.tailPlume.dispose();
    this.grimoire.dispose();
    this.auraRing.dispose();
    this.magicOuter.dispose();
    this.magicInner.dispose();
    this.slashLane.dispose();
  }
}

export interface EnemyMeshRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftAppendage: THREE.Object3D;
  rightAppendage: THREE.Object3D;
  crownPivot: THREE.Object3D;
  telegraphRing: THREE.Mesh;
  magicCircleGroup: THREE.Group;
  slashArcMesh: THREE.Mesh;
  auraRingMesh: THREE.Mesh | null;
  eliteAura: AnimeEliteAuraRig | null;
  materialsToFlash: THREE.MeshStandardMaterial[];
  disposeMaterials: () => void;
}

export class EnemyMeshFactory {
  private geo = new EnemyGeoPool();
  private auraGeoPool = new AnimeAuraGeoPool();
  private matCache = new Map<string, THREE.MeshStandardMaterial>();
  private shadowMat: THREE.MeshBasicMaterial;
  private telegraphMat: THREE.MeshBasicMaterial;

  constructor(contactShadowMap: THREE.CanvasTexture) {
    this.shadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.telegraphMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }

  private getMat(hex: number, roughness: number, metalness: number, emissive = 0x000000): THREE.MeshStandardMaterial {
    const key = `${hex}_${roughness.toFixed(2)}_${metalness.toFixed(2)}_${emissive}`;
    let m = this.matCache.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({
        color: hex,
        roughness,
        metalness,
        emissive,
        emissiveIntensity: emissive ? 0.38 : 0,
      });
      this.matCache.set(key, m);
    }
    return m;
  }

  public createEnemyRig(spec: EnemySpec, forceAura = false): EnemyMeshRig {
    const g = spec.genome;
    const root = new THREE.Group();
    const bodyPivot = new THREE.Group();
    const headPivot = new THREE.Group();
    const crownPivot = new THREE.Group();

    const primaryMat = this.getMat(g.primaryHex, g.roughnessPrimary, g.metalnessAccent * 0.25).clone();
    const secondaryMat = this.getMat(g.secondaryHex, Math.max(0.15, g.roughnessPrimary - 0.28), g.metalnessAccent * 0.5).clone();
    const accentMat = this.getMat(g.accentHex, 0.22, Math.min(0.95, g.metalnessAccent + 0.35), g.accentHex);
    const eyeMat = this.getMat(
      g.eyeHex,
      0.1,
      0.2,
      g.visorSlit || g.eyeHex === 0xfde047 || g.eyeHex === 0x38bdf8 || g.eyeHex === 0x22d3ee || g.eyeHex === 0xf43f5e
        ? g.eyeHex
        : 0x000000,
    );

    // Ground contact shadow
    const shadow = new THREE.Mesh(this.geo.shadowDisc, this.shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    root.add(shadow);

    // Ground aura ring (for anime mobs) + Dynamic Particle Aura Shader (for Anime Elites)
    let auraRingMesh: THREE.Mesh | null = null;
    let auraMat: THREE.MeshBasicMaterial | null = null;
    let eliteAura: AnimeEliteAuraRig | null = null;
    if (forceAura) {
      eliteAura = createAnimeEliteAura(this.auraGeoPool, g.accentHex, 0xfde047);
      root.add(eliteAura.group);
    } else if (g.hasAuraRing) {
      auraMat = new THREE.MeshBasicMaterial({
        color: g.accentHex,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      auraRingMesh = new THREE.Mesh(this.geo.auraRing, auraMat);
      auraRingMesh.position.y = 0.035;
      root.add(auraRingMesh);
    }

    // Standard circular telegraph ring
    const teleMat = this.telegraphMat.clone();
    const telegraphRing = new THREE.Mesh(this.geo.torus, teleMat);
    telegraphRing.rotation.x = Math.PI / 2;
    telegraphRing.position.y = 0.05;
    telegraphRing.scale.set(1.8, 1.8, 0.3);
    telegraphRing.visible = false;
    root.add(telegraphRing);

    // Anime rotating magic circle telegraph (hexagonal outer + triangle inner rune rings)
    const magicMat = new THREE.MeshBasicMaterial({
      color: g.accentHex,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const magicCircleGroup = new THREE.Group();
    magicCircleGroup.position.y = 0.055;
    const outerRune = new THREE.Mesh(this.geo.magicOuter, magicMat);
    const innerRune = new THREE.Mesh(this.geo.magicInner, magicMat);
    magicCircleGroup.add(outerRune, innerRune);
    magicCircleGroup.visible = false;
    root.add(magicCircleGroup);

    // Anime forward slash wave lane telegraph
    const slashMat = new THREE.MeshBasicMaterial({
      color: g.accentHex,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const slashArcMesh = new THREE.Mesh(this.geo.slashLane, slashMat);
    slashArcMesh.position.set(0, 0.06, 2.0);
    slashArcMesh.visible = false;
    root.add(slashArcMesh);

    root.add(bodyPivot);

    // 1) Primary silhouette body (grounded so bottom rests near y=0)
    let topY = 0.9;
    switch (g.bodyProfile) {
      case 'sphere_stacked': {
        const lower = new THREE.Mesh(this.geo.sphere, primaryMat);
        lower.position.y = 0.42;
        lower.castShadow = true;
        bodyPivot.add(lower);
        const upper = new THREE.Mesh(this.geo.sphereSmall, secondaryMat);
        upper.position.y = 0.92;
        upper.castShadow = true;
        headPivot.add(upper);
        topY = 1.24;
        break;
      }
      case 'faceted_crystal': {
        const core = new THREE.Mesh(this.geo.octa, primaryMat);
        core.scale.set(0.95, 1.35 * g.stretchY, 0.95);
        core.position.y = 0.65;
        core.castShadow = true;
        bodyPivot.add(core);
        const crest = new THREE.Mesh(this.geo.shard, accentMat);
        crest.position.y = 1.25;
        headPivot.add(crest);
        topY = 1.4;
        break;
      }
      case 'ginger_slab': {
        const slab = new THREE.Mesh(this.geo.boxSlab, primaryMat);
        slab.position.y = 0.48;
        slab.castShadow = true;
        bodyPivot.add(slab);
        const head = new THREE.Mesh(this.geo.sphereSmall, secondaryMat);
        head.scale.set(1, 0.95, 0.72);
        head.position.y = 1.05;
        headPivot.add(head);
        topY = 1.32;
        break;
      }
      case 'drum_automaton': {
        const drum = new THREE.Mesh(this.geo.cylinder, primaryMat);
        drum.position.y = 0.46;
        drum.castShadow = true;
        bodyPivot.add(drum);
        const belt = new THREE.Mesh(this.geo.torus, accentMat);
        belt.rotation.x = Math.PI / 2;
        belt.position.y = 0.52;
        bodyPivot.add(belt);
        const head = new THREE.Mesh(this.geo.sphereSmall, secondaryMat);
        head.position.y = 1.05;
        headPivot.add(head);
        topY = 1.32;
        break;
      }
      case 'conical_spire': {
        const spire = new THREE.Mesh(this.geo.cone, primaryMat);
        spire.position.y = 0.54;
        spire.castShadow = true;
        bodyPivot.add(spire);
        const orb = new THREE.Mesh(this.geo.sphereSmall, secondaryMat);
        orb.scale.setScalar(0.78);
        orb.position.y = 1.02;
        headPivot.add(orb);
        topY = 1.28;
        break;
      }
      case 'dome_crab': {
        const dome = new THREE.Mesh(this.geo.dome, primaryMat);
        dome.position.y = 0.18;
        dome.castShadow = true;
        bodyPivot.add(dome);
        const rim = new THREE.Mesh(this.geo.torus, secondaryMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.y = 0.2;
        rim.scale.setScalar(1.32);
        bodyPivot.add(rim);
        headPivot.position.y = 0.05;
        topY = 0.78;
        break;
      }
      case 'horned_brute': {
        const torso = new THREE.Mesh(this.geo.sphere, primaryMat);
        torso.scale.set(1.18, 1.05, 1.05);
        torso.position.y = 0.52;
        torso.castShadow = true;
        bodyPivot.add(torso);
        const snout = new THREE.Mesh(this.geo.boxSlab, secondaryMat);
        snout.scale.set(0.55, 0.35, 0.65);
        snout.position.set(0, 0.78, 0.36);
        headPivot.add(snout);
        topY = 1.08;
        break;
      }
      case 'wisp_cloak': {
        const cloak = new THREE.Mesh(this.geo.cone, primaryMat);
        cloak.position.y = 0.62;
        cloak.castShadow = true;
        bodyPivot.add(cloak);
        const core = new THREE.Mesh(this.geo.sphereSmall, secondaryMat);
        core.position.y = 1.04;
        headPivot.add(core);
        topY = 1.32;
        break;
      }
      case 'mecha_frame': {
        const chest = new THREE.Mesh(this.geo.boxSlab, primaryMat);
        chest.scale.set(1.05, 0.72, 1.28);
        chest.position.y = 0.54;
        chest.castShadow = true;
        bodyPivot.add(chest);
        const pL = new THREE.Mesh(this.geo.boxSlab, secondaryMat);
        pL.scale.set(0.32, 0.28, 0.75);
        pL.position.set(-0.46, 0.78, 0);
        const pR = new THREE.Mesh(this.geo.boxSlab, secondaryMat);
        pR.scale.set(0.32, 0.28, 0.75);
        pR.position.set(0.46, 0.78, 0);
        bodyPivot.add(pL, pR);
        const helmet = new THREE.Mesh(this.geo.boxSlab, primaryMat);
        helmet.scale.set(0.68, 0.48, 1.05);
        helmet.position.y = 1.08;
        headPivot.add(helmet);
        topY = 1.32;
        break;
      }
      case 'arcane_doll': {
        const skirt = new THREE.Mesh(this.geo.cone, primaryMat);
        skirt.scale.set(0.92, 0.76, 0.92);
        skirt.position.y = 0.44;
        skirt.castShadow = true;
        bodyPivot.add(skirt);
        const sash = new THREE.Mesh(this.geo.torus, accentMat);
        sash.rotation.x = Math.PI / 2;
        sash.position.y = 0.66;
        sash.scale.setScalar(0.72);
        bodyPivot.add(sash);
        const chibiHead = new THREE.Mesh(this.geo.sphere, secondaryMat);
        chibiHead.scale.setScalar(0.86);
        chibiHead.position.y = 1.04;
        headPivot.add(chibiHead);
        topY = 1.36;
        break;
      }
      case 'samurai_armor': {
        const hakama = new THREE.Mesh(this.geo.cylinder, primaryMat);
        hakama.scale.set(1.12, 0.85, 1.02);
        hakama.position.y = 0.44;
        hakama.castShadow = true;
        bodyPivot.add(hakama);
        const breastplate = new THREE.Mesh(this.geo.boxSlab, secondaryMat);
        breastplate.scale.set(0.95, 0.36, 1.25);
        breastplate.position.y = 0.7;
        bodyPivot.add(breastplate);
        const head = new THREE.Mesh(this.geo.sphereSmall, secondaryMat);
        head.position.y = 1.08;
        headPivot.add(head);
        topY = 1.34;
        break;
      }
    }

    // Apply chibi head scaling if specified (> 1 gives expressive anime chibi head ratio)
    const chibi = g.chibiRatio ?? 1.0;
    if (chibi !== 1.0) {
      headPivot.scale.setScalar(chibi);
    }

    bodyPivot.add(headPivot);

    // 2) Twin expressive anime eyes OR luminous mecha/samurai visor slit
    const eyeY = g.bodyProfile === 'dome_crab' ? 0.52 : topY - 0.24;
    const eyeZ = g.bodyProfile === 'dome_crab' ? 0.42 : 0.32;
    if (g.visorSlit) {
      const visor = new THREE.Mesh(this.geo.visorBar, eyeMat);
      visor.position.set(0, eyeY, eyeZ);
      headPivot.add(visor);
    } else {
      const eyeL = new THREE.Mesh(this.geo.eye, eyeMat);
      eyeL.position.set(-0.13, eyeY, eyeZ);
      eyeL.scale.set(1.0, chibi > 1.05 ? 1.35 : 1.0, 0.9);
      const eyeR = new THREE.Mesh(this.geo.eye, eyeMat);
      eyeR.position.set(0.13, eyeY, eyeZ);
      eyeR.scale.set(1.0, chibi > 1.05 ? 1.35 : 1.0, 0.9);
      headPivot.add(eyeL, eyeR);
    }

    // 3) Crown / Hat / Horns / Anime Headgear
    crownPivot.position.set(0, topY, 0);
    headPivot.add(crownPivot);

    switch (g.crownStyle) {
      case 'icicle_crown': {
        for (let k = 0; k < 4; k++) {
          const spike = new THREE.Mesh(this.geo.horn, accentMat);
          const a = (k / 4) * Math.PI * 2;
          spike.position.set(Math.cos(a) * 0.18, 0.14, Math.sin(a) * 0.18);
          crownPivot.add(spike);
        }
        break;
      }
      case 'antlers':
      case 'twin_horns': {
        const hL = new THREE.Mesh(this.geo.horn, accentMat);
        hL.position.set(-0.2, 0.14, 0);
        hL.rotation.z = 0.45;
        const hR = new THREE.Mesh(this.geo.horn, accentMat);
        hR.position.set(0.2, 0.14, 0);
        hR.rotation.z = -0.45;
        crownPivot.add(hL, hR);
        break;
      }
      case 'top_hat':
      case 'knight_helm': {
        const brim = new THREE.Mesh(this.geo.buckler, secondaryMat);
        brim.position.y = 0.02;
        const cyl = new THREE.Mesh(this.geo.cylinder, accentMat);
        cyl.scale.set(0.62, 0.42, 0.62);
        cyl.position.y = 0.2;
        crownPivot.add(brim, cyl);
        break;
      }
      case 'wizard_cone':
      case 'lantern_cap': {
        const hat = new THREE.Mesh(this.geo.cone, accentMat);
        hat.scale.set(0.7, 0.5, 0.7);
        hat.position.y = 0.2;
        crownPivot.add(hat);
        break;
      }
      case 'halo_ring': {
        const halo = new THREE.Mesh(this.geo.torus, accentMat);
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 0.18;
        halo.scale.setScalar(0.85);
        crownPivot.add(halo);
        break;
      }
      case 'windup_key': {
        const stem = new THREE.Mesh(this.geo.twig, accentMat);
        stem.position.y = 0.18;
        const ring = new THREE.Mesh(this.geo.torus, accentMat);
        ring.position.y = 0.36;
        ring.scale.setScalar(0.52);
        crownPivot.add(stem, ring);
        break;
      }
      case 'earmuffs':
      case 'crystal_crest': {
        const mL = new THREE.Mesh(this.geo.shard, accentMat);
        mL.position.set(-0.28, -0.15, 0);
        const mR = new THREE.Mesh(this.geo.shard, accentMat);
        mR.position.set(0.28, -0.15, 0);
        crownPivot.add(mL, mR);
        break;
      }
      case 'mecha_vfin': {
        const finL = new THREE.Mesh(this.geo.vFin, accentMat);
        finL.position.set(-0.16, 0.12, 0.24);
        finL.rotation.z = 0.48;
        const finR = new THREE.Mesh(this.geo.vFin, accentMat);
        finR.position.set(0.16, 0.12, 0.24);
        finR.rotation.z = -0.48;
        crownPivot.add(finL, finR);
        break;
      }
      case 'kitsune_ears': {
        const earL = new THREE.Mesh(this.geo.foxEar, accentMat);
        earL.position.set(-0.2, 0.12, 0);
        earL.rotation.z = 0.3;
        const earR = new THREE.Mesh(this.geo.foxEar, accentMat);
        earR.position.set(0.2, 0.12, 0);
        earR.rotation.z = -0.3;
        crownPivot.add(earL, earR);
        break;
      }
      case 'oni_mask': {
        const hornL = new THREE.Mesh(this.geo.horn, accentMat);
        hornL.position.set(-0.16, 0.18, 0.14);
        hornL.rotation.z = 0.28;
        const hornR = new THREE.Mesh(this.geo.horn, accentMat);
        hornR.position.set(0.16, 0.18, 0.14);
        hornR.rotation.z = -0.28;
        const crest = new THREE.Mesh(this.geo.shard, secondaryMat);
        crest.position.set(0, 0.14, 0.22);
        crownPivot.add(hornL, hornR, crest);
        break;
      }
      case 'shinobi_cowl': {
        const band = new THREE.Mesh(this.geo.torus, accentMat);
        band.rotation.x = Math.PI / 2;
        band.position.y = -0.12;
        band.scale.setScalar(0.9);
        const plume = new THREE.Mesh(this.geo.tailPlume, accentMat);
        plume.position.set(0, -0.08, -0.35);
        plume.rotation.x = -1.1;
        crownPivot.add(band, plume);
        break;
      }
      case 'none':
        break;
    }

    // 4) Left & Right Appendages (animated independently!)
    const leftAppendage = new THREE.Group();
    const rightAppendage = new THREE.Group();
    leftAppendage.position.set(-0.48, 0.62, 0);
    rightAppendage.position.set(0.48, 0.62, 0);
    bodyPivot.add(leftAppendage, rightAppendage);

    switch (g.appendageStyle) {
      case 'twig_arms':
      case 'claw_pincers': {
        const aL = new THREE.Mesh(this.geo.twig, secondaryMat);
        aL.rotation.z = 0.65;
        const aR = new THREE.Mesh(this.geo.twig, secondaryMat);
        aR.rotation.z = -0.65;
        leftAppendage.add(aL);
        rightAppendage.add(aR);
        break;
      }
      case 'frost_wings':
      case 'cape_drape': {
        const wL = new THREE.Mesh(this.geo.wing, accentMat);
        wL.position.set(-0.12, 0.08, -0.18);
        wL.rotation.y = 0.4;
        const wR = new THREE.Mesh(this.geo.wing, accentMat);
        wR.position.set(0.12, 0.08, -0.18);
        wR.rotation.y = -0.4;
        leftAppendage.add(wL);
        rightAppendage.add(wR);
        break;
      }
      case 'ice_buckler': {
        const sh = new THREE.Mesh(this.geo.buckler, accentMat);
        sh.rotation.x = Math.PI / 2;
        sh.position.set(0, 0, 0.25);
        leftAppendage.add(sh);
        const arm = new THREE.Mesh(this.geo.twig, secondaryMat);
        arm.rotation.z = -0.5;
        rightAppendage.add(arm);
        break;
      }
      case 'orbit_shards': {
        const s1 = new THREE.Mesh(this.geo.shard, accentMat);
        const s2 = new THREE.Mesh(this.geo.shard, accentMat);
        leftAppendage.add(s1);
        rightAppendage.add(s2);
        break;
      }
      case 'cannon_arms': {
        const cL = new THREE.Mesh(this.geo.cylinder, accentMat);
        cL.rotation.x = Math.PI / 2;
        cL.scale.set(0.35, 0.45, 0.35);
        const cR = new THREE.Mesh(this.geo.cylinder, accentMat);
        cR.rotation.x = Math.PI / 2;
        cR.scale.set(0.35, 0.45, 0.35);
        leftAppendage.add(cL);
        rightAppendage.add(cR);
        break;
      }
      case 'scarf_tail': {
        const tail = new THREE.Mesh(this.geo.wing, accentMat);
        tail.position.set(0.35, 0.1, -0.25);
        tail.rotation.y = 0.7;
        leftAppendage.add(tail);
        const arm = new THREE.Mesh(this.geo.twig, secondaryMat);
        rightAppendage.add(arm);
        break;
      }
      case 'katana_blade': {
        const katana = new THREE.Mesh(this.geo.katanaBlade, accentMat);
        katana.position.set(0.06, 0.15, 0.28);
        katana.rotation.x = 0.75;
        rightAppendage.add(katana);
        const scabbard = new THREE.Mesh(this.geo.twig, secondaryMat);
        scabbard.position.set(-0.04, -0.06, -0.15);
        scabbard.rotation.x = -0.65;
        leftAppendage.add(scabbard);
        break;
      }
      case 'twin_tails': {
        const tL = new THREE.Mesh(this.geo.tailPlume, accentMat);
        tL.position.set(0.24, -0.12, -0.34);
        tL.rotation.set(-0.95, 0, 0.35);
        const tR = new THREE.Mesh(this.geo.tailPlume, accentMat);
        tR.position.set(-0.24, -0.12, -0.34);
        tR.rotation.set(-0.95, 0, -0.35);
        leftAppendage.add(tL);
        rightAppendage.add(tR);
        break;
      }
      case 'thruster_wings': {
        const jL = new THREE.Mesh(this.geo.wing, accentMat);
        jL.scale.set(1.25, 1.5, 1.4);
        jL.position.set(-0.14, 0.18, -0.22);
        jL.rotation.set(0.25, 0.45, 0.22);
        const jR = new THREE.Mesh(this.geo.wing, accentMat);
        jR.scale.set(1.25, 1.5, 1.4);
        jR.position.set(0.14, 0.18, -0.22);
        jR.rotation.set(0.25, -0.45, -0.22);
        leftAppendage.add(jL);
        rightAppendage.add(jR);
        break;
      }
      case 'grimoire_orbit': {
        const tomeL = new THREE.Mesh(this.geo.grimoire, accentMat);
        tomeL.rotation.y = 0.4;
        const tomeR = new THREE.Mesh(this.geo.shard, accentMat);
        leftAppendage.add(tomeL);
        rightAppendage.add(tomeR);
        break;
      }
    }

    root.scale.setScalar(g.scale);

    return {
      root,
      bodyPivot,
      headPivot,
      leftAppendage,
      rightAppendage,
      crownPivot,
      telegraphRing,
      magicCircleGroup,
      slashArcMesh,
      auraRingMesh,
      eliteAura,
      materialsToFlash: [primaryMat, secondaryMat],
      disposeMaterials: () => {
        primaryMat.dispose();
        secondaryMat.dispose();
        teleMat.dispose();
        magicMat.dispose();
        slashMat.dispose();
        if (auraMat) auraMat.dispose();
        if (eliteAura) eliteAura.dispose();
      },
    };
  }

  public dispose(): void {
    this.geo.dispose();
    this.auraGeoPool.dispose();
    this.matCache.forEach((m) => m.dispose());
    this.matCache.clear();
    this.shadowMat.dispose();
    this.telegraphMat.dispose();
  }
}

export function animateEnemyRig(
  rig: EnemyMeshRig,
  style: EnemyAnimStyle,
  freq: number,
  amp: number,
  t: number,
  hitFlashTimer: number,
): void {
  const phase = t * freq;
  const s = Math.sin(phase);
  const c = Math.cos(phase);

  // Reset base transforms
  rig.bodyPivot.position.set(0, 0, 0);
  rig.bodyPivot.rotation.set(0, 0, 0);
  rig.bodyPivot.scale.set(1, 1, 1);
  rig.headPivot.rotation.set(0, 0, 0);

  if (rig.auraRingMesh) {
    const pulse = 1 + Math.sin(t * 4.5) * 0.1;
    rig.auraRingMesh.scale.setScalar(pulse);
    rig.auraRingMesh.rotation.y = t * 1.4;
  }

  switch (style) {
    case 'hop_bob':
      rig.bodyPivot.position.y = Math.abs(s) * (0.28 + amp);
      rig.bodyPivot.scale.set(1 - Math.abs(s) * 0.1, 1 + Math.abs(s) * 0.14, 1 - Math.abs(s) * 0.1);
      rig.leftAppendage.rotation.x = s * 0.6;
      rig.rightAppendage.rotation.x = -s * 0.6;
      break;
    case 'waddle_sway':
      rig.bodyPivot.rotation.z = s * (0.18 + amp);
      rig.bodyPivot.position.y = Math.abs(c) * 0.12;
      rig.leftAppendage.rotation.z = s * 0.45;
      rig.rightAppendage.rotation.z = s * 0.45;
      break;
    case 'hover_orbit':
      rig.bodyPivot.position.y = 0.25 + s * (0.14 + amp);
      rig.leftAppendage.position.set(Math.cos(phase) * 0.56, 0.72, Math.sin(phase) * 0.56);
      rig.rightAppendage.position.set(-Math.cos(phase) * 0.56, 0.72, -Math.sin(phase) * 0.56);
      rig.crownPivot.rotation.y = phase * 0.7;
      break;
    case 'march_stomp':
      rig.bodyPivot.position.y = Math.max(0, s) * 0.16;
      rig.bodyPivot.rotation.x = c * 0.1;
      rig.leftAppendage.rotation.x = s * 0.85;
      rig.rightAppendage.rotation.x = -s * 0.85;
      break;
    case 'slither_weave':
      rig.bodyPivot.rotation.y = s * (0.35 + amp);
      rig.headPivot.rotation.y = -s * 0.25;
      rig.bodyPivot.position.x = c * 0.14;
      break;
    case 'spin_whirl':
      rig.bodyPivot.rotation.y = phase * 1.4;
      rig.bodyPivot.position.y = 0.12 + Math.abs(s) * 0.08;
      break;
    case 'gallop_lean':
      rig.bodyPivot.rotation.x = 0.22 + s * 0.18;
      rig.bodyPivot.position.y = Math.abs(s) * 0.22;
      rig.leftAppendage.rotation.x = c * 0.7;
      rig.rightAppendage.rotation.x = c * 0.7;
      break;
    case 'flutter_glide':
      rig.bodyPivot.position.y = 0.28 + s * 0.16;
      rig.leftAppendage.rotation.z = Math.sin(phase * 2.2) * 0.65;
      rig.rightAppendage.rotation.z = -Math.sin(phase * 2.2) * 0.65;
      break;
    case 'shamble_lurch':
      rig.bodyPivot.rotation.z = s * 0.14;
      rig.bodyPivot.rotation.x = Math.abs(c) * 0.16;
      rig.leftAppendage.rotation.x = s * 0.5;
      rig.rightAppendage.rotation.x = -s * 0.35;
      break;
    case 'skitter_scurry':
      rig.bodyPivot.position.x = s * 0.18;
      rig.bodyPivot.rotation.z = c * 0.12;
      rig.leftAppendage.rotation.y = Math.sin(phase * 2.5) * 0.5;
      rig.rightAppendage.rotation.y = -Math.sin(phase * 2.5) * 0.5;
      break;
    case 'float_bob_pulse': {
      rig.bodyPivot.position.y = 0.22 + s * 0.15;
      const pulse = 1 + c * 0.09;
      rig.bodyPivot.scale.set(pulse, 1 / pulse, pulse);
      rig.crownPivot.rotation.y = phase;
      break;
    }
    case 'pendulum_tick': {
      const stepped = Math.round(s * 2) / 2;
      rig.bodyPivot.rotation.z = stepped * 0.24;
      rig.crownPivot.rotation.y = phase * 2.1;
      rig.leftAppendage.rotation.x = stepped * 0.7;
      rig.rightAppendage.rotation.x = -stepped * 0.7;
      break;
    }
    case 'anime_hover_cast':
      rig.bodyPivot.position.y = 0.26 + s * (0.16 + amp);
      rig.headPivot.rotation.z = Math.sin(phase * 0.5) * 0.12;
      rig.leftAppendage.position.set(Math.cos(phase * 1.2) * 0.62, 0.78 + c * 0.1, Math.sin(phase * 1.2) * 0.62);
      rig.rightAppendage.position.set(-Math.cos(phase * 1.2) * 0.62, 0.78 - c * 0.1, -Math.sin(phase * 1.2) * 0.62);
      rig.leftAppendage.rotation.y = phase;
      rig.rightAppendage.rotation.y = -phase;
      break;
    case 'katana_stance':
      rig.bodyPivot.rotation.x = 0.16 + Math.abs(s) * 0.1;
      rig.bodyPivot.rotation.y = -0.25 + s * 0.12;
      rig.rightAppendage.rotation.x = -0.45 + Math.sin(phase * 1.6) * 0.35;
      rig.leftAppendage.rotation.z = 0.2;
      break;
    case 'mecha_thruster_glide':
      rig.bodyPivot.position.y = 0.24 + s * 0.1;
      rig.bodyPivot.rotation.x = 0.26;
      rig.leftAppendage.rotation.y = 0.2 + s * 0.16;
      rig.rightAppendage.rotation.y = -0.2 - s * 0.16;
      rig.crownPivot.rotation.z = c * 0.08;
      break;
    case 'kitsune_prance':
      rig.bodyPivot.position.y = Math.abs(s) * 0.24;
      rig.bodyPivot.rotation.z = c * 0.15;
      rig.headPivot.rotation.z = -c * 0.12;
      rig.leftAppendage.rotation.y = s * 0.45;
      rig.rightAppendage.rotation.y = -s * 0.45;
      break;
  }

  // Hit flash emissive highlight
  const flashIntensity = hitFlashTimer > 0 ? 0.95 : 0;
  for (const mat of rig.materialsToFlash) {
    if (hitFlashTimer > 0) {
      mat.emissive.setHex(0xffffff);
      mat.emissiveIntensity = flashIntensity;
    } else {
      mat.emissive.setHex(0x000000);
      mat.emissiveIntensity = 0;
    }
  }
}
