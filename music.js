// Нежная мелодия генерируется прямо в браузере (Web Audio), файлы не нужны
const Music = (() => {
  let ac, master, timer, step = 0, next = 0, on = false;
  const CHORDS = [[220,261.6,329.6,440],[174.6,220,261.6,349.2],[196,261.6,329.6,392],[196,246.9,293.7,392]];
  const PATTERN = [0,1,2,3,2,1,2,1];

  function note(freq, time, dur, vol) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + .04);
    g.gain.exponentialRampToValueAtTime(.001, time + dur);
    o.connect(g).connect(master);
    o.start(time); o.stop(time + dur);
  }
  function schedule() {
    while (next < ac.currentTime + .5) {
      const chord = CHORDS[(step / 8 | 0) % CHORDS.length], i = step % 8;
      if (i === 0) note(chord[0] / 2, next, 4, .18);
      note(chord[PATTERN[i]] * 2, next, 1.8, .11);
      step++; next += .42;
    }
  }
  return {
    toggle() {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
      }
      on = !on;
      const now = ac.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(on ? 1 : 0, now + (on ? 3 : 1.5)); // плавно
      clearInterval(timer);
      if (on) { ac.resume(); next = now + .05; schedule(); timer = setInterval(schedule, 150); }
      else { const t = setInterval(schedule, 150); timer = t; setTimeout(() => clearInterval(t), 1500); }
      return on;
    }
  };
})();
