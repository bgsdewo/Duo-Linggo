import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { unlockAudioOnFirstGesture } from './lib/sound';
import { App } from './app/App';
import './index.css';

// Installed PWAs are often resumed, not reloaded: check for a new version when the
// app comes back to the foreground and every 30 minutes. autoUpdate reloads into it.
registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return;
    const check = () => {
      if (navigator.onLine) reg.update().catch(() => {});
    };
    setInterval(check, 30 * 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check();
    });
  },
});

unlockAudioOnFirstGesture();

// ask the browser to keep IndexedDB data (progress) even under storage pressure
navigator.storage?.persist?.().catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
