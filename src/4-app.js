/* ---------- 4. App: controls, instruments, experiments ---------- */
const $ = id => document.getElementById(id), put = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
const sim = new Sim(), opt = { enlarge: true, relativity: true, names: true, maths: false, sound: false };
const look = { yaw: 0, pitch: 0, zoom: 1, ty: 0, tp: 0, tz: 1 };
let stage, view = 'chase', frac = 1, chase = 1, tour = 0, counting = 0, tookTheme = null, cardFor = null, cardShut = null, sayUntil = 0;
const VIEWS = [['cockpit', 'Cockpit'], ['chase', 'Outside'], ['earth', 'From Earth'], ['split', 'Split']];
const badges = {}, seenBodies = new Set();
const BADGES = [['launch', 'Lift-off', 'Leave the launch pad'], ['space', 'In space', 'Climb above 100 km'], ['moon', 'Past the Moon', 'Fly past our nearest neighbour'], ['parker', 'Fastest object', 'Beat the Parker Solar Probe, 192 km/s'], ['p10', '10% of light speed', '29,979 km/s'.replace(',', ' ')], ['p50', 'Half light speed', 'Earth sees you at only 33%'], ['p90', '90% of light speed', 'Time runs 2.3 times slower'], ['half', 'Half the distance', 'Go so fast that space ahead shrinks by half'], ['p99', '99% of light speed', 'Time runs 7.1 times slower'], ['giants', 'Giant planets', 'Visit Jupiter and Saturn'], ['voyager', 'Overtake Voyager 1', 'Pass our most distant spacecraft'], ['hour', 'An hour younger', 'Fall 1 hour behind Earth'], ['msg', 'Message home', 'Get a message back to Earth'], ['star', 'Another star', 'Reach Proxima Centauri'], ['home', 'Home again', 'Return to Earth from beyond the Moon']];
function award(id) { if (badges[id]) return; badges[id] = sim.T || 1; const b = BADGES.find(b => b[0] === id); if (!tour) say('Mission log: ' + b[1], 3.5); }
function say(t, sec = 6) { $('say').hidden = !t; $('say').firstChild.textContent = t || ''; sayUntil = t ? performance.now() + sec * 1000 : 0; }

$('views').innerHTML = VIEWS.map(([k, n]) => `<button data-v="${k}" aria-pressed="false">${n}</button>`).join('');
$('views').onclick = e => { const v = e.target.dataset.v; if (v) setView(v); };
function setView(v) { view = v; document.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); if (v === 'earth' && !tour && sim.mode !== 'pad') say(sim.v / C > .1 ? 'You see old light. The ship has already moved on.' : 'A telescope on Earth follows the ship.', 5); }

/* ---- throttle ---- */
const PRESETS = [['Airliner', .25], ['Station', 7.7], ['Apollo 10', 11.1], ['Voyager 1', 17], ['Parker', 192], ['10%', .1 * C], ['50%', .5 * C], ['90%', .9 * C], ['99%', .99 * C], ['Max', C * B_MAX], ['100%', C]];
$('chips').innerHTML = PRESETS.map((p, i) => `<button data-i="${i}">${p[0]}</button>`).join('');
$('chips').onclick = e => { const p = PRESETS[e.target.dataset.i]; if (!p) return; p[1] >= C ? wall() : setThrottle(throttleFor(p[1])); };
function setThrottle(x) { ready(); sim.xt = clamp(x, 0, 1); if (sim.mode === 'park' && sim.xt > .004) sim.resume(); }
function ready() { if (sim.mode === 'pad' || sim.mode === 'launch') skip(); }
$('throttle').oninput = e => setThrottle(e.target.value / 1000);
const LIKE = [[.004, 'Engines off'], [throttleFor(.2), 'Slower than an airliner'], [throttleFor(.35), 'As fast as an airliner'], [throttleFor(2), 'Faster than a rifle bullet'], [throttleFor(6.5), 'Not yet as fast as a satellite'], [throttleFor(9), 'As fast as the Space Station'], [throttleFor(14), 'As fast as Apollo 10'], [throttleFor(25), 'As fast as Voyager 1'], [throttleFor(170), 'Faster than Voyager 1'], [throttleFor(230), 'As fast as the Parker Solar Probe'], [throttleFor(.1 * C), 'Faster than anything we have built'], [throttleFor(.5 * C), 'Time on board starts to slow down'], [throttleFor(.86 * C), 'Time on board runs clearly slower'], [throttleFor(.99 * C), 'Time on board runs less than half as fast'], [.99, 'Extreme time dilation'], [2, 'The limit. You can never reach 100%']];

/* ---- time warp ---- */
const W_MAX = 3e8, warpOf = v => Math.pow(W_MAX, v / 1000), warpPos = w => clamp(1000 * Math.log(Math.max(1, w)) / Math.log(W_MAX), 0, 1000);
$('warp').oninput = e => { sim.auto = false; sim.manual = warpOf(+e.target.value); };
$('bAuto').onclick = () => { sim.auto = !sim.auto; if (!sim.auto) sim.manual = Math.max(1, sim.W); };

/* ---- main actions ---- */
$('bLaunch').onclick = countdown; $('bSkip').onclick = () => { skip(); setView('cockpit'); }; $('bTour0').onclick = () => startTour();
function hideTitle() { $('title').hidden = true; $('acts').hidden = false; }
function countdown() { if (sim.mode !== 'pad' || counting) return; hideTitle(); counting = 3.99; $('acts').hidden = true; if (view === 'cockpit' && !tour) setView('chase'); }
function skip() { counting = 0; sim.ignite = 0; $('count').hidden = true; hideTitle(); sim.skipLaunch(); stage.camU = 1; award('launch'); award('space'); }
$('bNext').onclick = primary;
function primary() {
  if (sim.mode === 'pad') return countdown(); if (sim.mode === 'launch') return skip();
  if (sim.target) { sim.target = null; return; }
  const n = nextStop(); if (n) fly(n);
}
function nextStop() { if (sim.dir < 0) return sim.next() || BODIES[0]; return sim.next() || BODIES[0]; }
function fly(b) { hideTitle(); look.ty = look.tp = 0; if (sim.mode === 'launch' || sim.mode === 'pad') skip(); cardShut = null; sim.flyTo(b); if (view === 'earth' && !tour) return; }
$('bBack').onclick = () => { look.ty = Math.abs(look.ty) > 1.5 ? 0 : Math.PI; look.tp = 0; if (view === 'earth') setView('cockpit'); };
$('bTurn').onclick = () => { sim.turn(); look.ty = look.tp = 0; say(sim.dir > 0 ? 'Heading away from Earth' : 'Heading home. The ship now looks bluer from Earth.', 4); };
$('bPause').onclick = pause; function pause() { sim.paused = !sim.paused; put('bPause', sim.paused ? 'Resume' : 'Pause'); }
$('cx').onclick = () => { cardShut = cardFor; $('card').hidden = true; };
$('bMore').onclick = () => { $('sheet').hidden = !$('sheet').hidden; }; $('bClose').onclick = () => { $('sheet').hidden = true; };

