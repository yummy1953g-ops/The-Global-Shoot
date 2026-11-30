import * as THREE from 'three';
import type { FocusAuraParams } from './types';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _targetPrimary = new THREE.Color();
const _targetSecondary = new THREE.Color();

const FOCUS_SIGIL_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uPulseBoost;
  varying vec2 vLocalPos;

  void main() {
    vec3 pos = position;
    float ang = atan(pos.z, pos.x);
    float ripple = sin(uTime * (3.5 + uIntensity * 5.0) + ang * 6.0) * (0.03 + uIntensity * 0.06);
    float expand = 1.0 + uPulseBoost * 0.22 + ripple;
    pos.xz *= expand;
    vLocalPos = pos.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FOCUS_SIGIL_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uPulseBoost;
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  varying vec2 vLocalPos;

  void main() {
    if (uIntensity <= 0.01) discard;

    float r = length(vLocalPos);
    float ang = atan(vLocalPos.y, vLocalPos.x);

    // Outer arcane focus ring + inner pulsing ring + rotating notched glyphs
    float outerBand = smoothstep(0.62, 0.72, r) * (1.0 - smoothstep(0.95, 1.06, r));
    float innerBand = smoothstep(0.36, 0.44, r) * (1.0 - smoothstep(0.56, 0.64, r));
    float softDisc = (1.0 - smoothstep(0.25, 1.02, r)) * 0.34;

    float spinSpeed = 1.6 + uIntensity * 4.5;
    float glyphWave = sin(ang * 8.0 - uTime * spinSpeed);
    float glyphSteps = step(-0.15, glyphWave);
    float innerSpin = step(0.1, sin(ang * 6.0 + uTime * (spinSpeed * 1.25)));

    // Expanding shock ripples proportional to combo intensity
    float shockWave = smoothstep(0.35, 0.9, sin(r * 16.0 - uTime * (4.0 + uIntensity * 7.0)));

    float energy = outerBand * mix(0.45, 1.0, glyphSteps) + innerBand * mix(0.35, 0.95, innerSpin) + softDisc;
    energy += shockWave * outerBand * (0.2 + uIntensity * 0.35);

    // Dark-contrast outer trim keeps ring crisp against bright snow terrain
    float rimMask = smoothstep(0.88, 0.99, r) * (1.0 - smoothstep(0.99, 1.07, r));
    vec3 coreCol = mix(uPrimaryColor, uSecondaryColor, clamp(innerBand + shockWave * 0.45 + uPulseBoost * 0.6, 0.0, 1.0));
    vec3 finalCol = mix(coreCol, vec3(0.06, 0.14, 0.28), rimMask * 0.38);

    float alpha = clamp(energy * (0.32 + uIntensity * 0.68 + uPulseBoost * 0.28), 0.0, 0.95);
    if (alpha < 0.04) discard;

    gl_FragColor = vec4(finalCol, alpha);
  }
`;

const FOCUS_COLUMN_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float h = clamp(uv.y, 0.0, 1.0);
    float wave = sin(uTime * (5.0 + uIntensity * 6.0) - h * 6.0 + atan(pos.z, pos.x) * 3.0);
    pos.xz *= 1.0 + wave * (0.04 + uIntensity * 0.085) * h;
    pos.y *= 0.55 + uIntensity * 0.65;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FOCUS_COLUMN_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uPulseBoost;
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  varying vec2 vUv;

  void main() {
    float columnVis = smoothstep(0.14, 0.45, uIntensity);
    if (columnVis <= 0.01) discard;

    float twist = sin(vUv.x * 37.699 - vUv.y * 9.0 + uTime * (4.5 + uIntensity * 6.5));
    float secondTwist = sin(vUv.x * 25.132 + vUv.y * 5.0 + uTime * (3.2 + uIntensity * 4.5));
    float flame = step(0.15 - uIntensity * 0.22, twist * 0.65 + secondTwist * 0.35);
    float coreHighlight = step(0.68, twist);

    float fadeY = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y));
    vec3 col = mix(uPrimaryColor, uSecondaryColor, coreHighlight + uPulseBoost * 0.4);
    float alpha = flame * fadeY * columnVis * (0.26 + uIntensity * 0.42);
    if (alpha < 0.04) discard;

    gl_FragColor = vec4(col, alpha);
  }
`;

export interface SnowmanFocusAuraRig {
  group: THREE.Group;
  update: (time: number, dt: number, params: FocusAuraParams, tierJustIncreased: boolean) => void;
  reset: () => void;
  dispose: () => void;
}

export function createSnowmanFocusAura(): SnowmanFocusAuraRig {
  const group = new THREE.Group();

  const sigilGeo = new THREE.RingGeometry(0.18, 1.08, 48, 2);
  sigilGeo.rotateX(-Math.PI / 2);

  const columnGeo = new THREE.CylinderGeometry(1.06, 0.62, 2.25, 32, 8, true);
  columnGeo.translate(0, 1.12, 0);

  const haloGeo = new THREE.TorusGeometry(0.95, 0.042, 8, 40);
  haloGeo.rotateX(Math.PI / 2);

  const sigilMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uPulseBoost: { value: 0 },
      uPrimaryColor: { value: new THREE.Color(0x38bdf8) },
      uSecondaryColor: { value: new THREE.Color(0xe0f2fe) },
    },
    vertexShader: FOCUS_SIGIL_VERTEX,
    fragmentShader: FOCUS_SIGIL_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const columnMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uPulseBoost: { value: 0 },
      uPrimaryColor: { value: new THREE.Color(0x38bdf8) },
      uSecondaryColor: { value: new THREE.Color(0xfde047) },
    },
    vertexShader: FOCUS_COLUMN_VERTEX,
    fragmentShader: FOCUS_COLUMN_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const sigilMesh = new THREE.Mesh(sigilGeo, sigilMat);
  sigilMesh.position.y = 0.055;
  sigilMesh.renderOrder = 2;

  const columnMesh = new THREE.Mesh(columnGeo, columnMat);
  columnMesh.renderOrder = 3;

  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  haloMesh.position.y = 1.05;
  haloMesh.renderOrder = 4;

  group.add(sigilMesh, columnMesh, haloMesh);
  group.visible = false;

  let smoothIntensity = 0;
  let pulseBoost = 0;

  return {
    group,
    update: (time: number, dt: number, params: FocusAuraParams, tierJustIncreased: boolean) => {
      const damp = 1 - Math.exp(-8.5 * Math.max(0.001, dt));
      smoothIntensity = THREE.MathUtils.lerp(smoothIntensity, params.intensity, damp);

      if (tierJustIncreased) {
        pulseBoost = 1.0;
      } else {
        pulseBoost = Math.max(0, pulseBoost - dt * 2.4);
      }

      if (smoothIntensity < 0.012 && params.intensity === 0) {
        group.visible = false;
        return;
      }

      group.visible = true;

      _targetPrimary.setHex(params.primaryHex);
      _targetSecondary.setHex(params.secondaryHex);

      sigilMat.uniforms.uTime.value = time;
      sigilMat.uniforms.uIntensity.value = smoothIntensity;
      sigilMat.uniforms.uPulseBoost.value = pulseBoost;
      sigilMat.uniforms.uPrimaryColor.value.lerp(_targetPrimary, damp);
      sigilMat.uniforms.uSecondaryColor.value.lerp(_targetSecondary, damp);

      columnMat.uniforms.uTime.value = time;
      columnMat.uniforms.uIntensity.value = smoothIntensity;
      columnMat.uniforms.uPulseBoost.value = pulseBoost;
      columnMat.uniforms.uPrimaryColor.value.lerp(_targetPrimary, damp);
      columnMat.uniforms.uSecondaryColor.value.lerp(_targetSecondary, damp);

      const targetRadiusScale = params.ringRadius;
      sigilMesh.scale.setScalar(THREE.MathUtils.lerp(sigilMesh.scale.x, targetRadiusScale, damp));
      columnMesh.scale.setScalar(0.86 + smoothIntensity * 0.42);

      // Floating tilted energy halo intensifies at 2.0x+ combo tiers
      const haloVisible = smoothIntensity > 0.22;
      haloMesh.visible = haloVisible;
      if (haloVisible) {
        haloMat.opacity = Math.min(0.88, (smoothIntensity - 0.22) * 1.1 + pulseBoost * 0.2);
        haloMat.color.copy(sigilMat.uniforms.uSecondaryColor.value);
        haloMesh.scale.setScalar(0.85 + smoothIntensity * 0.45 + pulseBoost * 0.14);
        haloMesh.rotation.z = Math.sin(time * 2.4) * (0.14 + smoothIntensity * 0.16);
        haloMesh.rotation.x = Math.cos(time * 2.1) * (0.12 + smoothIntensity * 0.14);
        haloMesh.rotation.y += dt * params.orbitSpeed * 0.85;
        haloMesh.position.y = 0.92 + Math.sin(time * 3.6) * 0.12;
      }
    },
    reset: () => {
      smoothIntensity = 0;
      pulseBoost = 0;
      group.visible = false;
    },
    dispose: () => {
      sigilGeo.dispose();
      columnGeo.dispose();
      haloGeo.dispose();
      sigilMat.dispose();
      columnMat.dispose();
      haloMat.dispose();
    },
  };
}

