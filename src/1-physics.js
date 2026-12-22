/* ---------- 1. Constants, space data, physics (no DOM, no rendering) ---------- */
const C = 299792.458, AU = 149597870.7, LY = 9.4607304725808e12, YEAR = 31557600, DAY = 86400;
const R_EARTH = 6371;

/* The route leaves Earth 75 degrees away from the Sun. Each planet sits where that
   straight line crosses the planet's real orbit (orbit radius in AU). */
const ROUTE_ANGLE = 75 * Math.PI / 180;
const crossOrbit = r => {
  const c = Math.cos(ROUTE_ANGLE);
  return (c + Math.sqrt(c * c - 1 + r * r)) * AU;
};

/* along: km from Earth. R: real radius in km. big: size multiplier in "enlarged" mode.
   miss: closest approach, stop: where the ship parks (both in displayed radii). */
const BODIES = [
  { id: 'earth', name: 'Earth', along: -R_EARTH, R: R_EARTH, big: 1, miss: 0, stop: 3.4, side: 0,
    fact: 'Everyone you have ever met lives here. From beyond Pluto it is smaller than one pixel in a photo.' },
  { id: 'iss', name: 'Space Station', along: 420, R: .055, big: 26, miss: 1.5, stop: 3.4, side: .5, craft: true,
    fact: 'It circles Earth about every 93 minutes, so the crew sees around 16 sunrises a day.' },
  { id: 'moon', name: 'Moon', along: 384400, R: 1737.4, big: 1, miss: 1.5, stop: 3.4, side: -.35,
    fact: 'It moves away from Earth by about 3.8 cm every year, as fast as your fingernails grow.' },
  { id: 'mars', name: 'Mars', along: crossOrbit(1.524), R: 3389.5, big: 1, miss: 1.5, stop: 3.4, side: .3,
    fact: 'Its volcano Olympus Mons is about 22 km high, roughly two and a half times as high as Mount Everest.' },
  { id: 'ceres', name: 'Ceres', sub: 'in the asteroid belt', along: crossOrbit(2.766), R: 473, big: 1, miss: 1.5, stop: 3.4, side: 3.5,
    fact: 'You are inside the asteroid belt, and it is almost empty. All of its rocks together have only about 3% of the mass of the Moon.' },
  { id: 'jupiter', name: 'Jupiter', along: crossOrbit(5.203), R: 69911, big: 1, miss: 1.5, stop: 3.4, side: .15,
    fact: 'The Great Red Spot is a storm wider than Earth. People have watched it for more than 150 years.' },
  { id: 'saturn', name: 'Saturn', along: crossOrbit(9.58), R: 58232, big: 1, miss: 2.1, stop: 6, side: 3.35,
    fact: 'The main rings are about 280\u202f000 km wide, but in most places only about 10 metres thick.' },
  { id: 'uranus', name: 'Uranus', along: crossOrbit(19.19), R: 25362, big: 1, miss: 1.5, stop: 3.4, side: .4,
    fact: 'It is tipped over by 98 degrees, so it rolls around the Sun on its side.' },
  { id: 'neptune', name: 'Neptune', along: crossOrbit(30.07), R: 24622, big: 1, miss: 1.5, stop: 3.4, side: 2.9,
    fact: 'It was found with maths. In 1846 astronomers calculated where it had to be, then looked, and there it was.' },
  { id: 'pluto', name: 'Pluto', along: crossOrbit(39.48), R: 1188.3, big: 1, miss: 1.5, stop: 3.4, side: .2,
    fact: 'It is smaller than our Moon. The bright heart shape is a huge plain of frozen nitrogen.' },
  { id: 'voyager', name: 'Voyager 1', along: 173.1 * AU, R: .0085, big: 170, miss: 1.5, stop: 3.4, side: 2.7, craft: true,
    fact: 'It left Earth in 1977 and carries a golden record with music and greetings. It is the most distant thing humans have built.' },
  { id: 'oort', name: 'Oort Cloud', sub: 'an imagined icy body', along: 5000 * AU, R: 10, big: 1, miss: 1.6, stop: 3.4, side: .5,
    fact: 'Nobody has ever seen the Oort Cloud directly. Long-period comets tell us that it must be there.' },
  { id: 'proxima', name: 'Proxima Centauri', along: 4.2465 * LY, R: 107280, big: 1, miss: 1.5, stop: 3.8, side: 3, star: true,
    fact: 'It is the nearest star to the Sun, but it is so faint that you cannot see it from Earth without a telescope.' },
];
BODIES.forEach((b, i) => {
  b.i = i;
  b.pos = b.i === 0 || b.along < 1000 ? b.along : b.along - R_EARTH;
  b.show = b.R * b.big;
  b.lx = Math.cos(b.side) * b.miss * b.show;
  b.ly = Math.sin(b.side) * b.miss * b.show;
});
const byId = Object.fromEntries(BODIES.map(b => [b.id, b]));
const END = byId.proxima.pos - byId.proxima.stop * byId.proxima.show;