/* ---- route map: stops are evenly spaced, the ship moves on a log scale between them ---- */
const NODES = BODIES.map((b, i) => ({ b, at: i / (BODIES.length - 1) }));
$('stops').innerHTML = NODES.map(n => `<button data-i="${n.b.i}" style="left:${n.at * 100}%" title="Fly to ${n.b.name}">${n.b.id === 'proxima' ? 'Proxima' : n.b.id === 'iss' ? 'Station' : n.b.name}</button>`).join('');
$('stops').onclick = e => { const b = BODIES[e.target.dataset.i]; if (b) fly(b); };
function mapPos(s) { s = clamp(s, 0, byId.proxima.pos); let i = 1; while (i < BODIES.length - 1 && s > BODIES[i].pos) i++; const a = BODIES[i - 1], b = BODIES[i], p = i === 1 ? 0 : a.pos, l = (x, r) => Math.log(1 + x / r), u = l(s - p, i === 1 ? 20 : a.show * 2), v = l(b.pos - s, b.show * 2); return (i - 1 + (u + v ? u / (u + v) : 0)) / (BODIES.length - 1); }

/* ---- switches ---- */
const SW = [['enlarge', 'Enlarge small objects', 'Off shows true scale: most things become points of light.'], ['relativity', 'Relativistic view', 'Light bends forward and changes colour at high speed.'], ['names', 'Names in the sky', 'Labels for objects and constellations.'], ['maths', 'Show the maths', 'The formulas, with your live numbers.'], ['sound', 'Engine sound', 'Heard only inside the ship. Space has no air to carry sound.']];
$('sws').innerHTML = SW.map(([k, n, d]) => `<label class="sw" for="sw-${k}"><span>${n}<small>${d}</small></span><input type="checkbox" role="switch" id="sw-${k}" ${opt[k] ? 'checked' : ''}></label>`).join('');
SW.forEach(([k]) => $('sw-' + k).onchange = e => { opt[k] = e.target.checked; $('maths').hidden = !opt.maths; if (k === 'sound') sound(opt.sound); });

/* ---- sound ---- */
let au = null; function sound(on) {
  if (on && !au) { try { const c = new (window.AudioContext || window.webkitAudioContext)(), n = c.createBufferSource(), buf = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = buf.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2; } n.buffer = buf; n.loop = true; const f = c.createBiquadFilter(), g = c.createGain(), o = c.createOscillator(), og = c.createGain(); f.type = 'lowpass'; f.frequency.value = 200; g.gain.value = 0; o.type = 'sine'; o.frequency.value = 46; og.gain.value = .22; n.connect(f); f.connect(g); o.connect(og); og.connect(g); g.connect(c.destination); n.start(); o.start(); au = { c, f, g, o }; } catch (e) { say('Sound is not available in this browser.'); } }
  if (au) au.c.resume && au.c.resume();
}
function mix() { if (!au) return; const t = au.c.currentTime, inside = view === 'cockpit' || view === 'split' || ((sim.s < 60) && sim.mode !== 'fly'), run = sim.mode === 'launch' ? .55 : sim.ignite ? .5 : sim.v > 0 ? .1 + .1 * sim.x : 0; au.g.gain.setTargetAtTime(opt.sound && inside && !sim.paused ? run + (view === 'cockpit' ? .025 : 0) : 0, t, .25); au.f.frequency.setTargetAtTime(sim.mode === 'launch' ? 520 : 130 + 300 * sim.x, t, .3); au.o.frequency.setTargetAtTime(40 + 46 * sim.x, t, .3); }

/* ---- dialogs ---- */
let dlgStop = null, wasPaused = false, dlgLive = false; const dlg = $('dlg');
function open(title, html, stop) { if (!dlgLive) wasPaused = sim.paused; dlgLive = sim.paused = true; if (!dlg.open) dlg.showModal(); if (dlgStop) dlgStop(); put('dt', title); $('dbody').innerHTML = html; dlgStop = stop || null; dlg.scrollTop = 0; }
$('dx').onclick = () => dlg.close(); dlg.onclose = () => { if (dlg.open) return; dlgLive = false; if (dlgStop) dlgStop(); dlgStop = null; sim.paused = wasPaused; }; dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
const loop = f => { let on = true, t0 = performance.now(); const k = t => { if (on && f(Math.max(0, (t - t0) / 1000)) !== false) requestAnimationFrame(k); }; requestAnimationFrame(k); return () => { on = false; }; };

