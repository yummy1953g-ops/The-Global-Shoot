import * as THREE from 'three';

// Shared geometry pool for Anime Elite particle aura shaders (zero per-spawn BufferGeometry allocations)
export class AnimeAuraGeoPool {
  outerRingGeo: THREE.RingGeometry;
  innerRingGeo: THREE.RingGeometry;
  celTrailRibbonGeo: THREE.CylinderGeometry;
  particleGeo: THREE.BufferGeometry;

  constructor() {
    this.outerRingGeo = new THREE.RingGeometry(0.76, 1.48, 40, 2);
    this.outerRingGeo.rotateX(-Math.PI / 2);

    this.innerRingGeo = new THREE.RingGeometry(0.45, 0.85, 32, 2);
    this.innerRingGeo.rotateX(-Math.PI / 2);

    // Open-ended tapered cel-shaded aura shell around the elite
    this.celTrailRibbonGeo = new THREE.CylinderGeometry(0.95, 0.58, 2.05, 24, 6, true);
    this.celTrailRibbonGeo.translate(0, 1.02, 0);

    // 32 procedural spiraling aura particles with custom per-vertex phase & orbit radius
    const count = 32;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const radii = new Float32Array(count);
    const speeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = 0.68 + (i % 4) * 0.19;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = ((i * 0.37) % 1) * 1.9;
      positions[i * 3 + 2] = Math.sin(a) * r;
      phases[i] = (i / count) * Math.PI * 2;
      radii[i] = r;
      speeds[i] = 0.9 + (i % 5) * 0.28;
    }

    this.particleGeo = new THREE.BufferGeometry();
    this.particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.particleGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    this.particleGeo.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));
    this.particleGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  }

  public dispose(): void {
    this.outerRingGeo.dispose();
    this.innerRingGeo.dispose();
    this.celTrailRibbonGeo.dispose();
    this.particleGeo.dispose();
  }
}

export interface AnimeEliteAuraRig {
  group: THREE.Group;
  update: (time: number, dt: number, worldVx: number, worldVz: number) => void;
  dispose: () => void;
}

