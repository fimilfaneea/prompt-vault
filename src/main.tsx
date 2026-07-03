import { render } from 'preact';
import { App } from './app';
import './styles.css';

// vite-plugin-pwa injects and registers the service worker automatically
// (registerType: 'autoUpdate'), so no manual registration is needed here.

render(<App />, document.getElementById('app')!);