function wall() {
  open('Why you cannot reach 100%', `<p>The closer you get to the speed of light, the more energy each extra step costs. To reach 100% you would need an infinite amount. Only things without mass, such as light, travel at that speed.</p><p>Energy needed to move one kilogram, compared with 50% of light speed:</p><div>${[.5, .9, .99, .9999, .999999].map(b => { const k = (gammaOf(b) - 1) / (gammaOf(.5) - 1); return `<div class="lane me"><span>${fmtPct(b)}%</span><div><i style="width:${Math.min(100, 2 + 98 * Math.log(k) / Math.log(4600))}%"></i></div><span>${sig(k)}×</span></div>`; }).join('')}</div><p style="color:var(--dim)">The bars use a logarithmic scale. Without it, the last bar would be thousands of times longer than the first.</p><div><button class="go" id="wgo">Go to 99.9999%</button></div>`);
  $('wgo').onclick = () => { dlg.close(); setThrottle(1); };
}
function race() {
  const T = ['moon', 'mars', 'neptune', 'proxima'].map(k => byId[k]);
  open('Race a beam of light', `<p>Your ship races light, Voyager 1 and an airliner. The race is replayed so that your ship always arrives after 6 seconds.</p><div class="form"><label for="rT">Finish line<select id="rT">${T.map(b => `<option value="${b.id}">${b.name}</option>`).join('')}</select></label><label for="rV">Your speed<select id="rV">${[[192, 'Parker probe, 192 km/s'], [.1 * C, '10% of light speed'], [.5 * C, '50% of light speed'], [.9 * C, '90% of light speed'], [.99 * C, '99% of light speed']].map((v, i) => `<option value="${v[0]}" ${i === 2 ? 'selected' : ''}>${v[1]}</option>`).join('')}</select></label><button class="go" id="rGo">Start the race</button></div><div id="rL"></div>`);
  let stop = null; const go = () => { if (stop) stop(); const b = byId[$('rT').value], v = +$('rV').value, L = [['Light', C], ['Your ship', v], ['Voyager 1', 17], ['Airliner', .25]]; $('rL').innerHTML = L.map((l, i) => `<div class="lane ${i === 1 ? 'me' : ''}"><span>${l[0]}</span><div><i></i></div><span></span></div>`).join(''); const R = [...$('rL').children], tS = b.along / v; stop = dlgStop = loop(t => { const T = t / 6 * tS; L.forEach((l, i) => { const p = Math.min(1, T * l[1] / b.along); R[i].querySelector('i').style.width = p * 100 + '%'; R[i].lastChild.textContent = p >= 1 || t > 7 ? fmtTime(b.along / l[1]) : '…'; }); return t < 7.2; }); };
  $('rGo').onclick = go; go();
}
function twins() {
  open('The twin experiment', `<p>Two people say goodbye. One stays on Earth. The other flies to Proxima Centauri and straight back. Who is older when they meet again?</p><div class="form"><label for="t1">Age of the one on Earth<input type="number" id="t1" min="1" max="100" value="12"></label><label for="t2">Age of the traveller<input type="number" id="t2" min="1" max="100" value="12"></label><label for="t3">Speed<select id="t3"><option value=".5">50% of light speed</option><option value=".9">90%</option><option value=".99" selected>99%</option><option value=".9999">99.99%</option></select></label><button class="go" id="tGo">Fly there and back</button></div><canvas id="trip"></canvas><div class="ages"><div><span>On Earth</span><strong id="a1">12</strong><span id="a1n"></span></div><div><span>Traveller</span><strong id="a2">12</strong><span id="a2n"></span></div></div><p id="tR">Press the button to start the trip.</p>`);
  let stop = null; const c = $('trip'), draw = p => { const w = c.clientWidth, h = 70, q = Math.min(devicePixelRatio, 2); c.width = w * q; c.height = h * q; const g = c.getContext('2d'); g.scale(q, q); const x0 = 30, x1 = w - 30, x = p < .5 ? p * 2 : 2 - p * 2, X = x0 + (x1 - x0) * x; g.strokeStyle = '#444a52'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, 30); g.lineTo(x1, 30); g.stroke(); g.fillStyle = '#5ca0ff'; g.beginPath(); g.arc(x0, 30, 10, 0, 7); g.fill(); g.fillStyle = '#ff7a4a'; g.beginPath(); g.arc(x1, 30, 7, 0, 7); g.fill(); g.fillStyle = '#a9adb3'; g.font = '14px Barlow,sans-serif'; g.textAlign = 'left'; g.fillText('Earth', 12, 62); g.textAlign = 'right'; g.fillText('Proxima Centauri', w - 6, 62); const s = p < .5 ? 1 : -1; g.fillStyle = '#f1efe8'; g.beginPath(); g.moveTo(X + 13 * s, 30); g.lineTo(X - 9 * s, 23); g.lineTo(X - 9 * s, 37); g.fill(); }; draw(0);
  $('tGo').onclick = () => { if (stop) stop(); const a = clamp(+$('t1').value || 1, 1, 100), b = clamp(+$('t2').value || 1, 1, 100), v = +$('t3').value, E = 2 * 4.2465 / v, S = E / gammaOf(v); stop = dlgStop = loop(t => { const p = Math.min(1, t / 6); draw(p); $('a1').textContent = (a + E * p).toFixed(1); $('a2').textContent = (b + S * p).toFixed(1); $('a1n').textContent = nf(E * p, 1) + ' years passed'; $('a2n').textContent = nf(S * p, 1) + ' years passed'; $('tR').textContent = p < 1 ? (p < .5 ? 'On the way out…' : 'On the way back…') : `The traveller aged ${nf(E - S, 1)} years less. This is not a trick of the clocks: the traveller's body really is younger. The traveller is the one who turned around, so the two trips are not the same.`; return p < 1; }); };
}
const D1G = (() => { const a = 1.032, d = 4.2465 / 2, g = 1 + a * d; return { ship: 2 * Math.acosh(g) / a, earth: 2 * Math.sqrt(g * g - 1) / a }; })();
const WHATIF = [
  ['What if you drove to the Moon?', `At 100 km/h, without a break, it takes <b>${nf(384400 / 100 / 24)} days</b>. That is more than five months of driving.`],
  ['What if you flew to the Sun in an airliner?', `At 900 km/h you need about <b>${nf(AU / 900 / 24 / 365.25)} years</b>. You would finish school on the way.`],
  ['What if the Sun switched off?', `You would not know for <b>${nf(AU / C / 60, 1)} minutes</b>. The last sunlight would still be on its way to you.`],
  ['What if you phoned someone on Mars?', `At the distance on this route, your "hello" takes ${nf(byId.mars.along / C / 60)} minutes to arrive. You would hear the reply after <b>${nf(2 * byId.mars.along / C / 60)} minutes</b>.`],
  ['What if Earth were a marble?', `With Earth 1.5 cm wide, the Moon is ${nf(384400 / 12742 * 1.5)} cm away. Proxima Centauri is about <b>${nf(4.2465 * LY / 12742 * 1.5e-5 / 1000)} thousand km</b> away, more than once around the real Earth.`],
  ['What if Voyager 1 flew to Proxima Centauri?', `It is not going there, but at its speed of 17 km/s the trip would take about <b>${nf(Math.round(4.2465 * LY / 17 / YEAR / 1000))} thousand years</b>.`],
  ['What if a ship could accelerate for years?', `Speed up at 1g for half the way, so you feel your normal weight, then slow down at 1g. You reach Proxima Centauri in <b>${nf(D1G.ship, 1)} years</b> on board, while ${nf(D1G.earth, 1)} years pass on Earth.`],
  ['What if you shrank the trip to one day?', `Take one day as the time light needs to reach Proxima Centauri. On that scale, light passes the Moon after ${fmtTime(384400 / (4.2465 * LY) * DAY)} and Neptune after <b>${fmtTime(byId.neptune.along / (4.2465 * LY) * DAY)}</b>. The rest of the day is empty space.`]];
