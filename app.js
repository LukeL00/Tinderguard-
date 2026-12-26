// What makes this page an app: it installs, starts without internet, and keeps itself up to date.
window.TB_SITE = true;
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
{ let ask = null; const inside = matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const again = () => window.__game && window.__game.homeIfIdle && window.__game.homeIfIdle();
  window.tbInstall = { ready: () => !inside && (ask || ios), async go(home) { if (!ask) { const b = [...document.querySelectorAll('.lites .btn')].find(b => b.textContent === 'Install app'); if (b) b.textContent = 'In Safari: Share, then Add to Home Screen'; return } ask.prompt(); const c = await ask.userChoice; ask = null; if (c.outcome === 'accepted') home() } };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; again() }); addEventListener('appinstalled', () => { ask = null; again() }) }