const gammaOf = b => 1 / Math.sqrt((1 - b) * (1 + b));
const lossOf = b => b * b / (1 + Math.sqrt((1 - b) * (1 + b)));      /* 1 - 1/gamma, accurate at low speed */
const dopplerOf = b => Math.sqrt((1 - b) / (1 + b));                  /* b > 0: moving away from Earth */

/* Throttle position 0..1 to speed in km/s. Lower half is logarithmic in km/s,
   upper half is spread in rapidity so that 90%, 99% and 99.9% stay easy to select. */
const B_SPLIT = .1, B_MAX = .999999, V_LOW = .1;
const PHI0 = Math.atanh(B_SPLIT), PHI1 = Math.atanh(B_MAX);
const speedAt = x => {
  if (x < .004) return 0;
  if (x <= .5) return V_LOW * Math.pow(B_SPLIT * C / V_LOW, x / .5);
  return C * Math.min(B_MAX, Math.tanh(PHI0 + (PHI1 - PHI0) * Math.pow((Math.min(1, x) - .5) / .5, 1 / .6)));
};
const throttleFor = v => {
  if (v <= V_LOW) return 0;
  const b = v / C;
  if (b <= B_SPLIT) return .5 * Math.log(v / V_LOW) / Math.log(B_SPLIT * C / V_LOW);
  return .5 + .5 * Math.pow((Math.atanh(Math.min(b, B_MAX)) - PHI0) / (PHI1 - PHI0), .6);
};