let wi = 0; function whatif() { const w = WHATIF[wi % WHATIF.length]; open(w[0], `<p style="font-size:21px;line-height:1.45">${w[1]}</p><div class="row"><span style="color:var(--dim)">${wi % WHATIF.length + 1} of ${WHATIF.length}</span><button class="go" id="wn">Next question</button></div>`); $('wn').onclick = () => { wi++; whatif(); }; }
function shrink() {
  open('The shrinking distance', `<p>When you fly very fast, time on board slows down. But the crew feels nothing odd: their clocks look normal to them. So how can they reach a star over 4 light-years away in a few months? For them, <b>the distance itself is shorter</b>. This is called length contraction.</p><label for="sv">Speed: <b id="svt"></b><input type="range" id="sv" min="500" max="1000" value="770"></label><canvas id="ruler"></canvas><dl class="dl" id="sr"></dl><p id="sx"></p><p style="color:var(--dim)">Only lengths along the direction of flight shrink. The ship keeps its full width. The ship is drawn far too large here, so that you can see it. On board, nothing looks squashed, because you move together with the ship.</p>`);
  const c = $('ruler'), LYS = 4.2465, draw = () => {
    const x = $('sv').value / 1000, b = speedAt(x) / C, g = gammaOf(b), w = c.clientWidth, h = 210, q = Math.min(devicePixelRatio, 2); c.width = w * q; c.height = h * q; const k = c.getContext('2d'); k.scale(q, q); $('sv').style.setProperty('--p', (x - .5) * 200 + '%');
    put('svt', fmtPct(b) + '% of light speed'); const x0 = 22, full = w - 44, row = (y, len, ship, name, col) => { k.fillStyle = '#a9adb3'; k.font = '15px Barlow,sans-serif'; k.textAlign = 'left'; k.fillText(name, 12, y - 34); k.strokeStyle = col; k.lineWidth = 3; k.beginPath(); k.moveTo(x0, y); k.lineTo(x0 + len, y); k.stroke(); k.lineWidth = 1; for (let i = 0; i <= 4; i++) { const X = x0 + len * i / LYS; k.beginPath(); k.moveTo(X, y); k.lineTo(X, y + 8); k.stroke(); }
      k.fillStyle = '#5ca0ff'; k.beginPath(); k.arc(x0, y, 9, 0, 7); k.fill(); k.fillStyle = '#ff7a4a'; k.beginPath(); k.arc(x0 + len, y, 7, 0, 7); k.fill(); const L = 64 * ship, X = x0 + 16; k.fillStyle = '#f1efe8'; k.beginPath(); k.moveTo(X, y - 27); k.lineTo(X + L * .7, y - 27); k.quadraticCurveTo(X + L * .92, y - 25, X + L, y - 20); k.quadraticCurveTo(X + L * .92, y - 15, X + L * .7, y - 13); k.lineTo(X, y - 13); k.fill(); k.fillStyle = '#ff6a35'; k.fillRect(X, y - 30, L * .16, 20); };
    row(58, full, 1 / g, 'Measured from Earth: long way, short ship', '#5ca0ff'); row(158, full / g, 1, 'Measured on board: short way, normal ship', '#ff6a35');
    $('sr').innerHTML = [['Way to Proxima Centauri, from Earth', '4.25 light-years'], ['The same way, measured on board', nf(LYS / g, g > 20 ? 4 : 2) + ' light-years'], ['Length of the ship, from Earth', nf(58 / g, g > 20 ? 2 : 1) + ' of 58 metres'], ['Trip time on Earth', fmtTime(LYS / b * YEAR)], ['Trip time on board', fmtTime(LYS / b / g * YEAR)]].map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
    put('sx', `Both sides agree that the crew ages ${fmtTime(LYS / b / g * YEAR)}. Earth says: their clock ran slow. The crew says: our way was shorter.`);
  }; $('sv').oninput = draw; draw();
}
function message() {
  if (sim.mode === 'pad' || sim.mode === 'launch') { skip(); }
  open('Send a message home', `<p>A radio message travels at the speed of light. From here it needs <b>${fmtTime(sim.s / C)}</b> to reach Earth.</p><label for="mt" style="display:grid;gap:6px">Your message<input type="text" id="mt" maxlength="80" value="Hello Earth, the view is amazing!"></label><p style="color:var(--dim)">Watch the yellow dot on the route map. If the ship is parked, time speeds up until the message arrives.</p><div><button class="go" id="ms">Send</button></div>`);
  $('ms').onclick = () => { sim.send($('mt').value.trim() || 'Hello'); dlg.close(); say('Message sent. It travels at light speed, and no faster.', 4); };
}
const QUIZ = [
  ['moon', 'How long does light take to get from the Moon to Earth?', ['About 1.3 seconds', 'About 8 minutes', 'It arrives instantly'], 'The Moon is 384 400 km away, and light covers almost 300 000 km each second.'],
  ['ceres', 'What did the asteroid belt look like?', ['Almost completely empty', 'Packed with tumbling rocks', 'A solid ring'], 'Films show it full of rocks, but large asteroids are usually about a million kilometres apart.'],
  ['jupiter', 'What is the Great Red Spot?', ['A storm wider than Earth', 'A volcano', 'The shadow of a moon'], 'Jupiter has no solid surface to hold a volcano. The spot is a giant storm.'],
  ['saturn', 'How thick are the main rings of Saturn in most places?', ['About 10 metres', 'About 10 000 km', 'As thick as Earth'], 'They are very wide, but as thin as a three-storey building is high.'],
  ['voyager', 'How far away was Voyager 1?', ['About one light-day', 'About one light-year', 'About one light-second'], 'After almost 50 years of flight, light still covers that distance in about a day.'],
  ['proxima', 'Can you see Proxima Centauri from Earth without a telescope?', ['No, it is too faint', 'Yes, it is the brightest star', 'Only from the Moon'], 'It is a small red dwarf. The nearest star is not the brightest one.'],
  ['p50', 'From Earth, a ship leaving at 50% of light speed seems to move at…', ['33% of light speed', '50% of light speed', '75% of light speed'], 'Light from each later position has further to travel, so the ship seems slower than it is.'],
  ['p90', 'At very high speed, where do the stars seem to gather?', ['In front of the ship', 'Behind the ship', 'They stay in place'], 'This is aberration. Rain on a moving car does the same: it seems to come from the front.'],
  ['', 'Why can a ship never reach 100% of light speed?', ['It would need infinite energy', 'Space has too much dust', 'Engines get too hot'], 'Each step closer to light speed costs more energy, without limit.'],
  ['', 'On a very fast ship, what happens to its clock compared with one on Earth?', ['It ticks slower', 'It ticks faster', 'Nothing'], 'This is time dilation. Clocks on fast aircraft and satellites really do show it.'],
  ['', 'You fly at 99% of light speed. How long is the way to Proxima Centauri, measured on board?', ['About 0.6 light-years', 'About 4.25 light-years', 'About 30 light-years'], 'This is length contraction. Distances along your direction of flight shrink to one seventh at that speed.'],
  ['', 'Why does a ship that flies away look redder from Earth?', ['Its light waves are stretched', 'Its engine glows red', 'Dust colours the light'], 'This is redshift. When the ship flies towards you, it looks bluer.'],
  ['', 'When you look at a distant ship from Earth, what do you see?', ['The ship as it was in the past', 'The ship as it is now', 'The ship as it will be'], 'You see light that left the ship some time ago.']];
