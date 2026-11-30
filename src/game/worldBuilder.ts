import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';
import type { EnvChallengeKind, EquippedProp, WinterLevelSpec } from './types';
import { getPropDefinition } from './propCatalog';

export const ARENA_RADIUS = 26;

export function groundHeightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const gentleDrift = Math.sin(x * 0.14) * Math.cos(z * 0.14) * 0.14;
  // Smoothly rise into natural snowy ridge beyond playable arena radius
  if (r > ARENA_RADIUS) {
    const t = Math.min(1, (r - ARENA_RADIUS) / 14);
    return gentleDrift + t * t * 4.8 + Math.sin(x * 0.3 + z * 0.25) * 0.5 * t;
  }
  return gentleDrift;
}

export interface SnowmanRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  scarfTail: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  hatGroup: THREE.Group;
  orbitPropsGroup: THREE.Group;
  snowMats: THREE.MeshStandardMaterial[];
  syncEquippedProps: (props: EquippedProp[]) => void;
}

export function createSnowmanRig(textures: ProceduralTextureSet): SnowmanRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const headGroup = new THREE.Group();
  const hatGroup = new THREE.Group();
  const orbitPropsGroup = new THREE.Group();

  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.95, 20), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const snowMatBase = new THREE.MeshStandardMaterial({
    color: 0xf8fbff,
    roughness: 0.85,
    metalness: 0.02,
    bumpMap: textures.snowBumpMap,
    bumpScale: 0.018,
  });
  const snowMatMid = snowMatBase.clone();
  const snowMatHead = snowMatBase.clone();

  const coalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.2,
  });
  const carrotMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.52,
    metalness: 0.05,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    roughness: 0.88,
    metalness: 0.0,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.86,
    metalness: 0.04,
  });
  const hatMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.15,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.28,
    metalness: 0.7,
  });

  // Lower snowball (bottom sits at y = 0)
  const lower = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), snowMatBase);
  lower.position.y = 0.52;
  lower.castShadow = true;
  lower.receiveShadow = true;
  bodyGroup.add(lower);

  // Middle snowball
  const middle = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), snowMatMid);
  middle.position.y = 1.24;
  middle.castShadow = true;
  bodyGroup.add(middle);

  // Coal chest buttons
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), coalMat);
    btn.position.set(0, 1.08 + i * 0.15, 0.39 - Math.abs(i - 1) * 0.03);
    bodyGroup.add(btn);
  }

  // Head group
  headGroup.position.y = 1.82;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 14), snowMatHead);
  head.castShadow = true;
  headGroup.add(head);

  // Carrot nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.32, 10), carrotMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0, 0.4);
  headGroup.add(nose);

  // Coal eyes
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), coalMat);
  eyeL.position.set(-0.11, 0.09, 0.27);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), coalMat);
  eyeR.position.set(0.11, 0.09, 0.27);
  headGroup.add(eyeL, eyeR);

  // Cozy top hat
  hatGroup.position.y = 0.24;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 16), hatMat);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.32, 16), hatMat);
  crown.position.y = 0.17;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.06, 16), ribbonMat);
  band.position.y = 0.06;
  hatGroup.add(brim, crown, band);
  headGroup.add(hatGroup);

  bodyGroup.add(headGroup);

  // Scarf collar + tail
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.08, 10, 20), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.y = 1.54;
  bodyGroup.add(scarfRing);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.05), scarfMat);
  scarfTail.position.set(0.26, 1.36, -0.18);
  scarfTail.rotation.z = 0.32;
  bodyGroup.add(scarfTail);

  // Birch twig arms
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.62, 6), woodMat);
  leftArm.position.set(-0.56, 1.32, 0.08);
  leftArm.rotation.z = 0.95;
  leftArm.rotation.y = 0.2;
  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.62, 6), woodMat);
  rightArm.position.set(0.56, 1.32, 0.08);
  rightArm.rotation.z = -0.95;
  rightArm.rotation.y = -0.2;
  bodyGroup.add(leftArm, rightArm);

  root.add(bodyGroup);
  root.add(orbitPropsGroup);

  const propGeo = new THREE.OctahedronGeometry(0.16, 0);
  const propRingGeo = new THREE.TorusGeometry(0.18, 0.04, 8, 12);

  const syncEquippedProps = (props: EquippedProp[]) => {
    while (orbitPropsGroup.children.length > 0) {
      const ch = orbitPropsGroup.children[0] as THREE.Mesh;
      orbitPropsGroup.remove(ch);
      if (ch.material && !Array.isArray(ch.material)) ch.material.dispose();
    }
    props.forEach((eq, idx) => {
      const def = getPropDefinition(eq.propId);
      const isHighRank = eq.rank >= 3;
      const mat = new THREE.MeshStandardMaterial({
        color: def.accentHex,
        emissive: def.accentHex,
        emissiveIntensity: 0.25 + eq.rank * 0.1,
        roughness: 0.22,
        metalness: isHighRank ? 0.85 : 0.3,
      });
      const mesh = new THREE.Mesh(eq.rank >= 4 ? propRingGeo : propGeo, mat);
      const a = (idx / Math.max(1, props.length)) * Math.PI * 2;
      const r = 1.35;
      mesh.position.set(Math.cos(a) * r, 1.05 + (idx % 2) * 0.25, Math.sin(a) * r);
      mesh.scale.setScalar(0.85 + eq.rank * 0.12);
      orbitPropsGroup.add(mesh);
    });
  };

  return {
    root,
    bodyGroup,
    headGroup,
    scarfTail,
    leftArm,
    rightArm,
    hatGroup,
    orbitPropsGroup,
    snowMats: [snowMatBase, snowMatMid, snowMatHead],
    syncEquippedProps,
  };
}

