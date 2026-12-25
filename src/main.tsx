import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/noto-sans-jp/400.css';
import '@fontsource/noto-sans-jp/700.css';
import '@fontsource/noto-sans-jp/900.css';
import '@fontsource/manrope/600.css';
import '@fontsource/manrope/700.css';
import '@fontsource/manrope/800.css';
import './index.css';
import App from './App';
import { ConfirmProvider, ToastProvider } from './components/ui';
import { registerSW } from 'virtual:pwa-register';

// 新しい版が公開されたら、自動で切り替えて開き直す。
// ホーム画面のアプリは開きっぱなしになりやすいので、画面に戻ったときと1時間ごとにも確認する。
registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return;
    const check = () => {
      if (navigator.onLine) reg.update().catch(() => {});
    };
    setInterval(check, 60 * 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check();
    });
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <ConfirmProvider>
        <App />
      </ConfirmProvider>
    </ToastProvider>
  </StrictMode>,
);

// 起動画面は、開いてから最低0.8秒出して、ふわっと消す。
const splash = document.getElementById('splash');
if (splash) {
  const wait = Math.max(0, 800 - performance.now());
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(() => {
    if (still) return splash.remove();
    splash.style.opacity = '0';
    splash.addEventListener('transitionend', () => splash.remove(), { once: true });
    setTimeout(() => splash.remove(), 600);
  }, wait);
}