function quiz() {
  const has = k => !k || badges[k] || seenBodies.has(k), order = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(v => v[1]);
  const on = order(QUIZ.filter(q => q[0] && has(q[0]))), gen = order(QUIZ.filter(q => !q[0])), set = order([...on.slice(0, 3), ...gen, ...on.slice(3)].slice(0, 5)); let i = 0, ok = 0;
  const show = () => {
    if (i >= set.length) { open(`${ok} of ${set.length} correct`, `<p>${ok === 5 ? 'Perfect. You are ready for a real mission.' : ok >= 3 ? 'Well done. Fly further to unlock questions about more places.' : 'Take another flight and look closely. The answers are all out there.'}</p><div><button class="go" id="qa">Try again</button></div>`); $('qa').onclick = quiz; return; }
    const q = set[i], A = order(q[2]); open(q[1], `<div class="qs">${A.map(a => `<button>${a}</button>`).join('')}</div><p id="qe" style="min-height:3em"></p><div class="row"><span style="color:var(--dim)">Question ${i + 1} of ${set.length}</span><button class="go" id="qn" hidden>Next</button></div>`);
    const B = [...document.querySelectorAll('.qs button')]; B.forEach(b => b.onclick = () => { if (!$('qn').hidden) return; const right = b.textContent === q[2][0]; if (right) ok++; B.forEach(x => { if (x.textContent === q[2][0]) x.className = 'right'; }); if (!right) b.className = 'wrong'; $('qe').textContent = (right ? 'Correct. ' : 'Not quite. ') + q[3]; $('qn').hidden = false; $('qn').focus(); }); $('qn').onclick = () => { i++; show(); };
  }; show();
}
function log() { const n = Object.keys(badges).length; open('Mission log', `<p>${n} of ${BADGES.length} milestones reached. Top speed: ${fmtPct(sim.top)}% of light speed.</p><ul class="log">${BADGES.map(b => `<li class="${badges[b[0]] ? 'got' : ''}">${badges[b[0]] ? '✓ ' : ''}${b[1]}<small>${b[2]}</small></li>`).join('')}</ul><div><button id="lr">Start a new flight</button></div>`); $('lr').onclick = () => { dlg.close(); restart(); }; }
function about() { open('About the accuracy', `<p>The distances, sizes, light travel times and clock effects are calculated from real values. These parts are simplified:</p><ul class="about">
<li><b>One straight route.</b> Real planets are spread around the Sun. Here, each planet sits where your straight route crosses its real orbit. The distances are possible ones, but the planets are never lined up like this.</li>
<li><b>Direction.</b> The stars are real, with Proxima Centauri straight ahead. The real planets lie in a different part of the sky.</li>
<li><b>Instant speed changes.</b> A crew would not survive this. At a comfortable 1g it takes about a year to get close to light speed.</li>
<li><b>No fuel, gravity or dust.</b> Real rockets need huge amounts of fuel and turn sideways to reach orbit. At these speeds even a dust grain would hit like a bomb.</li>
<li><b>Enlarged objects.</b> The Space Station, Voyager 1 and small moons are drawn larger, and the next stop always stays visible. You can turn this off under Display.</li>
<li><b>Length contraction.</b> The numbers are exact, but the telescope picture shows the ship at its full length. What an eye really sees at high speed also depends on light delay, which stretches and turns the image.</li>
<li><b>Telescope.</b> No telescope could show the ship this sharply. When its light shifts into infrared, you see false colour. The flashing light on the ship shows the seen tick rate.</li>
<li><b>Surfaces.</b> The planets are painted by code from their main features, not from photos. The Oort Cloud body and Proxima b are imagined, because nobody has photographed them.</li>
<li><b>Voyager 1.</b> The distance is for late 2026, about one light-day.</li></ul>`); }
const EXP = [['Guided tour', 'The whole trip in about 3 minutes', () => startTour()], ['Race a beam of light', 'Your ship, light, Voyager 1 and an airliner', race], ['The twin experiment', 'Who is older after the trip?', twins], ['The shrinking distance', 'Why a fast crew has less far to go', shrink], ['Send a message home', 'Watch it crawl back at light speed', message], ['What if?', 'Eight short thought experiments', whatif], ['Quiz', 'Five questions about your flight', quiz], ['Mission log', 'Your milestones', log], ['About the accuracy', 'What is real, and what is simplified', about]];
$('exps').innerHTML = EXP.map((e, i) => `<button data-i="${i}">${e[0]}<small>${e[1]}</small></button>`).join('');
$('exps').onclick = e => { const b = e.target.closest('button'); if (b) { $('sheet').hidden = true; EXP[b.dataset.i][2](); } };
function restart() { sim.reset(); sim.ignite = 0; counting = 0; tour = 0; stage.camU = 0; stage.shift = 1; stage.head = 0; cardFor = cardShut = null; $('card').hidden = true; $('title').hidden = false; $('acts').hidden = true; look.ty = look.tp = 0; look.tz = 1; setView('chase'); say(''); }

/* ---- guided tour ---- */
async function startTour() {
  restart(); const me = tour = performance.now(), live = () => tour === me; $('title').hidden = true; $('acts').hidden = true;
  const until = f => new Promise(r => { const k = () => !live() ? r(false) : f() ? r(true) : requestAnimationFrame(k); k(); });
  const hold = s => { let left = s, last = performance.now(); return until(() => { const n = performance.now(); if (!sim.paused) left -= Math.min(.1, (n - last) / 1000); last = n; return left <= 0; }); };
  const cap = async (t, s) => { if (!live()) return; say(t, 99); await hold(s); }, go = async (id, t) => { if (!live()) return; fly(byId[id]); say(t, 99); await until(() => sim.mode === 'park'); };
  await cap('Welcome on board. We are going to the nearest star.', 3); if (!live()) return; countdown();
  await until(() => sim.mode === 'launch'); await cap('The engines push you upwards. You feel three times your normal weight.', 8);
  if (live()) setView('cockpit'); await cap('The sky turns from blue to black, because the air is running out.', 8); if (live()) setView('split'); await cap('On the right is the view from Earth. You can compare the two.', 5); await until(() => sim.mode === 'fly');
  if (live()) { setView('chase'); setThrottle(throttleFor(11.1)); } await go('moon', 'Next stop: the Moon, at the top speed of Apollo 10. The time warp skips the boring part.');
  await cap('Light covers this distance in 1.3 seconds. At this speed we needed more than nine hours.', 7);
  if (live()) { setView('cockpit'); look.ty = Math.PI; } await cap('Look back. Everyone you know is on that small ball.', 6); if (live()) look.ty = 0;
  if (live()) setThrottle(throttleFor(.5 * C)); await go('jupiter', 'Now half the speed of light. We fly past Mars and the asteroid belt to Jupiter.');
  if (live()) setView('chase'); await cap('The Great Red Spot is a storm wider than Earth.', 7);
  if (live()) setView('split'); await cap('From Earth you still see the ship where it was. That light needs 45 minutes to get home.', 8);
  if (live()) { setView('cockpit'); setThrottle(throttleFor(.99 * C)); sim.resume(); } await cap('99% of light speed. The stars gather in front of you and turn blue.', 9);
  await cap('Look below the throttle. For the crew, the distance ahead has shrunk to one seventh.', 8); await go('saturn', 'Behind you, light is stretched to red, and then it fades from view.'); if (live()) setView('chase'); await cap('Saturn. The rings are 280 000 km wide, but only about 10 metres thick.', 7);
  await go('proxima', 'Now the long jump, over four light-years. Watch the two clocks.');
  if (live()) setView('cockpit'); await cap(`Proxima Centauri. On Earth ${nf(sim.T / YEAR, 1)} years have passed. On the ship, only ${nf(sim.tau / DAY / 30.44, 0)} months.`, 9);
  if (live()) setView('split'); await cap('People on Earth will see you arrive only after four more years. Nothing is faster than light.', 8);
  if (live()) { tour = 0; $('acts').hidden = false; setView('chase'); say('The ship is yours. Fly on, turn around, or open Explore.', 7); }
}