export interface WorldEnvironment {
  group: THREE.Group;
  groundMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function buildWinterArena(
  level: WinterLevelSpec,
  textures: ProceduralTextureSet,
): WorldEnvironment {
  const group = new THREE.Group();

  // Extended terrain plane (88x88m) with displaced outer ridge beyond playable radius
  const groundGeo = new THREE.PlaneGeometry(92, 92, 56, 56);
  groundGeo.rotateX(-Math.PI / 2);
  const pos = groundGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, groundHeightAt(x, z));
  }
  groundGeo.computeVertexNormals();

  const groundMat = new THREE.MeshStandardMaterial({
    color: level.groundTint,
    map: textures.snowColorMap,
    bumpMap: textures.snowBumpMap,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.02,
  });

  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  // Subtle playable clearing boundary marker ring (warm wooden fence posts around perimeter)
  const postGeo = new THREE.CylinderGeometry(0.11, 0.14, 1.05, 8);
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x6b4423,
    roughness: 0.85,
    bumpMap: textures.barkBumpMap,
    bumpScale: 0.03,
  });
  const lanternCapMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const capGeo = new THREE.SphereGeometry(0.14, 10, 8);

  const postCount = 24;
  const postsInst = new THREE.InstancedMesh(postGeo, postMat, postCount);
  const capsInst = new THREE.InstancedMesh(capGeo, lanternCapMat, postCount);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < postCount; i++) {
    const a = (i / postCount) * Math.PI * 2;
    const x = Math.cos(a) * (ARENA_RADIUS + 0.6);
    const z = Math.sin(a) * (ARENA_RADIUS + 0.6);
    const y = groundHeightAt(x, z);
    dummy.position.set(x, y + 0.5, z);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    postsInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 1.08, z);
    dummy.updateMatrix();
    capsInst.setMatrixAt(i, dummy.matrix);
  }
  postsInst.instanceMatrix.needsUpdate = true;
  capsInst.instanceMatrix.needsUpdate = true;
  postsInst.computeBoundingSphere();
  capsInst.computeBoundingSphere();
  group.add(postsInst, capsInst);

  // Natural outer + mid-clearing evergreen pine tree grove (InstancedMesh > 20 instances with ±15% scale & tint variation)
  const treeCount = 86;
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 1.8, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
  const tier1Geo = new THREE.ConeGeometry(1.45, 2.5, 9);
  const tier2Geo = new THREE.ConeGeometry(1.05, 2.0, 9);
  const snowCapGeo = new THREE.ConeGeometry(0.76, 1.15, 9);

  const pineMat = new THREE.MeshStandardMaterial({ color: 0x1f5c43, roughness: 0.82 });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const cones1 = new THREE.InstancedMesh(tier1Geo, pineMat, treeCount);
  const cones2 = new THREE.InstancedMesh(tier2Geo, pineMat, treeCount);
  const snowCaps = new THREE.InstancedMesh(snowCapGeo, snowCapMat, treeCount);
  trunks.castShadow = true;
  cones1.castShadow = true;

  const tintColor = new THREE.Color();
  for (let i = 0; i < treeCount; i++) {
    let x: number;
    let z: number;
    let sc: number;
    if (i < 18) {
      // Mid-clearing cozy pine clusters visible right in spawn & title camera framing
      const angle = (i / 18) * Math.PI * 2 + (i % 2) * 0.12;
      const rad = 11.5 + (i % 3) * 3.8;
      x = Math.cos(angle) * rad;
      z = Math.sin(angle) * rad;
      sc = 0.9 + (i % 4) * 0.1;
    } else {
      const idx = i - 18;
      const ring = idx < 42 ? 0 : 1;
      const angle = (idx * 2.39996) % (Math.PI * 2);
      const rad = ARENA_RADIUS + 2.8 + ring * 5.2 + ((idx * 17) % 5) * 0.9;
      x = Math.cos(angle) * rad;
      z = Math.sin(angle) * rad;
      sc = 0.85 + ((idx * 13) % 10) * 0.04;
    }
    const y = groundHeightAt(x, z);

    dummy.position.set(x, y + 0.85 * sc, z);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 2.4 * sc, z);
    dummy.updateMatrix();
    cones1.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 3.65 * sc, z);
    dummy.updateMatrix();
    cones2.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 4.45 * sc, z);
    dummy.updateMatrix();
    snowCaps.setMatrixAt(i, dummy.matrix);

    tintColor.setHex(i % 3 === 0 ? 0x266b4e : i % 3 === 1 ? 0x1b4d38 : 0x2e7556);
    cones1.setColorAt(i, tintColor);
    cones2.setColorAt(i, tintColor);
  }
  trunks.instanceMatrix.needsUpdate = true;
  cones1.instanceMatrix.needsUpdate = true;
  cones2.instanceMatrix.needsUpdate = true;
  snowCaps.instanceMatrix.needsUpdate = true;
  if (cones1.instanceColor) cones1.instanceColor.needsUpdate = true;
  if (cones2.instanceColor) cones2.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  cones1.computeBoundingSphere();
  cones2.computeBoundingSphere();
  snowCaps.computeBoundingSphere();
  group.add(trunks, cones1, cones2, snowCaps);

  // Cozy Timber Winter Lodge Landmark (5-part composite structure at z = -13.5, x = -4)
  const lodge = new THREE.Group();
  const lx = -4.5;
  const lz = -13.0;
  lodge.position.set(lx, groundHeightAt(lx, lz), lz);
  lodge.rotation.y = 0.35;
  const cabinWallMat = new THREE.MeshStandardMaterial({ color: 0x7c4a27, roughness: 0.85 });
  const cabinRoofMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });
  const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 2.8), cabinWallMat);
  cabinBody.position.y = 1.1;
  cabinBody.castShadow = true;
  const cabinRoof = new THREE.Mesh(new THREE.ConeGeometry(2.85, 1.8, 4), cabinRoofMat);
  cabinRoof.position.y = 3.05;
  cabinRoof.rotation.y = Math.PI / 4;
  cabinRoof.castShadow = true;
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 0.55), postMat);
  chimney.position.set(0.9, 3.2, -0.4);
  const winFront = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.75, 0.1), windowGlowMat);
  winFront.position.set(-0.6, 1.25, 1.41);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.35, 0.12), postMat);
  door.position.set(0.6, 0.68, 1.41);
  lodge.add(cabinBody, cabinRoof, chimney, winFront, door);
  group.add(lodge);

  // Scattered snow rocks around perimeter
  const rockCount = 26;
  const rockGeo = new THREE.DodecahedronGeometry(1.1, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7b8ea3, roughness: 0.88 });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * Math.PI * 2 + 0.14;
    const rad = ARENA_RADIUS + 1.8 + ((i * 7) % 4) * 1.4;
    const x = Math.cos(a) * rad;
    const z = Math.sin(a) * rad;
    const y = groundHeightAt(x, z);
    dummy.position.set(x, y + 0.45, z);
    dummy.rotation.set(i * 0.5, i * 1.1, 0);
    dummy.scale.set(0.9 + (i % 3) * 0.25, 0.7 + (i % 2) * 0.2, 0.9 + (i % 4) * 0.2);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  }
  rocks.instanceMatrix.needsUpdate = true;
  rocks.computeBoundingSphere();
  group.add(rocks);

  return {
    group,
    groundMat,
    dispose: () => {
      groundGeo.dispose();
      groundMat.dispose();
      postGeo.dispose();
      postMat.dispose();
      capGeo.dispose();
      lanternCapMat.dispose();
      trunkGeo.dispose();
      trunkMat.dispose();
      tier1Geo.dispose();
      tier2Geo.dispose();
      snowCapGeo.dispose();
      pineMat.dispose();
      snowCapMat.dispose();
      rockGeo.dispose();
      rockMat.dispose();
    },
  };
}

