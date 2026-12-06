import * as THREE from 'three';
import { createRandom, spiralPoint } from '../utils/math';

export interface GalaxyOptions {
  particleCount: number;
  radius: number;
  arms: number;
  seed: number;
}

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uEnergy;
  uniform float uSize;

  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float pulse = 0.82 + 0.18 * sin(uTime * 1.4 + aPhase);
    float energy = 1.0 + uEnergy * 1.6;
    float perspective = 300.0 / max(0.001, -mvPosition.z);

    gl_PointSize = clamp(aSize * uSize * uPixelRatio * energy * perspective * pulse, 0.5, 16.0);
    vAlpha = 0.5 + 0.5 * sin(uTime * 1.1 + aPhase);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float dist = length(uv);
    if (dist > 0.5) discard;

    float glow = pow(smoothstep(0.5, 0.0, dist), 1.8);
    float core = smoothstep(0.18, 0.0, dist);

    vec3 color = vColor + core * 0.6;
    gl_FragColor = vec4(color, glow * vAlpha);
  }
`;

const INNER_HUE = 0.53;
const OUTER_HUE = 0.79;
const GOLD_HUE = 0.09;

export class Galaxy {
  readonly object = new THREE.Group();

  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.ShaderMaterial;
  private readonly spinSpeed = 0.035;

  constructor(options: GalaxyOptions) {
    const { particleCount, radius, arms, seed } = options;
    const random = createRandom(seed);

    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);
    const color = new THREE.Color();

    for (let i = 0; i < particleCount; i += 1) {
      const point = spiralPoint(
        i,
        particleCount,
        { armCount: arms, radius, spin: 1.35, randomness: 0.32, thickness: 0.7 },
        random,
      );

      positions[i * 3] = point.x;
      positions[i * 3 + 1] = point.y;
      positions[i * 3 + 2] = point.z;

      const radial = Math.min(1, Math.hypot(point.x, point.z) / radius);
      const hue = random() < 0.04 ? GOLD_HUE : INNER_HUE + (OUTER_HUE - INNER_HUE) * radial;
      color.setHSL(hue, 0.75 + random() * 0.2, 0.5 + random() * 0.2);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;

      sizes[i] = 0.25 + random() * 1.15;
      phases[i] = random() * Math.PI * 2;
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uEnergy: { value: 0 },
        uSize: { value: 0.22 },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(this.geometry, this.material);
    points.frustumCulled = false;
    this.object.add(points);

    const coreGeometry = new THREE.IcosahedronGeometry(0.32, 3);
    const coreMaterial = new THREE.MeshBasicMaterial({ color: 0xfff6e0 });
    const core = new THREE.Mesh(coreGeometry, coreMaterial);
    this.object.add(core);
    this.object.userData.core = core;
  }

  setPixelRatio(ratio: number): void {
    this.material.uniforms.uPixelRatio.value = ratio;
  }

  update(elapsed: number, delta: number, energy: number): void {
    this.material.uniforms.uTime.value = elapsed;
    this.material.uniforms.uEnergy.value = energy;
    this.object.rotation.y += this.spinSpeed * delta * (1 + energy * 2);

    const core = this.object.userData.core as THREE.Mesh | undefined;
    if (core) {
      const scale = 1 + energy * 0.9 + Math.sin(elapsed * 1.6) * 0.04;
      core.scale.setScalar(scale);
    }
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
    const core = this.object.userData.core as THREE.Mesh | undefined;
    if (core) {
      core.geometry.dispose();
      (core.material as THREE.Material).dispose();
    }
    this.object.clear();
  }
}