const RING_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPulseFreq;
  varying vec2 vPos;

  void main() {
    vec3 pos = position;
    float r = length(pos.xz);
    float ang = atan(pos.z, pos.x);
    // Oscillating radial breath + gentle anime shockwave ripple
    float wave = sin(uTime * uPulseFreq + ang * 4.0) * 0.085;
    pos.xz *= 1.0 + wave;
    pos.y += sin(uTime * (uPulseFreq * 1.4) + r * 6.0) * 0.035;
    vPos = pos.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const RING_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uRotSpeed;
  uniform float uSegments;
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  varying vec2 vPos;

  void main() {
    float r = length(vPos);
    float ang = atan(vPos.y, vPos.x) + uTime * uRotSpeed;

    // Cel-shaded hard-edge concentric rings
    float bandA = smoothstep(0.62, 0.68, r) * (1.0 - smoothstep(1.38, 1.48, r));
    float midCut = step(0.15, abs(sin(r * 16.0 - uTime * 5.0)));
    float seg = sin(ang * uSegments);
    // Hard cel quantization of angular energy arcs
    float celArc = step(-0.22, seg);
    float highlightArc = step(0.62, seg);

    vec3 col = mix(uPrimaryColor, uSecondaryColor, highlightArc);
    float pulse = 0.72 + 0.28 * sin(uTime * 6.0 + r * 4.0);
    float alpha = bandA * mix(0.28, 0.92, celArc * midCut) * pulse;
    if (alpha < 0.04) discard;

    gl_FragColor = vec4(col * 1.25, alpha);
  }
`;

const TRAIL_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uTrailOffset;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    // Bend upper cel-shaded aura trails backward along enemy velocity
    float h = clamp(uv.y, 0.0, 1.0);
    float flutter = sin(uTime * 7.5 + pos.x * 4.5 + h * 5.0) * 0.09 * h;
    pos.x += uTrailOffset.x * h * h + flutter;
    pos.z += uTrailOffset.y * h * h - flutter * 0.6;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const TRAIL_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  varying vec2 vUv;

  void main() {
    // Rising cel-shaded energy streaks wrapping vertically
    float swirl = sin(vUv.x * 31.4159 - vUv.y * 8.0 + uTime * 6.5);
    float ribbon = step(0.18, swirl);
    float secondaryStreak = step(0.76, swirl);
    float fadeY = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));

    vec3 celCol = mix(uPrimaryColor, uSecondaryColor, secondaryStreak);
    float alpha = ribbon * fadeY * 0.62;
    if (alpha < 0.04) discard;

    gl_FragColor = vec4(celCol * 1.3, alpha);
  }
`;

const PARTICLE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uTrailOffset;
  attribute float aPhase;
  attribute float aRadius;
  attribute float aSpeed;
  varying float vLife;
  varying float vColorMix;

  void main() {
    float cycle = fract(aPhase * 0.15915 + uTime * 0.42 * aSpeed);
    vLife = cycle;
    vColorMix = step(0.5, fract(aPhase * 1.7));

    float ang = aPhase + uTime * (1.6 + aSpeed);
    float rad = aRadius * (1.0 + sin(uTime * 4.0 + aPhase) * 0.18);
    vec3 pos = vec3(
      cos(ang) * rad + uTrailOffset.x * cycle * 0.9,
      cycle * 2.15 + 0.12,
      sin(ang) * rad + uTrailOffset.y * cycle * 0.9
    );

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = clamp((135.0 / max(1.0, -mvPos.z)) * (1.0 - cycle * 0.65), 3.0, 22.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  varying float vLife;
  varying float vColorMix;

  void main() {
    // Crisp cel-shaded diamond/circle spark (no blurry Gaussian halo)
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float d = abs(p.x) + abs(p.y); // diamond anime spark silhouette
    float core = 1.0 - step(0.95, d);
    float innerCore = 1.0 - step(0.45, d);
    if (core < 0.1) discard;

    vec3 baseCol = mix(uPrimaryColor, uSecondaryColor, vColorMix);
    vec3 finalCol = mix(baseCol, vec3(1.0, 0.98, 0.9), innerCore);
    float alpha = (1.0 - smoothstep(0.65, 1.0, vLife)) * 0.92;
    gl_FragColor = vec4(finalCol, alpha);
  }
`;

export function createAnimeEliteAura(
  geoPool: AnimeAuraGeoPool,
  primaryHex: number,
  secondaryHex = 0xfde047,
): AnimeEliteAuraRig {
  const group = new THREE.Group();
  const c1 = new THREE.Color(primaryHex);
  const c2 = new THREE.Color(secondaryHex);
  const trailVec = new THREE.Vector2(0, 0);

  const outerRingMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPulseFreq: { value: 4.5 },
      uRotSpeed: { value: 2.2 },
      uSegments: { value: 6.0 },
      uPrimaryColor: { value: c1 },
      uSecondaryColor: { value: c2 },
    },
    vertexShader: RING_VERTEX_SHADER,
    fragmentShader: RING_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const innerRingMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPulseFreq: { value: 6.2 },
      uRotSpeed: { value: -3.1 },
      uSegments: { value: 4.0 },
      uPrimaryColor: { value: c2 },
      uSecondaryColor: { value: c1 },
    },
    vertexShader: RING_VERTEX_SHADER,
    fragmentShader: RING_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const trailMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTrailOffset: { value: trailVec },
      uPrimaryColor: { value: c1 },
      uSecondaryColor: { value: c2 },
    },
    vertexShader: TRAIL_VERTEX_SHADER,
    fragmentShader: TRAIL_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const particleMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTrailOffset: { value: trailVec },
      uPrimaryColor: { value: c1 },
      uSecondaryColor: { value: c2 },
    },
    vertexShader: PARTICLE_VERTEX_SHADER,
    fragmentShader: PARTICLE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const outerRing = new THREE.Mesh(geoPool.outerRingGeo, outerRingMat);
  outerRing.position.y = 0.045;
  outerRing.renderOrder = 2;

  const innerRing = new THREE.Mesh(geoPool.innerRingGeo, innerRingMat);
  innerRing.position.y = 0.085;
  innerRing.renderOrder = 2;

  const trailRibbon = new THREE.Mesh(geoPool.celTrailRibbonGeo, trailMat);
  trailRibbon.renderOrder = 3;

  const particles = new THREE.Points(geoPool.particleGeo, particleMat);
  particles.frustumCulled = false;
  particles.renderOrder = 4;

  group.add(outerRing, innerRing, trailRibbon, particles);

  return {
    group,
    update: (time: number, dt: number, worldVx: number, worldVz: number) => {
      outerRingMat.uniforms.uTime.value = time;
      innerRingMat.uniforms.uTime.value = time;
      trailMat.uniforms.uTime.value = time;
      particleMat.uniforms.uTime.value = time;

      // Convert world velocity into local rig space (group inherits enemy root yaw)
      const yaw = group.parent ? group.parent.rotation.y : 0;
      const cosY = Math.cos(-yaw);
      const sinY = Math.sin(-yaw);
      const localVx = worldVx * cosY - worldVz * sinY;
      const localVz = worldVx * sinY + worldVz * cosY;

      const targetTx = THREE.MathUtils.clamp(-localVx * 0.18, -1.25, 1.25);
      const targetTz = THREE.MathUtils.clamp(-localVz * 0.18, -1.25, 1.25);
      const damp = 1 - Math.exp(-8 * Math.max(0.001, dt));
      trailVec.x = THREE.MathUtils.lerp(trailVec.x, targetTx, damp);
      trailVec.y = THREE.MathUtils.lerp(trailVec.y, targetTz, damp);

      // Gentle vertical oscillation of inner ring for kinetic anime aura energy
      innerRing.position.y = 0.1 + Math.sin(time * 4.4) * 0.055;
      outerRing.scale.setScalar(1.0 + Math.sin(time * 3.6) * 0.07);
    },
    dispose: () => {
      outerRingMat.dispose();
      innerRingMat.dispose();
      trailMat.dispose();
      particleMat.dispose();
    },
  };
}