export interface EnvChallengeVisual {
  group: THREE.Group;
  indicatorMesh: THREE.Mesh;
  telegraphRing: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
}

export function createEnvChallengeMesh(
  kind: EnvChallengeKind,
  x: number,
  z: number,
  textures: ProceduralTextureSet,
): EnvChallengeVisual {
  const group = new THREE.Group();
  const y = groundHeightAt(x, z);
  group.position.set(x, y, z);

  let coreMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 });
  let indicatorMesh: THREE.Mesh;

  const teleMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const telegraphRing = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.15, 24), teleMat);
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.04;
  telegraphRing.visible = false;
  group.add(telegraphRing);

  switch (kind) {
    case 'hearth_brazier': {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.72, 0.55, 8),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 }),
      );
      base.position.y = 0.28;
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 0.42, 0.3, 10),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.7 }),
      );
      bowl.position.y = 0.65;
      coreMat = new THREE.MeshStandardMaterial({
        color: 0xfb923c,
        emissive: 0xf97316,
        emissiveIntensity: 0.2,
        roughness: 0.3,
      });
      indicatorMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), coreMat);
      indicatorMesh.position.y = 0.96;
      teleMat.color.setHex(0xfb923c);
      group.add(base, bowl, indicatorMesh);
      break;
    }
    case 'thin_ice': {
      coreMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.iceCrackMap,
        transparent: true,
        opacity: 0.85,
        roughness: 0.14,
        metalness: 0.1,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      indicatorMesh = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.04, 18), coreMat);
      indicatorMesh.position.y = 0.035;
      group.add(indicatorMesh);
      break;
    }
    case 'avalanche_boulder': {
      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.85, 0.25, 10),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88 }),
      );
      plinth.position.y = 0.12;
      coreMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.72,
        bumpMap: textures.snowBumpMap,
        bumpScale: 0.04,
      });
      indicatorMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.82, 0), coreMat);
      indicatorMesh.position.y = 0.92;
      indicatorMesh.castShadow = true;
      group.add(plinth, indicatorMesh);
      break;
    }
    case 'frost_geyser': {
      const vent = new THREE.Mesh(
        new THREE.TorusGeometry(0.7, 0.22, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, metalness: 0.2 }),
      );
      vent.rotation.x = Math.PI / 2;
      vent.position.y = 0.12;
      coreMat = new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.65,
        roughness: 0.2,
      });
      indicatorMesh = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.8, 8), coreMat);
      indicatorMesh.position.y = 0.42;
      teleMat.color.setHex(0x22d3ee);
      group.add(vent, indicatorMesh);
      break;
    }
    case 'workshop_shrine': {
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.55, 0.8),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }),
      );
      bench.position.y = 0.28;
      coreMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.7,
        roughness: 0.2,
        metalness: 0.8,
      });
      indicatorMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), coreMat);
      indicatorMesh.position.y = 1.05;
      teleMat.color.setHex(0xfde047);
      telegraphRing.visible = true;
      group.add(bench, indicatorMesh);
      break;
    }
    case 'gift_crate': {
      coreMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
      indicatorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 0.9), coreMat);
      indicatorMesh.position.y = 0.44;
      indicatorMesh.castShadow = true;
      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(0.94, 0.2, 0.94),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.6 }),
      );
      ribbon.position.y = 0.45;
      const ribbon2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.88, 0.94),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.6 }),
      );
      ribbon2.position.y = 0.45;
      group.add(indicatorMesh, ribbon, ribbon2);
      break;
    }
  }

  return {
    group,
    indicatorMesh,
    telegraphRing,
    coreMat,
  };
}
