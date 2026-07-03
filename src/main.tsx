import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app';
import './styles.css';

// Register the service worker (autoUpdate mode). We add our own update checks so
// a freshly deployed version is picked up without the user manually clearing the
// cache: check on startup, hourly, and whenever the tab becomes visible again.
// In autoUpdate mode the plugin reloads the page automatically once the new
// worker activates.
registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;
    setInterval(() => registration.update(), 60 * 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registration.update();
    });
  },
});

render(<App />, document.getElementById('app')!);
