export interface HudHandlers {
  onSound: () => void;
  onPause: () => void;
  onFullscreen: () => void;
}

const MARKUP = `
  <div class="hud">
    <header class="hud__header">
      <h1 class="title">Vibe <em>Engine</em></h1>
      <p class="lede">Un núcleo procedural en tiempo real. Arrastra para orbitar, rueda para acercarte
        y activa el drone a 432&nbsp;Hz.</p>
    </header>

    <div class="hud__footer">
      <div class="hud__controls" role="group" aria-label="Controles de la escena">
        <button type="button" class="btn" data-action="sound" aria-pressed="false" aria-keyshortcuts="S">
          <span class="btn__key" aria-hidden="true">S</span><span class="btn__label" data-label="sound">Sonido</span>
        </button>
        <button type="button" class="btn" data-action="pause" aria-pressed="false" aria-keyshortcuts="Space">
          <span class="btn__key" aria-hidden="true">Espacio</span><span class="btn__label" data-label="pause">Pausa</span>
        </button>
        <button type="button" class="btn" data-action="fullscreen" aria-pressed="false" aria-keyshortcuts="F">
          <span class="btn__key" aria-hidden="true">F</span><span class="btn__label" data-label="fullscreen">Pantalla</span>
        </button>
      </div>

      <footer class="hud__status">
        <span class="stat stat--brand">BELENTANI</span>
        <span class="stat"><b data-fps>0</b> fps</span>
        <span class="stat">calidad <b data-quality>—</b></span>
        <span class="hint">drag · orbit&nbsp;&nbsp;|&nbsp;&nbsp;scroll · zoom</span>
      </footer>
    </div>
  </div>
  <div class="loader" data-loader><span>Calibrando el cosmos…</span></div>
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
    this.loader = requireElement(this.root, '[data-loader]');

    this.bind(this.soundButton, handlers.onSound);
    this.bind(this.pauseButton, handlers.onPause);
    this.bind(this.fullscreenButton, handlers.onFullscreen);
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
    this.soundLabel.textContent = on ? 'Sonido activo' : 'Sonido';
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
