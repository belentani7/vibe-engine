import * as THREE from 'three';
import { createRandom } from '../utils/math';

export interface StarfieldOptions {
  count: number;
  radius: number;
  seed: number;
}

/** Distant background stars on a hollow shell, cheap to render. */
export class Starfield {
  readonly object: THREE.Points;

  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.PointsMaterial;
  private readonly speed = 0.004;

  constructor(options: StarfieldOptions) {
    const { count, radius, seed } = options;
    const random = createRandom(seed);

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const color = new THREE.Color();

    for (let i = 0; i < count; i += 1) {
      const u = random() * 2 - 1;
      const theta = random() * Math.PI * 2;
      const r = radius * (0.65 + random() * 0.35);
      const s = Math.sqrt(1 - u * u);

      positions[i * 3] = r * s * Math.cos(theta);
      positions[i * 3 + 1] = r * u;
      positions[i * 3 + 2] = r * s * Math.sin(theta);

      color.setHSL(0.55 + random() * 0.2, 0.15, 0.7 + random() * 0.3);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.material = new THREE.PointsMaterial({
      size: 0.32,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.object = new THREE.Points(this.geometry, this.material);
    this.object.frustumCulled = false;
  }

  update(delta: number): void {
    this.object.rotation.y += this.speed * delta;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
