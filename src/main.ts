import './styles.css';
import { App } from './app/App';

const mount = document.querySelector<HTMLDivElement>('#app');

const showFatal = (message: string): void => {
  if (!mount) return;
  mount.innerHTML = '';

  const panel = document.createElement('div');
  panel.className = 'fatal';

  const title = document.createElement('h1');
  title.textContent = 'Vibe Engine';

  const body = document.createElement('p');
  body.textContent = message;

  const hint = document.createElement('p');
  hint.className = 'fatal__hint';
  hint.textContent = 'Prueba con otro navegador o activa la aceleración por hardware.';

  panel.append(title, body, hint);
  mount.append(panel);
};

if (!mount) {
  showFatal('No se encontró el contenedor #app.');
} else {
  try {
    const app = new App(mount);
    app.start();
    window.addEventListener('beforeunload', () => app.dispose(), { once: true });
    if (import.meta.hot) {
      import.meta.hot.dispose(() => app.dispose());
    }
  } catch (error) {
    showFatal(error instanceof Error ? error.message : 'No se pudo iniciar la escena.');
  }
}