interface FocusParticleSlot {
  active: boolean;
  angle: number;
  radius: number;
  radialVel: number;
  angularVel: number;
  y: number;
  vy: number;
  centerX: number;
  centerZ: number;
  life: number;
  maxLife: number;
  size: number;
  colorHex: number;
}

// Dynamic zero-GC pooled Focus Aura particle emitter that swirls upward around the snowman
export class FocusParticleEmitter {
  public readonly mesh: THREE.InstancedMesh;
  private readonly slots: FocusParticleSlot[] = [];
  private cursor = 0;
  private emitAccum = 0;

  constructor(maxParticles = 112) {
    const geo = new THREE.OctahedronGeometry(0.11, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, maxParticles);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;

    for (let i = 0; i < maxParticles; i++) {
      this.slots.push({
        active: false,
        angle: 0,
        radius: 1,
        radialVel: 0,
        angularVel: 0,
        y: -50,
        vy: 0,
        centerX: 0,
        centerZ: 0,
        life: 0,
        maxLife: 0.8,
        size: 1,
        colorHex: 0x38bdf8,
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
      _color.setHex(0x38bdf8);
      this.mesh.setColorAt(i, _color);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  private spawnOne(
    px: number,
    py: number,
    pz: number,
    params: FocusAuraParams,
    isDash: boolean,
    burstMode: boolean,
  ): void {
    const slot = this.slots[this.cursor];
    this.cursor = (this.cursor + 1) % this.slots.length;

    const ang = Math.random() * Math.PI * 2;
    const baseRad = params.ringRadius * (burstMode ? 0.55 + Math.random() * 0.3 : 0.42 + Math.random() * 0.52);

    slot.active = true;
    slot.centerX = px;
    slot.centerZ = pz;
    slot.angle = ang;
    slot.radius = baseRad;
    slot.radialVel = burstMode ? 2.6 + Math.random() * 1.4 : (Math.random() - 0.35) * (0.45 + params.intensity * 0.9);
    slot.angularVel = params.orbitSpeed * (0.68 + Math.random() * 0.55);
    slot.y = py + 0.14 + Math.random() * 0.45;
    slot.vy =
      (burstMode ? 2.4 : 1.75) +
      params.intensity * 3.1 +
      Math.random() * 1.3 +
      (isDash ? 1.5 : 0);
    slot.maxLife = burstMode ? 0.55 + Math.random() * 0.25 : 0.52 + params.intensity * 0.34 + Math.random() * 0.28;
    slot.life = slot.maxLife;
    slot.size = (burstMode ? 1.15 : 0.72 + params.intensity * 0.75) * (0.75 + Math.random() * 0.55);

    const roll = Math.random();
    if (roll < 0.48) {
      slot.colorHex = params.primaryHex;
    } else if (roll < 0.88) {
      slot.colorHex = params.secondaryHex;
    } else {
      slot.colorHex = params.intensity >= 0.75 ? 0xfef08a : 0xe0f2fe;
    }
  }

  public emitTierBurst(px: number, py: number, pz: number, params: FocusAuraParams): void {
    const burstCount = 12 + Math.min(14, params.tier * 2);
    for (let i = 0; i < burstCount; i++) {
      this.spawnOne(px, py, pz, params, false, true);
    }
  }

  public update(
    dt: number,
    px: number,
    py: number,
    pz: number,
    isDash: boolean,
    params: FocusAuraParams,
    tierJustIncreased: boolean,
  ): void {
    if (tierJustIncreased && params.intensity > 0) {
      this.emitTierBurst(px, py, pz, params);
    }

    if (params.emissionRate > 0) {
      const rateMult = isDash ? 1.45 : 1.0;
      this.emitAccum += params.emissionRate * rateMult * dt;
      const toSpawn = Math.min(8, Math.floor(this.emitAccum));
      if (toSpawn > 0) {
        this.emitAccum -= toSpawn;
        for (let i = 0; i < toSpawn; i++) {
          this.spawnOne(px, py, pz, params, isDash, false);
        }
      }
    } else {
      this.emitAccum = 0;
    }

    let dirty = false;
    const followAlpha = 1 - Math.exp(-9.0 * Math.max(0.001, dt));

    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      dirty = true;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      // Gently pull orbit center toward moving snowman while trailing slightly behind dashes
      s.centerX = THREE.MathUtils.lerp(s.centerX, px, followAlpha);
      s.centerZ = THREE.MathUtils.lerp(s.centerZ, pz, followAlpha);
      s.angle += s.angularVel * dt;
      s.radius = Math.max(0.32, s.radius + s.radialVel * dt);
      s.y += s.vy * dt;

      const t = s.life / s.maxLife;
      const pulse = Math.sin((1 - t) * Math.PI);
      const scaleXZ = s.size * (0.45 + 0.65 * pulse);
      const scaleY = scaleXZ * (1.5 + params.intensity * 1.15);

      const wx = s.centerX + Math.cos(s.angle) * s.radius;
      const wz = s.centerZ + Math.sin(s.angle) * s.radius;

      _dummy.position.set(wx, s.y, wz);
      _dummy.rotation.set(0.28, -s.angle, 0.22);
      _dummy.scale.set(scaleXZ, scaleY, scaleXZ);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);

      _color.setHex(s.colorHex);
      this.mesh.setColorAt(i, _color);
    }

    if (dirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    }
  }

  public clear(): void {
    this.emitAccum = 0;
    for (let i = 0; i < this.slots.length; i++) {
      this.slots[i].active = false;
      _dummy.position.set(0, -50, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
