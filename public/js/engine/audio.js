// Every sound is made from scratch in the browser, so there is nothing to download.
export class Sound {
  constructor() { this.on = true; }
  start() {
    if (this.a) { this.a.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const a = this.a = new A(); this.out = a.createGain(); this.out.gain.value = this.on ? .8 : 0; const c = a.createDynamicsCompressor(); this.out.connect(c); c.connect(a.destination);
    const b = this.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = l * .6 + w * .4; d[i] = l; }
    const loop = (type, f, q) => { const s = a.createBufferSource(); s.buffer = b; s.loop = true; const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = a.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.out); s.start(); return { fl, g }; };
    this.sea = loop('lowpass', 620, .3); this.wind = loop('bandpass', 700, .6); this.rails = loop('bandpass', 240, 1.2); this.org = a.createGain(); this.org.gain.value = 0; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; this.org.connect(lp); lp.connect(this.out); this.next = a.currentTime + .2; this.beat = 0;
  }
  mute(v) { this.on = !v; if (this.out) this.out.gain.setTargetAtTime(v ? 0 : .8, this.a.currentTime, .05); }
  env(g, v, at, dur, t = this.a.currentTime) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + dur); }
  osc(type, pts, v, dur, at = .01, dest = this.out, when = 0) { if (!this.a) return; const t = this.a.currentTime + when, o = this.a.createOscillator(), g = this.a.createGain(); o.type = type; pts.forEach(([p, f], i) => i ? o.frequency.exponentialRampToValueAtTime(f, t + p) : o.frequency.setValueAtTime(f, t)); this.env(g, v, at, dur, t); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .05); return o; }
  hiss(type, f0, f1, v, dur, q = .8, when = 0) { if (!this.a) return; const t = this.a.currentTime + when, s = this.a.createBufferSource(), f = this.a.createBiquadFilter(), g = this.a.createGain(); s.buffer = this.noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); this.env(g, v, .008, dur, t); s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + dur + .05); }
  // A held note with vibrato. pts: [[time, hertz], ...]. o: at, rel (seconds to start and stop), vib [speed, depth], dest, when
  note(type, pts, v, dur, o = {}) {
    if (!this.a) return; const a = this.a, t = a.currentTime + (o.when || 0), n = a.createOscillator(), g = a.createGain(), at = o.at ?? .02, end = t + dur; n.type = type; pts.forEach(([p, f], i) => i ? n.frequency.linearRampToValueAtTime(f, t + p) : n.frequency.setValueAtTime(f, t));
    if (o.vib) { const l = a.createOscillator(), d = a.createGain(); l.frequency.value = o.vib[0]; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(o.vib[1] * pts[pts.length - 1][1], t + dur * .4); l.connect(d); d.connect(n.frequency); l.start(t); l.stop(end + .05); }
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.setValueAtTime(v, Math.max(t + at, end - (o.rel ?? .06))); g.gain.linearRampToValueAtTime(.0001, end); n.connect(g); g.connect(o.dest || this.out); n.start(t); n.stop(end + .05);
  }
  // A throat: a buzz goes in, a vowel comes out. peaks: [[hertz, sharpness, loudness], ...]
  throat(peaks, v = 1, dest = this.out) { const a = this.a, i = a.createGain(); for (const [f, q, k] of peaks) { const b = a.createBiquadFilter(), g = a.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = k * v; i.connect(b); b.connect(g); g.connect(dest); } return i; }
  lowpass(f, q, v = 1, dest = this.out) { const b = this.a.createBiquadFilter(), g = this.a.createGain(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = v; b.connect(g); g.connect(dest); return b; }
  grit(k, dest = this.out) { const w = this.a.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * k) * .8; w.curve = c; w.connect(dest); return w; }
  squawk() { if (!this.a) return; const p = .93 + Math.random() * .14, t = this.throat([[1300, 2.2, 1], [2600, 3, .7]], .9); this.osc('sawtooth', [[0, 820 * p], [.05, 1480 * p], [.2, 720 * p]], .5, .2, .015, t); this.osc('square', [[0, 410 * p], [.05, 745 * p], [.2, 355 * p]], .22, .2, .015, t); }
  // Voices in the crowd. v: loudness, when: seconds from now
  yelp(v = .5, when = 0) {
    if (!this.a) return; const f = 170 + Math.random() * 190, k = Math.random() * 5 | 0, N = (pts, peaks, d, vib) => this.note('sawtooth', pts.map(([t, m]) => [t, f * m]), .5 * v, d, { at: .02, rel: d * .4, when, vib, dest: this.throat(peaks, 1.5) });
    if (k === 0) N([[0, 2.6], [.06, 4.4], [.3, 3.7]], [[420, 4, .7], [2500, 5, 1], [3300, 6, .7]], .32, [9, .03]); // eek
    else if (k === 1) N([[0, 1.1], [.1, 1.6], [.55, .8]], [[760, 5, 1], [1250, 6, .8], [2700, 7, .4]], .58, [6, .03]); // aaah
    else if (k === 2) N([[0, 1.3], [.12, .95], [.3, 1.5], [.5, .9]], [[480, 5, 1], [860, 6, .8], [2500, 7, .25]], .5); // whoa
    else if (k === 3) { N([[0, 1.5], [.12, 1.3]], [[820, 5, 1], [1300, 6, .8]], .13); this.oi(1 + Math.random() * .4, when + .18, v * 1.4); } // ah! oi!
    else this.oi(.9 + Math.random() * .7, when, v * 1.4);
  }
  laugh(when = 0, v = .3) { if (!this.a) return; const f = 170 + Math.random() * 190, t = this.throat([[740, 4, 1], [1250, 5, .8], [2600, 6, .35]], 1.4); for (let i = 0; i < 6; i++) this.note('sawtooth', [[0, f * (1.5 - i * .07)], [.09, f * (1.15 - i * .07)]], v * (1 - i * .1), .1, { at: .012, rel: .05, when: when + i * .155, dest: t }); }
  // A baby that has just been robbed
  wail(v = .4) { if (!this.a) return; const f = 430 + Math.random() * 60, t = this.throat([[1050, 4, 1], [1650, 5, .8], [3400, 6, .5]], 1.3); for (let i = 0; i < 4; i++) this.note('sawtooth', [[0, f * .9], [.12, f * 1.35], [.5, f * 1.2], [.72, f * .85]], v * (1 - i * .15) * .6, .74, { at: .05, rel: .2, when: .15 + i * .92, vib: [7, .05], dest: t }); }
  whee(v = .4) { if (!this.a) return; for (let i = 0; i < 4; i++) { const f = 480 + Math.random() * 420, d = .9 + Math.random() * .6; this.note('sawtooth', [[0, f], [.22, f * 1.42], [d, f * .82]], v * .32, d, { at: .05, rel: .35, when: Math.random() * .28, vib: [6.5 + Math.random() * 2, .035], dest: this.throat([[880, 4, 1], [1500, 5, .7], [2900, 6, .6]], 1.3) }); } }
  boo(v = .3) { this.note('sine', [[0, 290], [.5, 560], [1.1, 420], [1.8, 230]], v, 1.8, { at: .15, rel: .6, vib: [5.2, .05] }); this.note('triangle', [[0, 145], [.5, 280], [1.8, 115]], v * .5, 1.8, { at: .2, rel: .6, vib: [5.2, .05] }); }
  flap() { this.hiss('bandpass', 380, 170, .3, .16, .7); }
  whoosh(v) { this.hiss('bandpass', 500, 1500, .35 * v, .35, .7); }
  nick() { this.osc('triangle', [[0, 520], [.07, 1240]], .28, .13); this.osc('triangle', [[0, 980], [.08, 1960]], .2, .16, .01, this.out, .06); }
  gulp() { this.osc('sine', [[0, 420], [.1, 130]], .6, .16); this.osc('sine', [[0, 200], [.08, 90]], .5, .14, .01, this.out, .12); }
  thud(v = 1) { this.osc('sine', [[0, 170], [.14, 46]], .8 * v, .2, .004); this.hiss('lowpass', 900, 160, .5 * v, .14); }
  splat() { this.hiss('lowpass', 2600, 260, .7, .17, 2); this.osc('sine', [[0, 300], [.09, 80]], .4, .12); }
  splash() { this.hiss('bandpass', 1500, 420, .8, .6, .5); }
  squirt() { this.hiss('highpass', 2200, 3600, .13, .22); }
  honk() { for (const f of [415, 522]) this.osc('square', [[0, f], [.3, f]], .09, .32, .02); }
  oi(p = 1, when = 0, k = 1) { if (!this.a) return; const t = this.a.currentTime + when, o = this.a.createOscillator(); o.type = 'sawtooth'; const f = (100 + Math.random() * 130) * p; o.frequency.setValueAtTime(f * 1.35, t); o.frequency.exponentialRampToValueAtTime(f * .85, t + .34); for (const [a, b, q, v] of [[560, 330, 7, .8], [900, 2300, 9, .5]]) { const x = this.a.createBiquadFilter(), g = this.a.createGain(); x.type = 'bandpass'; x.Q.value = q; x.frequency.setValueAtTime(a, t); x.frequency.linearRampToValueAtTime(b, t + .26); this.env(g, v * k, .03, .36, t); o.connect(x); x.connect(g); g.connect(this.out); } o.start(t); o.stop(t + .4); }
  bank(n = 1) { [523, 659, 784, 1047, 1319].forEach((f, i) => this.osc('triangle', [[0, f], [.1, f]], .2, .3, .008, this.out, i * .06)); if (n > 1) this.hiss('highpass', 5000, 7000, .12, .4, .7, .2); }
  belt(i = 0) { const f = 523 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][i % 10] / 12); this.osc('triangle', [[0, f], [.1, f]], .3, .26); this.osc('sine', [[0, f * 2], [.1, f * 2]], .16, .3, .01, this.out, .04); }
  fail() { [392, 330, 262].forEach((f, i) => this.osc('square', [[0, f], [.12, f * .94]], .1, .2, .01, this.out, i * .15)); }
  pip() { this.osc('square', [[0, 880], [.05, 880]], .07, .07); }
  claim() { [392, 523, 659, 784, 1047].forEach((f, i) => { this.osc('square', [[0, f], [.1, f]], .09, .4, .01, this.out, i * .1); this.osc('triangle', [[0, f / 2], [.1, f / 2]], .22, .5, .01, this.out, i * .1); }); }
  // How loud the sea, the wind and the fairground organ are, and how near and fast the nearest coaster is.
  update(sea, wind, organ, rails = 0, fast = 0) {
    if (!this.a) return; const t = this.a.currentTime; this.rails.g.gain.setTargetAtTime(rails, t, .12); this.rails.fl.frequency.setTargetAtTime(170 + fast * 24, t, .12); this.sea.g.gain.setTargetAtTime(sea * (.34 + Math.sin(t * .6) * .1), t, .3); this.wind.g.gain.setTargetAtTime(wind * .42, t, .1); this.wind.fl.frequency.setTargetAtTime(420 + wind * 900, t, .1); this.org.gain.setTargetAtTime(organ * .5, t, .3);
    // A little fairground waltz of our own
    const mel = [7, 4, 7, 12, 11, 9, 7, 0, 5, 2, 5, 9, 7, 5, 4, 0, 4, 7, 9, 0, 11, 9, 7, 4, 2, 5, 11, 9, 7, 2, 0, 0, 0], ch = [[0, 4, 7], [0, 4, 7], [5, 9, 12], [0, 4, 7], [0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]];
    if (this.next < t) this.next = t + .05; while (this.next < t + .25) { const b = this.beat % 24, bar = Math.floor(b / 3), w = this.next - t, F = n => 261.6 * 2 ** (n / 12); if (organ > .02) { const n = mel[b]; if (n) for (const k of [1, 2]) this.osc('square', [[0, F(n + 12) * k], [.1, F(n + 12) * k]], .09 / k, .34, .02, this.org, w); if (b % 3 === 0) this.osc('triangle', [[0, F(ch[bar][0] - 24)], [.1, F(ch[bar][0] - 24)]], .4, .3, .01, this.org, w); else for (const q of ch[bar]) this.osc('square', [[0, F(q)], [.05, F(q)]], .035, .12, .01, this.org, w); } this.next += .27; this.beat++; }
  }
}