const LAUNCH_SECONDS = 22;
class Sim {
  constructor() { this.reset(); }
  reset() {
    Object.assign(this, { mode: 'pad', s: 0, v: 0, x: 0, xt: 0, dir: 1, T: 0, tau: 0, gap: 0, W: 1, lt: 0,
      auto: true, manual: 1, limited: false, target: null, from: 0, paused: false, msg: null, top: 0,
      hist: [{ T: 0, s: 0, tau: 0, b: 0 }, { T: 0, s: 0, tau: 0, b: 0 }], events: [] });
  }
  get beta() { return this.v / C; }
  get gamma() { return gammaOf(this.beta); }
  nearest() {
    let best = BODIES[0], d = Infinity;
    for (const b of BODIES) { const k = Math.abs(this.s - b.pos) - (b.i ? 0 : b.R); if (k < d) { d = k; best = b; } }
    return { body: best, d: Math.max(0, d) };
  }
  next() {
    if (this.target) return this.target;
    if (this.dir > 0) return BODIES.find(b => b.i && b.pos - (b.stop + .15) * b.show > this.s) || null;
    return [...BODIES].reverse().find(b => b.pos + (b.stop + .15) * b.show < this.s) || null;
  }
  stopFor(b, dir) { return b.pos - dir * b.stop * b.show; }
  launch() { if (this.mode === 'pad') { this.mode = 'launch'; this.lt = 0; } }
  skipLaunch() { while (this.mode === 'pad' || this.mode === 'launch') { if (this.mode === 'pad') this.launch(); this.step(.05); } }
  flyTo(b) {
    if (this.mode === 'pad' || this.mode === 'launch') this.skipLaunch();
    const ahead = this.stopFor(b, 1), behind = this.stopFor(b, -1), tol = b.show * .1;
    if (this.s < ahead - tol) { this.dir = 1; this.goal = ahead; }
    else if (this.s > behind + tol) { this.dir = -1; this.goal = behind; }
    else { this.park(b); return; }
    if (this.xt < .02) this.xt = throttleFor(11.1);
    this.target = b; this.from = this.s; this.fromR = Math.max(this.nearest().body.show, 1); this.mode = 'fly';
  }
  park(b) { this.mode = 'park'; this.v = 0; this.target = null; this.W = 1; this.at = b; this.events.push({ type: 'arrive', body: b }); }
  resume() {
    if (this.mode !== 'park') return;
    if (this.s >= END - 1) this.dir = -1;
    else if (this.at && this.at.i === 0) this.dir = 1;
    this.mode = 'fly';
    if (this.xt < .02) this.xt = throttleFor(11.1);
  }
  turn() { if (this.mode === 'fly' || this.mode === 'park') { this.dir *= -1; this.target = null; this.mode = 'fly'; } }
  send(text) { this.msg = { text, T0: this.T, s0: this.s }; }
  msgPos() { return this.msg ? Math.max(0, this.msg.s0 - C * (this.T - this.msg.T0)) : 0; }
  record() {
    const h = this.hist, b = this.dir * this.beta, last = h[h.length - 1], now = { T: this.T, s: this.s, tau: this.tau, b };
    if (h.length > 1 && Math.abs(last.b - b) < 1e-15) h[h.length - 1] = now; else h.push(now);
  }
  /* What a telescope on Earth shows now: the light that left the ship at an earlier time. */
  seen() {
    const h = this.hist, at = q => q.T + q.s / C;
    let i = h.length - 2;
    while (i > 0 && at(h[i]) > this.T) i--;
    if (i > 40) { h.splice(0, i - 1); i = 1; }
    const p = h[i], q = h[i + 1], gp = at(p), gq = at(q), f = gq > gp ? Math.min(1, Math.max(0, (this.T - gp) / (gq - gp))) : 1;
    const s = p.s + (q.s - p.s) * f;
    return { s, tau: p.tau + (q.tau - p.tau) * f, T: p.T + (q.T - p.T) * f, b: q.b, delay: s / C, doppler: dopplerOf(q.b), speed: q.b / (1 + q.b) };
  }
  step(dt) {
    if (this.paused || this.mode === 'pad') return;
    if (this.mode === 'launch') {
      this.lt += dt;
      this.W = 1 + 16.2 * (this.lt / LAUNCH_SECONDS) ** 2;
      const dT = this.W * dt, v0 = this.v;
      this.v += .02 * dT;                                               /* 2 g of net acceleration */
      this.move((v0 + this.v) / 2, dT);
      if (this.lt >= LAUNCH_SECONDS) { this.mode = 'fly'; this.x = this.xt = throttleFor(this.v); this.events.push({ type: 'space' }); }
      return this.after();
    }
    if (this.mode === 'fly') {
      const d = this.xt - this.x, m = .45 * dt;
      this.x += Math.abs(d) < m ? d : Math.sign(d) * m;
      this.v = speedAt(this.x);
      if (this.v > 0) {
        const { body, d: near } = this.nearest();
        let rate;
        if (this.target) {
          const left = Math.abs(this.goal - this.s), R = this.target.show;
          const k = left < 60 * R ? .95 : 2;
          rate = Math.min(k * (left + .12 * R), 2 * (Math.abs(this.s - this.from) + 1.5 * this.fromR));
          this.W = this.auto ? rate / this.v : Math.min(this.manual, rate / this.v);
          this.limited = !this.auto && this.W < this.manual;
          const dT = Math.min(this.W * dt, left / this.v);
          this.move(this.v, dT);
          if (Math.abs(this.goal - this.s) <= .02 * R || (this.goal - this.s) * this.dir <= 0) this.park(this.target);
          return this.after();
        }
        rate = (.25 + .45 * this.x) * (near + .8 * body.show);
        this.W = this.auto ? rate / this.v : Math.min(this.manual, 2.2 * rate / this.v);
        this.limited = !this.auto && this.W < this.manual;
        this.move(this.v, this.W * dt);
        const home = this.stopFor(BODIES[0], -1);
        if (this.dir > 0 && this.s >= END) { this.s = END; this.park(byId.proxima); }
        else if (this.dir < 0 && this.s <= home) { this.s = home; this.park(BODIES[0]); }
        return this.after();
      }
    }
    this.W = this.auto ? 1 : this.manual;
    if (this.msg && this.auto) this.W = Math.max(1, this.msg.s0 / C / 7);  /* skip ahead while a message travels */
    this.move(0, this.W * dt);
    this.after();
  }
  move(v, dT) {
    const b = v / C, loss = lossOf(b);
    this.s += this.dir * v * dT; this.T += dT; this.tau += dT * (1 - loss); this.gap += dT * loss;
  }
  after() {
    this.record();
    this.top = Math.max(this.top, this.beta);
    if (this.msg && this.T >= this.msg.T0 + this.msg.s0 / C) {
      this.events.push({ type: 'message', msg: this.msg, took: this.msg.s0 / C }); this.msg = null;
    }
  }
}

