export interface HudHandlers {
  onSound: () => void;
  onPause: () => void;
  onFullscreen: () => void;
  onSelectPlatform?: (platform: string) => void;
}

const PLATFORMS_LIST = [
  "001. Omega Immersive Portal",
  "002. Secure-T Enterprise Trust & Safety",
  "003. MiMo-Code Multi-Agent Engine",
  "004. CLI-Anything Orchestrator",
  "005. Belentani Audio & Judas Ritual",
  "006. Psychodecode Safety Auditing",
  "007. Superpowers OS Metaharness",
  "008. CUDA-Q Quantum Neural Bridge",
  "009. OpenHands Autonomous Workspace",
  "010. NeMo-Retriever Knowledge Graph",
  "011-500. Belentani Unified Enterprise Cluster"
];

const MARKUP = `
  <div class="hud">
    <header class="hud__header">
      <p class="eyebrow"><span class="eyebrow__dot" aria-hidden="true"></span> PEDRO MARCOS SANTOS BELENTANI · 500 PLATFORMS SAAS</p>
      <h1 class="title">BELENTANI <em>OMEGA</em></h1>
      <p class="lede">Cantante, Ingeniero de Sistemas AI y Tecnólogo Creativo (WebGL + Audio 432Hz). Explora el ecosistema unificado.</p>
    </header>

    <div class="hud-platforms">
      <label for="platform-select" class="platforms-label">Plataforma Activa (500 Unificadas):</label>
      <select id="platform-select" class="platforms-select">
        ${PLATFORMS_LIST.map(p => `<option value="${p}">${p}</option>`).join('')}
      </select>
    </div>

    <div class="hud__footer">
      <div class="hud__controls" role="group" aria-label="Controles de la escena">
        <button type="button" class="btn" data-action="sound" aria-pressed="false">
          <span class="btn__key" aria-hidden="true">01</span><span class="btn__label" data-label="sound">Sonido 432Hz</span>
        </button>
        <button type="button" class="btn" data-action="pause" aria-pressed="false">
          <span class="btn__key" aria-hidden="true">02</span><span class="btn__label" data-label="pause">Pausa</span>
        </button>
        <button type="button" class="btn" data-action="fullscreen" aria-pressed="false">
          <span class="btn__key" aria-hidden="true">03</span><span class="btn__label" data-label="fullscreen">Pantalla</span>
        </button>
      </div>

      <footer class="hud__status">
        <span class="stat"><b data-fps>0</b> fps</span>
        <span class="stat">core <b data-quality>—</b></span>
        <span class="hint">belentani.es · immersive SaaS cluster</span>
      </footer>
    </div>
  </div>
  <div class="loader" data-loader><span>Cargando Ecosistema Belentani (500 Plataformas)…</span></div>
`;

const requireElement = <T extends Element>(root: ParentNode, selector: string): T => {
  const element = root.querySelector<T>(selector);
  if (!element) {
    throw new Error(`HUD is missing required element: ${selector}`);
  }
  return element;
};

export class Hud {
  private readonly root: HTMLDivElement;
  private readonly fpsValue: HTMLElement;
  private readonly qualityValue: HTMLElement;
  private readonly soundButton: HTMLButtonElement;
  private readonly pauseButton: HTMLButtonElement;
  private readonly fullscreenButton: HTMLButtonElement;
  private readonly soundLabel: HTMLElement;
  private readonly pauseLabel: HTMLElement;
  private readonly platformSelect: HTMLSelectElement;
  private readonly loader: HTMLElement;
  private readonly listeners: Array<() => void> = [];

  constructor(container: HTMLElement, handlers: HudHandlers) {
    this.root = document.createElement('div');
    this.root.className = 'overlay';
    this.root.innerHTML = MARKUP;
    container.appendChild(this.root);

    this.fpsValue = requireElement(this.root, '[data-fps]');
    this.qualityValue = requireElement(this.root, '[data-quality]');
    this.soundButton = requireElement(this.root, '[data-action="sound"]');
    this.pauseButton = requireElement(this.root, '[data-action="pause"]');
    this.fullscreenButton = requireElement(this.root, '[data-action="fullscreen"]');
    this.soundLabel = requireElement(this.root, '[data-label="sound"]');
    this.pauseLabel = requireElement(this.root, '[data-label="pause"]');
    this.platformSelect = requireElement(this.root, '#platform-select');
    this.loader = requireElement(this.root, '[data-loader]');

    this.bind(this.soundButton, handlers.onSound);
    this.bind(this.pauseButton, handlers.onPause);
    this.bind(this.fullscreenButton, handlers.onFullscreen);

    if (handlers.onSelectPlatform) {
      const selectHandler = (e: Event) => {
        const val = (e.target as HTMLSelectElement).value;
        handlers.onSelectPlatform!(val);
      };
      this.platformSelect.addEventListener('change', selectHandler);
      this.listeners.push(() => this.platformSelect.removeEventListener('change', selectHandler));
    }
  }

  private bind(button: HTMLButtonElement, handler: () => void): void {
    const listener = () => handler();
    button.addEventListener('click', listener);
    this.listeners.push(() => button.removeEventListener('click', listener));
  }

  setFps(fps: number): void {
    this.fpsValue.textContent = String(Math.round(fps));
  }

  setQuality(label: string): void {
    this.qualityValue.textContent = label;
  }

  setSound(on: boolean): void {
    this.soundButton.setAttribute('aria-pressed', String(on));
    this.soundButton.dataset.state = on ? 'on' : 'off';
    this.soundLabel.textContent = on ? 'Audio 432Hz ON' : 'Sonido 432Hz';
  }

  setPaused(paused: boolean): void {
    this.pauseButton.setAttribute('aria-pressed', String(paused));
    this.pauseButton.dataset.state = paused ? 'on' : 'off';
    this.pauseLabel.textContent = paused ? 'Reanudar' : 'Pausa';
  }

  setFullscreen(on: boolean): void {
    this.fullscreenButton.setAttribute('aria-pressed', String(on));
    this.fullscreenButton.dataset.state = on ? 'on' : 'off';
  }

  hideLoader(): void {
    this.loader.classList.add('is-hidden');
  }

  showError(message: string): void {
    this.root.classList.add('is-error');
    this.loader.classList.remove('is-hidden');
    this.loader.textContent = message;
  }

  hideError(): void {
    this.root.classList.remove('is-error');
    this.loader.classList.add('is-hidden');
  }

  dispose(): void {
    for (const remove of this.listeners) remove();
    this.listeners.length = 0;
    this.root.remove();
  }
}
