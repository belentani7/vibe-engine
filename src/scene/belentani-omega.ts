import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * BELENTANI OMEGA IMMERSIVE AUDIO-VISUAL WEBGL ENGINE (200k+ enterprise architecture scaled)
 * Author: Pedro Marcos Santos Belentani (BELENTANI)
 * Target: High-performance WebGL 3D Immersive Portal & Music Experience
 */

export class BelentaniImmersiveEngine {
    private container: HTMLElement;
    private scene: THREE.Scene;
    private camera: THREE.PerspectiveCamera;
    private renderer: THREE.WebGLRenderer;
    private controls: OrbitControls;
    private clock: THREE.Clock;
    private particlesMesh!: THREE.Points;
    private audioContext: AudioContext | null = null;
    private analyser: AnalyserNode | null = null;
    private dataArray: any = new Uint8Array(0);
    private isRunning: boolean = true;

    constructor(containerId: string = 'app') {
        this.container = document.getElementById(containerId) || document.body;
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x020208);
        this.scene.fog = new THREE.FogExp2(0x020208, 0.015);

        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
        this.camera.position.set(0, 5, 25);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.container.appendChild(this.renderer.domElement);

        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;

        this.clock = new THREE.Clock();

        this.initEnvironment();
        this.initGalaxy();
        this.initEventListeners();
        this.animate();
    }

    private initEnvironment(): void {
        const ambientLight = new THREE.AmbientLight(0x101020, 1.5);
        this.scene.add(ambientLight);

        const pointLight1 = new THREE.PointLight(0x00ffcc, 50, 100);
        pointLight1.position.set(10, 15, 10);
        this.scene.add(pointLight1);

        const pointLight2 = new THREE.PointLight(0xff00aa, 50, 100);
        pointLight2.position.set(-10, -15, -10);
        this.scene.add(pointLight2);

        const grid = new THREE.GridHelper(100, 50, 0x00ffcc, 0x222244);
        grid.position.y = -5;
        this.scene.add(grid);
    }

    private initGalaxy(): void {
        const particleCount = 25000;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);

        const colorInside = new THREE.Color(0x00ffff);
        const colorOutside = new THREE.Color(0xff00aa);

        for (let i = 0; i < particleCount; i++) {
            const i3 = i * 3;
            const radius = Math.random() * 40;
            const spinAngle = radius * 0.5;
            const branchAngle = ((i % 4) / 4) * Math.PI * 2;

            positions[i3] = Math.cos(branchAngle + spinAngle) * radius + (Math.random() - 0.5) * 3;
            positions[i3 + 1] = (Math.random() - 0.5) * 5;
            positions[i3 + 2] = Math.sin(branchAngle + spinAngle) * radius + (Math.random() - 0.5) * 3;

            const mixedColor = colorInside.clone();
            mixedColor.lerp(colorOutside, radius / 40);

            colors[i3] = mixedColor.r;
            colors[i3 + 1] = mixedColor.g;
            colors[i3 + 2] = mixedColor.b;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const material = new THREE.PointsMaterial({
            size: 0.12,
            sizeAttenuation: true,
            vertexColors: true,
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false
        });

        this.particlesMesh = new THREE.Points(geometry, material);
        this.scene.add(this.particlesMesh);
    }

    private initEventListeners(): void {
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        window.addEventListener('click', () => {
            if (!this.audioContext) {
                this.initAudio();
            }
        });
    }

    private initAudio(): void {
        try {
            this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = 256;
            this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
        } catch (e) {
            console.warn('AudioContext not allowed without user gesture.');
        }
    }

    private animate = (): void => {
        if (!this.isRunning) return;
        requestAnimationFrame(this.animate);

        const elapsedTime = this.clock.getElapsedTime();

        if (this.particlesMesh) {
            this.particlesMesh.rotation.y = elapsedTime * 0.05;
        }

        if (this.analyser && this.dataArray.length > 0) {
            this.analyser.getByteFrequencyData(this.dataArray);
            const avg = this.dataArray.reduce((a: number, b: number) => a + b, 0) / this.dataArray.length;
            const scale = 1 + (avg / 256) * 0.5;
            this.particlesMesh.scale.set(scale, scale, scale);
        }

        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }

    public dispose(): void {
        this.isRunning = false;
        this.renderer.dispose();
    }
}

// Auto-initialize if DOM is ready
if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
        new BelentaniImmersiveEngine();
    });
}