/* ---------- Number formats ---------- */
const nf = (n, d = 0) => n.toLocaleString('en-ZA', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/,/g, '.').replace(/\s/g, '\u202f');
const sig = n => n >= 100 ? nf(n) : n >= 10 ? nf(n, 1) : nf(n, 2);
const fmtDist = km => {
  km = Math.max(0, km);
  if (km < 10) return sig(km) + ' km';
  if (km < 1e6) return nf(km) + ' km';
  if (km < 1e9) return sig(km / 1e6) + ' million km';
  if (km < .1 * LY) return sig(km / 1e9) + ' billion km';
  return nf(km / LY, 3) + ' light-years';
};
const fmtTime = s => {
  s = Math.abs(s);
  if (s < 1e-9) return '0 s';
  if (s < 1e-6) return sig(s * 1e9) + ' nanoseconds';
  if (s < 1e-3) return sig(s * 1e6) + ' microseconds';
  if (s < 1) return sig(s * 1e3) + ' milliseconds';
  if (s < 90) return nf(s, 1) + ' seconds';
  if (s < 5400) return nf(s / 60, 1) + ' minutes';
  if (s < 2 * DAY) return nf(s / 3600, 1) + ' hours';
  if (s < 2 * YEAR) return nf(s / DAY, 1) + ' days';
  if (s < 1e6 * YEAR) return (s < 1000 * YEAR ? nf(s / YEAR, 2) : nf(s / YEAR)) + ' years';
  return sig(s / YEAR / 1e6) + ' million years';
};
const fmtClock = s => {
  const p = n => String(n).padStart(2, '0'), y = Math.floor(s / YEAR), r = s - y * YEAR, d = Math.floor(r / DAY), t = r - d * DAY;
  return `${y ? nf(y) + ' y ' : ''}${y || d ? String(d).padStart(y ? 3 : 1, '0') + ' d ' : ''}${p(Math.floor(t / 3600))}:${p(Math.floor(t / 60) % 60)}:${p(Math.floor(t) % 60)}`;
};
const fmtWarp = w => w >= 1e6 ? sig(w / 1e6) + ' million×' : w >= 1.05 ? (w < 10 ? nf(w, 1) : nf(w)) + '×' : w > .95 ? '1×, real time' : 1 / w > 1e6 ? sig(1 / w / 1e6) + ' million× slow motion' : sig(1 / w) + '× slow motion';
const fmtPct = b => {
  const p = b * 100;
  return p === 0 ? '0' : p < .001 ? p.toFixed(6) : p < 1 ? p.toFixed(4) : p < 99 ? p.toFixed(1) : p < 99.9 ? p.toFixed(2) : p.toFixed(4);
};