/* ---- input ---- */
const gl = $('gl'), ptr = new Map(); let pinch = 0, moved = false;
gl.onpointerdown = e => { gl.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); };
gl.onpointermove = e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) look.tz = clamp(look.tz * pinch / d, .5, 2.4); pinch = d; return; } look.ty += dx * .0045; look.tp = clamp(look.tp + dy * .0036, -1.3, 1.3); };
gl.onpointerup = gl.onpointercancel = e => { ptr.delete(e.pointerId); pinch = 0; };
gl.ondblclick = () => { look.ty = look.tp = 0; look.tz = 1; };
gl.addEventListener('wheel', e => { e.preventDefault(); look.tz = clamp(look.tz * Math.exp(e.deltaY * .001), .5, 2.4); }, { passive: false });
addEventListener('keydown', e => {
  if (dlg.open || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range') return; const k = e.key.toLowerCase(); let hit = true;
  if (k === 'arrowup' || k === 'w') { if (sim.xt >= 1 && !e.repeat) wall(); else setThrottle(sim.xt + .012); } else if (k === 'arrowdown' || k === 's') setThrottle(sim.xt - .012);
  else if ('1234'.includes(k)) setView(VIEWS[k - 1][0]); else if (k === ' ' && e.target.tagName !== 'BUTTON') { if (sim.mode === 'park') sim.resume(); else primary(); } else if (k === 'n') { const n = nextStop(); if (n) fly(n); } else if (k === 'b') $('bBack').click(); else if (k === 'p') pause(); else if (k === 'escape') { $('sheet').hidden = true; if (tour) { tour = 0; hideTitle(); say(''); } }
  else if (k === '+' || k === '=' || k === '-') { sim.manual = clamp((sim.auto ? Math.max(1, sim.W) : sim.manual) * (k === '-' ? 1 / 3 : 3), 1, W_MAX); sim.auto = false; } else hit = false;
  if (hit) e.preventDefault();
});

/* ---- labels in the ship view ---- */
const tagEls = {}, sky = [['Southern Cross', skyDir(12.45, -59.6)], ['Alpha Centauri', skyDir(14.66, -60.83)], ['Orion', skyDir(5.6, -1.2)], ['Sirius', skyDir(6.752, -16.72)], ['Magellanic Cloud', skyDir(5.39, -69.75)]];
function tag(id, dir, name, sub, w, h, cls, used) {
  let e = tagEls[id]; const q = dir.clone().applyQuaternion(stage.camL.quaternion.clone().invert()), t = Math.tan(rad(stage.camL.fov) / 2), x = q.x / -q.z / t / (w / h), y = q.y / -q.z / t, on = q.z < -.02 && Math.abs(x) < .93 && y < .84 && y > -.8;
  if (!e) { e = tagEls[id] = document.createElement('div'); e.className = 'tag ' + cls; e.innerHTML = '<span></span><small></small>'; $('tags').append(e); }
  const X = (x + 1) / 2 * w + 10, Y = (1 - y) / 2 * h - 8, clash = on && used.some(u => Math.abs(u[0] - X) < 150 && Math.abs(u[1] - Y) < 38); e.hidden = !on || clash; if (e.hidden) return; used.push([X, Y]);
  e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; if (e.firstChild.textContent !== name) e.firstChild.textContent = name; if (e.lastChild.textContent !== sub) e.lastChild.textContent = sub;
}
function labels(w, h) {
  const on = opt.names && frac > .3 && sim.s > 150 && sim.mode !== 'pad'; $('tags').hidden = !on; if (!on) return; const used = [], n = sim.next(), beta = opt.relativity ? sim.beta : 0, want = new Set();
  const body = b => { const k = b.id || b.name; if (want.has(k)) return; want.add(k); const off = clamp(b.ang * (b.id === 'saturn' ? 2.35 : 1.03), 0, .7), d = b.view.clone(); if (off > .02) { const r = V3(1, 0, 0).applyQuaternion(stage.camL.quaternion); d.addScaledVector(r, off).normalize(); } tag(k, d, b.name, fmtDist(Math.max(0, b.D - b.R)), w, h, '', used); };
  if (chase < .5 || Math.abs(look.yaw) > .1 || true) { if (n) body(n); const c = sim.nearest().body; if (Math.abs(sim.s - c.pos) < 60 * c.show) body(c); if (sim.at && sim.mode === 'park') body(sim.at); body(BODIES[0]); if (sim.s < 40 * AU) body(SUN); if (c.id === 'jupiter' || c.id === 'proxima') stage.extra.filter(m => m.p === c.id && !(c.view.angleTo(m.view) < c.ang) && Math.abs(sim.s - c.pos) < 40 * c.show).forEach(body); }
  if (beta < .6) sky.forEach(([k, d]) => { const v = stage.bend(d, beta, sim.dir).dir; if (stage.all.some(b => b.g.visible && b.view.angleTo(v) < b.ang + .02)) return; want.add(k); tag(k, v, k, '', w, h, 'sky', used); });
  for (const k in tagEls) if (!want.has(k)) tagEls[k].hidden = true;
}

/* ---- info card ---- */
const pics = {};
function card() {
  const { body: b } = sim.nearest(), d = Math.abs(sim.s - b.pos), show = b.i && sim.mode !== 'pad' && sim.mode !== 'launch' && d < (sim.mode === 'park' ? 12 : 26) * b.show && frac > .9;
  if (b.i && d < 26 * b.show && sim.mode !== 'launch') { seenBodies.add(b.id); if (b.id === 'moon') award('moon'); if (b.id === 'voyager') award('voyager'); if (b.id === 'proxima') award('star'); if (seenBodies.has('jupiter') && seenBodies.has('saturn')) award('giants'); }
  if (!show) { $('card').hidden = true; if (d > 40 * b.show) cardShut = null; return; } if (cardShut === b) return;
  if (cardFor !== b || $('card').hidden) { cardFor = b; $('card').classList.toggle('left', b.lx * sim.dir > 0); put('cname', b.name); put('csub', b.sub || (b.star ? 'nearest star to the Sun' : b.craft ? 'spacecraft' : '')); put('cdist', fmtDist(b.along)); put('clight', fmtTime(b.along / C)); put('csize', b.id === 'iss' ? '109 metres' : b.id === 'voyager' ? '17 metres with its boom' : fmtDist(2 * b.R)); put('cfact', b.fact); pics[b.id] ||= stage.portrait(b); const g = $('cpic').getContext('2d'); g.clearRect(0, 0, 224, 224); g.drawImage(pics[b.id], 0, 0); $('card').hidden = false; }
}

/* ---- instruments ---- */
let tick = 0;
function instruments(seen) {
  const b = sim.beta, g = sim.gamma; put('sPct', fmtPct(b)); put('sKm', (sim.v < 100 ? nf(sim.v, 2) : nf(sim.v)) + ' km/s'); put('sDist', fmtDist(sim.s) + ' from Earth');
  put('like', sim.mode === 'pad' ? 'On the launch pad' : sim.mode === 'launch' ? 'Climbing' : sim.mode === 'park' ? 'Parked. Move the throttle to fly on' : LIKE.find(l => sim.x <= l[0])[1]);
  if (document.activeElement !== $('throttle') || sim.xt * 1000 - $('throttle').value) $('throttle').value = sim.xt * 1000; $('throttle').style.setProperty('--p', sim.xt * 100 + '%');
  put('kE', fmtClock(sim.T)); put('kS', fmtClock(sim.tau)); put('kG', fmtTime(sim.gap)); put('kW', fmtWarp(sim.paused && !dlg.open ? 0 : sim.W).replace(/^0.*|^Inf.*/, 'paused')); put('wl', sim.limited ? 'Time warp, held back' : 'Time warp');
  const w = $('warp'), p = warpPos(sim.auto ? sim.W : sim.manual); w.value = p; w.style.setProperty('--p', p / 10 + '%'); $('bAuto').setAttribute('aria-pressed', sim.auto);
  const nx = nextStop(); put('bNext', sim.mode === 'launch' ? 'Skip to space' : sim.target ? 'Cruise freely' : nx ? 'Fly to ' + (nx.id === 'iss' ? 'the Space Station' : nx.id === 'moon' ? 'the Moon' : nx.id === 'oort' ? 'the Oort Cloud' : nx.name) : ''); put('bBack', Math.abs(look.ty) > 1.5 ? 'Look ahead' : 'Look back');
  const near = sim.nearest().body; document.querySelectorAll('#stops button').forEach(e => { const x = BODIES[e.dataset.i]; e.classList.toggle('on', innerWidth > 1080 ? x === near || x === nx : x === (sim.mode === 'pad' ? BODIES[0] : nx) ); });
  $('acts').hidden = !$('title').hidden || !!tour || counting > 0; $('bTurn').hidden = $('bBack').hidden = sim.mode === 'launch';
  const span = nx ? Math.abs(nx.pos - sim.s) : 0, nn = nx ? nx.name : ''; put('lnA', `${nn}, measured from Earth`); put('lvA', fmtDist(span)); put('lnB', `${nn}, measured on board`); put('lvB', fmtDist(span / g)); $('lbB').style.width = 100 / g + '%'; if (b > .8661) award('half');
  if (!$('sheet').hidden) {
    const left = nx ? Math.abs(nx.pos - sim.s) : 0; $('more').innerHTML = [['Next object', nx ? nx.name : 'none'], ['Distance to it', fmtDist(left)], ['Arrival, Earth clock', sim.v ? fmtTime(left / sim.v) : 'parked'], ['Arrival, ship clock', sim.v ? fmtTime(left / sim.v / g) : 'parked'], ['Signal delay to Earth', fmtTime(sim.s / C)], ['Distance on board', g < 1.0001 ? 'the same as from Earth' : 'shrunk to ' + nf(100 / g, 1) + '%'], ['Time dilation', g < 1.0001 ? 'too small to feel' : nf(g, 3) + '× slower'], ['Scale', opt.enlarge ? 'small objects enlarged' : 'true scale']].map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
    if (opt.maths) { const f = (n, d = 6) => n.toFixed(d); $('maths').innerHTML = `<h3>The maths, live</h3><div>Speed as a fraction of light speed<code>β = v / c = ${f(b, 8)}</code></div><div>Lorentz factor: how much slower the ship clock really ticks<code>γ = 1 / √(1 − β²) = ${f(g)}</code></div><div>Length contraction: the distance ahead, measured on the ship<code>L = L₀ / γ = ${fmtDist(left / g)}</code></div><div>Doppler factor: how the ship's clock and light look from Earth<code>D = √((1 − β) / (1 + β)) = ${f(dopplerOf(b * sim.dir))}</code></div><div>Speed that Earth sees<code>v / (1 + β) = ${f(b / (1 + b * sim.dir) * 100, 4)}% of c</code></div><div>Light delay<code>d / c = ${fmtTime(sim.s / C)}</code></div><p style="color:var(--dim)">γ and D are not the same. Time dilation is the real difference in ageing. What a telescope sees also includes the growing light delay.</p>`; }
  }
  const S = $('bMore'); S.setAttribute('aria-pressed', !$('sheet').hidden);
  if (frac < .95) {
    put('e1', fmtTime(seen.delay)); put('e2', fmtPct(Math.abs(seen.speed)) + '% of light speed'); put('e3', nf(seen.doppler * 100, seen.doppler > .9 && seen.doppler < 1.1 ? 3 : 1) + '% speed'); const z = seen.doppler;
    put('e4', z > 1.02 ? 'Its light is shifted to blue' : z > .985 ? 'Its colour looks normal' : z > .72 ? 'Its light is shifted to red' : z > .5 ? 'Its light is deep red' : 'Its light is infrared, shown in false colour'); put('e5', fmtDist(sim.s)); put('e6', fmtPct(b) + '% of light speed'); put('e7', nf(100 / g, b > .1 || !b ? 1 : 4) + '% speed'); put('e8', nf(58 / g, 1) + ' of 58 metres');
    const top = Math.max(sim.s, seen.s, 1) * 1.04, p1 = seen.s / top * 100, p2 = sim.s / top * 100; $('eb1').style.left = p1 + '%'; $('eb2').style.left = p2 + '%'; $('el1').style.cssText = `top:0;left:${p1}%;transform:translateX(-${p1 > 80 ? 90 : 50}%)`; $('el2').style.cssText = `top:38px;left:${p2}%;transform:translateX(-${p2 > 80 ? 90 : 50}%)`;
  }
  if (b * C > 192.5) award('parker'); if (sim.x > 0) [[.0999, 'p10'], [.4999, 'p50'], [.8999, 'p90'], [.98999, 'p99']].forEach(([v, k]) => { if (b >= v) award(k); }); if (sim.gap > 3600) award('hour');
  if (!opt.sound && !au) return; mix();
}

/* ---- main loop ---- */
let W = 0, H = 0, last = 0, slow = 0; function size() { const r = $('stage').getBoundingClientRect(); W = Math.round(r.width); H = Math.round(r.height); if (stage && W && H) stage.resize(W, H); }
const ro = new ResizeObserver(size); ro.observe($('stage'));
function setPane(id, r) { const s = $(id).style; s.left = r.x + 'px'; s.top = r.y + 'px'; s.width = r.w + 'px'; s.height = r.h + 'px'; }
function frame(now) {
  requestAnimationFrame(frame); if (!W || !H) return; const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now;
  if (raw < .2) { slow = slow * .97 + raw * .03; if (slow > .03 && stage.dpr > 1) { stage.dpr = Math.max(1, stage.dpr - .5); slow = .016; size(); } }
  if (counting && !sim.paused) { counting -= dt; $('count').hidden = false; put('count', String(Math.max(1, Math.floor(counting)))); sim.ignite = clamp(1.6 - counting, 0, 1); if (counting <= 1) put('count', ''); if (counting <= .2) { counting = 0; $('count').hidden = true; sim.ignite = 0; sim.launch(); award('launch'); if (!tour) { say('Drag to look around. Switch views at the top.', 6); $('acts').hidden = false; } } }
  sim.step(dt); const seen = sim.seen();
  for (const e of sim.events.splice(0)) {
    if (e.type === 'space') { award('space'); if (!tour) say('You are in space. Push the throttle, or fly to the next stop.', 7); }
    if (e.type === 'arrive') { if (e.body.i === 0 && badges.moon) award('home'); if (!tour) say(e.body.i === 0 && !badges.moon ? 'You are still close to Earth.' : e.body.i === 0 ? `Welcome home. Earth aged ${fmtTime(sim.T)}, and you aged ${fmtTime(sim.tau)}.` : e.body.id === 'proxima' ? `You reached another star. Earth clock: ${fmtTime(sim.T)}. Your clock: ${fmtTime(sim.tau)}.` : `${e.body.name}. Trip so far: ${fmtTime(sim.T)}.`, 7); }
    if (e.type === 'message') { award('msg'); say(`Earth received "${e.msg.text}" after ${fmtTime(e.took)}.`, 7); }
  }
  if (sayUntil && now > sayUntil) say('');
  const e = Math.min(1, dt * (calm ? 60 : 5)), want = view === 'earth' ? 0 : view === 'split' ? .5 : 1; frac += (want - frac) * e; if (Math.abs(want - frac) < .002) frac = want; const wc = view === 'cockpit' || view === 'split' ? 0 : view === 'chase' ? 1 : chase; chase += (wc - chase) * Math.min(1, dt * (calm ? 60 : 3)); if (Math.abs(wc - chase) < .004) chase = wc;
  const s = Math.min(1, dt * 9); look.yaw += (look.ty - look.yaw) * s; look.pitch += (look.tp - look.pitch) * s; look.zoom += (look.tz - look.zoom) * s;
  opt.dt = sim.paused ? 0 : dt; stage.animate(sim, opt.dt, opt); const tall = W < H * .95, cut = Math.round((tall ? H : W) * frac), A = tall ? { x: 0, y: 0, w: W, h: cut } : { x: 0, y: 0, w: cut, h: H }, B = tall ? { x: 0, y: cut, w: W, h: H - cut } : { x: cut, y: 0, w: W - cut, h: H };
  if (frac < 1) stage.drawEarthPane(B, H, sim, seen, { dt }); if (frac > 0) stage.drawShipPane(A, H, sim, look, chase, opt); if (frac > 0) labels(A.w, A.h);
  setPane('paneA', A); setPane('paneB', B); $('paneA').hidden = frac <= 0; $('paneB').hidden = frac >= 1; $('stage').classList.toggle('e', frac < .95); $('split').hidden = frac <= 0 || frac >= 1; $('split').style.cssText = tall ? `left:0;right:0;height:2px;top:${cut - 1}px` : `top:0;bottom:0;width:2px;left:${cut - 1}px`; const t = stage.tele; $('paneB').classList.toggle('thin', B.w < 330 || B.h < 150); $('paneB').classList.toggle('low', B.h < 330); $('scope').style.display = $('cross').style.display = $('eBar').style.display = t ? '' : 'none'; $('eNow').style.top = $('eSeen').style.top = (tall && frac > .1 ? 10 : 66) + 'px';
  if (++tick % 5 === 0) { instruments(seen); card(); }
  const m = $('route').clientWidth, x = mapPos(sim.s) * m; $('mShip').style.transform = `translateX(${x}px)`; $('mSeen').style.transform = `translateX(${mapPos(seen.s) * m}px)`; $('rdone').style.width = x + 'px'; $('mMsg').hidden = !sim.msg; if (sim.msg) $('mMsg').style.transform = `translateX(${mapPos(sim.msgPos()) * m}px)`;
}
function boot(saved) {
  try { if (!window.THREE) throw Error('three'); stage = new Stage(gl); } catch (err) { console.error(err); put('bootmsg', 'This page needs WebGL and could not start it. Try a recent browser with graphics acceleration turned on.'); $('bootp').hidden = true; return; }
  size(); setView('chase'); const total = stage.queue.length;
  const next = () => { const left = stage.warmUp(); $('bootp').value = 1 - left / total; if (left) return setTimeout(next, 0);
    if (saved && saved.s > 200) { Object.assign(sim, { mode: 'fly', s: saved.s, x: saved.x, xt: saved.x, T: saved.T, tau: saved.tau, gap: saved.gap, hist: [{ T: saved.T - 1, s: saved.s, tau: saved.tau, b: 0 }, { T: saved.T, s: saved.s, tau: saved.tau, b: 0 }] }); Object.assign(badges, saved.badges); stage.camU = 1; hideTitle(); }
    last = performance.now(); requestAnimationFrame(frame); $('boot').style.opacity = 0; setTimeout(() => $('boot').remove(), 650); };
  setTimeout(next, 30); window.lightSpeed = { sim, stage, look, opt, setView, fly, byId, setThrottle, throttleFor };
}
const hot = window.claude?.hot; hot?.snapshot(() => ({ s: sim.s, x: sim.x, T: sim.T, tau: sim.tau, gap: sim.gap, badges })); hot?.ready ? hot.ready(boot) : boot(hot?.data);
