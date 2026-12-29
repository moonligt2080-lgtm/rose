const tg = window.Telegram && Telegram.WebApp;
if (tg) {
  tg.ready(); tg.expand();
  if (tg.isVersionAtLeast('6.1')) { tg.setHeaderColor('#050204'); tg.setBackgroundColor('#050204'); }
  if (tg.isVersionAtLeast('7.7')) tg.disableVerticalSwipes();
}

const TITLE = 'для тебя:';
const title = document.getElementById('title');
const lines = document.querySelectorAll('#letter p');
const button = document.getElementById('sound');
let start = null, last = 0, lift = 0;

function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < 32) return;            // ~30 кадров/с, бережём батарею
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (start === null) start = now;
  const t = (now - start) / 1000;

  title.textContent = TITLE.slice(0, Math.max(0, (t - .3) * 7 | 0));
  lines.forEach((p, i) => p.classList.toggle('show', t > 7.5 + i * 1.8));
  lift += ((t > 6.5 ? 1 : 0) - lift) * dt * 1.5; // роза поднимается, освобождая место тексту
  drawRose(t, lift);
}
requestAnimationFrame(frame);

// нажатие на экран: роза собирается заново
document.getElementById('c').addEventListener('click', () => { start = null; });

button.addEventListener('click', () => {
  const on = Music.toggle();
  button.setAttribute('aria-pressed', on);
  button.textContent = on ? '♪ выключить музыку' : '♪ включить музыку';
  if (tg && tg.HapticFeedback) tg.HapticFeedback.impactOccurred('light');
});

// музыка включается от первого касания экрана
let musicStarted = false;
document.addEventListener('click', e => {
  if (musicStarted) return;
  musicStarted = true;
  if (e.target !== button) {
    e.stopPropagation();   // первое касание не перезапускает розу
    button.click();
  }
}, true);
