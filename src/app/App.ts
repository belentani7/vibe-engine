import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { AmbientAudio } from '../audio/ambient';
import { Galaxy } from '../scene/galaxy';
import { PostFX } from '../scene/postfx';
import { Starfield } from '../scene/starfield';
import { Hud } from '../ui/hud';
import { damp } from '../utils/math';
import { computeQuality, detectGpuTier, type QualityProfile } from './quality';

const TIER_LABEL: Record<QualityProfile['tier'], string> = {
  ultra: 'ultra',
  high: 'alta',
  medium: 'media',
  low: 'baja',
};

const supportsWebGL2 = (): boolean => {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
};

const createRenderer = (profile: QualityProfile): THREE.WebGLRenderer => {
  try {
    const renderer = new THREE.WebGLRenderer({
      antialias: profile.antialias,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxPixelRatio));
    renderer.setClearColor(0x03020a, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    return renderer;
  } catch {
    throw new Error('Este navegador no puede inicializar WebGL2.');
  }
};

export class App {
  private readonly container: HTMLElement;
  private readonly profile: QualityProfile;
  private readonly reducedMotion: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly galaxy: Galaxy;
  private readonly starfield: Starfield;
  private readonly postfx: PostFX | null;
  private readonly audio = new AmbientAudio();
  private readonly hud: Hud;
  private readonly timer = new THREE.Timer();
  private readonly resizeObserver: ResizeObserver;

  private raf = 0;
  private running = false;
  private paused = false;
  private elapsed = 0;
  private energy = 0;
  private frames = 0;
  private statsTime = 0;
  private firstFrame = true;

  constructor(container: HTMLElement) {
    this.container = container;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.profile = computeQuality({
      devicePixelRatio: window.devicePixelRatio || 1,
      hardwareConcurrency: navigator.hardwareConcurrency || 4,
      reducedMotion: this.reducedMotion,
      viewportWidth: window.innerWidth,
      webgl2: supportsWebGL2(),
      gpuTier: detectGpuTier(),
    });

    this.renderer = createRenderer(this.profile);
    this.renderer.domElement.classList.add('stage__canvas');
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    this.container.appendChild(this.renderer.domElement);

    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.scene.background = new THREE.Color(0x03020a);
    this.camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 400);
    this.camera.position.set(0, 5.6, 11);

    this.galaxy = new Galaxy({
      particleCount: this.profile.particleCount,
      radius: 10,
      arms: 4,
      seed: 432,
    });
    this.galaxy.setPixelRatio(this.renderer.getPixelRatio());
    this.scene.add(this.galaxy.object);

    this.starfield = new Starfield({ count: this.profile.starCount, radius: 70, seed: 7 });
    this.scene.add(this.starfield.object);

    this.postfx = this.profile.bloom
      ? new PostFX(this.renderer, this.scene, this.camera, width, height)
      : null;

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.enablePan = false;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 32;
    this.controls.autoRotate = this.profile.autoRotate;
    this.controls.autoRotateSpeed = 0.35;
    this.controls.target.set(0, 0, 0);

    this.hud = new Hud(this.container, {
      onSound: () => void this.toggleSound(),
      onPause: () => this.togglePause(),
      onFullscreen: () => void this.toggleFullscreen(),
    });
    this.hud.setQuality(TIER_LABEL[this.profile.tier]);

    this.applySize();
    this.resizeObserver = new ResizeObserver(() => this.applySize());
    this.resizeObserver.observe(this.container);

    document.addEventListener('visibilitychange', this.onVisibility);
    document.addEventListener('fullscreenchange', this.onFullscreenChange);
    document.addEventListener('keydown', this.onKeyDown);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.timer.reset();
    this.timer.connect(document);
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (): void => {
    this.raf = requestAnimationFrame(this.frame);
    this.timer.update();
    const delta = Math.min(this.timer.getDelta(), 0.05);

    if (!this.paused) {
      this.elapsed += delta;
      const target = this.audio.getLevel();
      this.energy = damp(this.energy, target, 5, delta);
      const motion = this.reducedMotion ? 0.15 : 1;
      this.galaxy.update(this.elapsed * motion, delta * motion, this.energy);
      this.starfield.update(delta * motion);
      this.controls.autoRotateSpeed = 0.3 + this.energy * 1.2;
      this.controls.update();
      this.postfx?.setBlend(this.energy);
    }

    if (this.postfx) {
      this.postfx.render(delta);
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.firstFrame) {
      this.firstFrame = false;
      this.hud.hideLoader();
    }

    this.frames += 1;
    this.statsTime += delta;
    if (this.statsTime >= 0.5) {
      this.hud.setFps(this.frames / this.statsTime);
      this.frames = 0;
      this.statsTime = 0;
    }
  };

  private applySize(): void {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, this.profile.maxPixelRatio),
    );
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.galaxy.setPixelRatio(this.renderer.getPixelRatio());
    this.postfx?.setSize(width, height);
  }

  private toggleSound = async (): Promise<void> => {
    try {
      const on = await this.audio.setEnabled(!this.audio.enabled);
      this.hud.setSound(on);
    } catch {
      this.hud.setSound(false);
    }
  };

  private togglePause(): void {
    this.paused = !this.paused;
    this.hud.setPaused(this.paused);
  }

  private toggleFullscreen = async (): Promise<void> => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await this.container.requestFullscreen();
      }
    } catch {
      this.hud.setFullscreen(Boolean(document.fullscreenElement));
    }
  };

  private onFullscreenChange = (): void => {
    this.hud.setFullscreen(Boolean(document.fullscreenElement));
  };

  private onVisibility = (): void => {
    if (document.hidden) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      return;
    }
    if (this.running && this.raf === 0) {
      this.raf = requestAnimationFrame(this.frame);
    }
  };

  private onKeyDown = (event: KeyboardEvent): void => {
    const target = event.target;
    if (target instanceof HTMLElement) {
      if (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) {
        return;
      }
      if (event.code === 'Space' && target.closest('button, a, [role="button"]')) {
        return;
      }
    }

    if (event.code === 'Space') {
      event.preventDefault();
      this.togglePause();
    } else if (event.key.toLowerCase() === 's') {
      void this.toggleSound();
    } else if (event.key.toLowerCase() === 'f') {
      void this.toggleFullscreen();
    }
  };

  private onContextLost = (event: Event): void => {
    event.preventDefault();
    this.paused = true;
    this.hud.setPaused(true);
    this.hud.showError('Contexto WebGL perdido. Esperando al driver…');
  };

  private onContextRestored = (): void => {
    this.paused = false;
    this.hud.hideError();
    this.hud.setPaused(false);
  };

  dispose(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;

    this.resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibility);
    document.removeEventListener('fullscreenchange', this.onFullscreenChange);
    document.removeEventListener('keydown', this.onKeyDown);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.timer.dispose();
    this.controls.dispose();
    this.galaxy.dispose();
    this.starfield.dispose();
    this.postfx?.dispose();
    void this.audio.dispose();
    this.hud.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
