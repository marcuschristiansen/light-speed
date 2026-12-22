/* ---------- 3. Scene: everything that is drawn in 3D ---------- */
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), rad = d => d * Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const small = Math.min(innerWidth, innerHeight) < 620, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Real sky: forward (-Z) is the direction of Proxima Centauri, celestial north is up. */
const eq = (ra, dec) => { const r = rad(ra * 15), d = rad(dec); return V3(Math.cos(d) * Math.cos(r), Math.cos(d) * Math.sin(r), Math.sin(d)); };
const SKY = (() => { const z = eq(14.495, -62.68).negate(), y = V3(0, 0, 1), f = z.clone(); y.addScaledVector(f, -y.dot(f)).normalize(); return { x: y.clone().cross(z), y, z }; })();
const skyDir = (ra, dec) => { const e = eq(ra, dec); return V3(e.dot(SKY.x), e.dot(SKY.y), e.dot(SKY.z)).normalize(); };
const SUN_PHI = rad(158), SUN_DIR = V3(Math.sin(ROUTE_ANGLE) * Math.cos(SUN_PHI), Math.sin(ROUTE_ANGLE) * Math.sin(SUN_PHI), -Math.cos(ROUTE_ANGLE));
const SUN = { id: 'sun', name: 'Sun', R: 695700, show: 695700, star: true, fixed: SUN_DIR.clone().multiplyScalar(AU), emph: 0 };

/* right ascension (h), declination (deg), magnitude, surface temperature (K) */
const STARS = [6.752,-16.72,-1.46,9940,6.399,-52.7,-.74,7400,14.66,-60.83,-.27,5790,14.261,19.18,-.05,4290,18.616,38.78,.03,9600,5.278,46,.08,4970,5.242,-8.2,.13,12100,7.655,5.22,.34,6530,1.629,-57.24,.46,15000,5.919,7.41,.5,3600,14.064,-60.37,.61,25000,19.846,8.87,.76,7600,12.443,-63.1,.76,24000,4.599,16.51,.86,3900,16.49,-26.43,.96,3660,13.42,-11.16,.97,25000,7.755,28.03,1.14,4670,22.961,-29.62,1.16,8590,20.69,45.28,1.25,8500,12.795,-59.69,1.25,27000,10.139,11.97,1.4,12000,6.977,-28.97,1.5,22000,7.577,31.89,1.58,10000,17.56,-37.1,1.62,25000,12.519,-57.11,1.64,3630,5.419,6.35,1.64,22000,5.438,28.61,1.65,13600,9.22,-69.72,1.67,8800,5.604,-1.2,1.69,27000,22.137,-46.96,1.74,13900,5.679,-1.94,1.74,29000,5.533,-.3,2.23,29500,5.796,-9.67,2.07,26500,12.9,55.96,1.77,10800,11.062,61.75,1.79,4660,3.405,49.86,1.8,6350,7.14,-26.39,1.83,6390,18.403,-34.38,1.85,9960,8.375,-59.51,1.86,3800,13.792,49.31,1.86,15500,17.622,-43,1.87,7270,16.811,-69.03,1.91,4150,20.427,-56.74,1.94,17700,2.53,89.26,1.98,6000,13.399,54.93,2.04,9000,11.031,56.38,2.37,9400,11.897,53.69,2.44,9360,12.257,57.03,3.3,8600,12.252,-58.75,2.8,22000,12.356,-60.4,3.6,4100,12.692,-48.96,2.2,9000,14.111,-36.37,2.06,4980,13.665,-53.47,2.3,24000,13.926,-47.29,2.55,23000,14.592,-42.16,2.35,25700,12.62,-69.14,2.69,21000,15.919,-63.43,2.85,7170,15.315,-68.68,2.89,9300,14.699,-47.39,2.3,21000,14.708,-64.98,3.19,7500,8.159,-47.34,1.8,35000,8.745,-54.71,1.96,9000,9.133,-43.43,2.2,4000,9.285,-59.28,2.2,7500,16.006,-22.62,2.3,28000,16.836,-34.29,2.29,4560,17.708,-39.03,2.4,23000,18.921,-26.3,2.05,18500,19.043,-29.88,2.6,9000,0.438,-42.31,2.4,4440,.726,-17.99,2.04,4800,22.711,-46.88,2.1,3480,1.163,35.62,2.05,3840,.14,29.09,2.06,13000,2.065,42.33,2.1,4500,.675,56.54,2.23,4530,.945,60.72,2.4,25000,.153,59.15,2.27,7000,3.136,40.96,2.1,12500,2.12,23.46,2,4480,9.46,-8.66,1.98,4120,11.818,14.57,2.13,8500,10.333,19.84,2.2,4470,20.37,40.26,2.23,6100,19.512,27.96,3.1,4300,17.582,12.56,2.07,8000,15.578,26.71,2.23,9700,14.845,74.16,2.08,4030];

const LAND = ['-168,66,-162,70,-156,71,-141,70,-128,70,-115,68,-108,68,-95,68,-94,72,-85,69,-82,67,-87,64,-94,60,-93,57,-87,56,-82,55,-80,51,-78,52,-79,55,-77,57,-78,62,-73,62,-69,59,-65,60,-62,57,-56,52,-60,50,-66,50,-65,48,-61,46,-65,44,-70,43,-70,41.5,-74,40,-76,36,-81,31,-80,26,-82,28,-84,30,-90,29.5,-97,27,-97,22,-94,18,-91,19,-90,21,-87,21,-88,16,-83,15,-83,10,-79,9,-78,8,-83,8,-87,12,-94,16,-105,20,-109,25,-113,31,-110,23,-115,30,-118,34,-124,40,-124,48,-130,54,-137,59,-147,61,-152,59,-160,55,-158,58,-165,61,-161,64',
'-80,73,-72,71,-62,66,-66,62,-72,64,-78,66,-74,68,-85,70,-88,73','-117,73,-105,73,-102,69,-115,69','-90,76,-78,76,-62,82,-75,83,-92,81','-72,78,-60,82,-35,83.5,-18,80,-20,73,-25,70,-38,65.5,-43,60,-50,62,-54,68,-55,72,-62,76',
'-78,8,-72,12,-62,10.5,-52,5,-50,0,-44,-2.5,-35,-6,-37,-12,-39,-17,-42,-23,-48,-26,-52,-32,-57,-35,-57,-38,-62,-39,-65,-43,-66,-47,-69,-51,-68,-55,-73,-52,-75,-47,-73,-40,-71,-30,-70,-19,-76,-14,-81,-5,-80,1,-77,5',
'-6,35.5,10,37,11,33.5,20,31,25,32,33,31,35,28,37,21,43,12,51,12,48,5,41,-2,39,-7,41,-15,35,-20,35,-24,33,-26,32,-29,28,-33,25,-34,20,-34.8,18.3,-34,18,-32,15,-27,14,-22,12,-16,13,-8,9,-1,9,4,4,6,-4,5,-8,4.5,-13,8,-17,14,-17,21,-13,27,-9,32','49,-12,50,-16,47,-25,44,-24,44,-17',
'-9,37,-9,43,-2,43.5,-1,46,-4,48.5,2,51,8,54,8,57,11,56,13,54,20,55,22,58,28,60,22,60.5,21,63,25,65.5,22,66,17,62,18,60,15,56,12,56,10,59,5,59,5,62,13,67,20,70,28,71,41,67,35,64,44,66,44,68,55,68.5,68,69,70,73,80,73,87,75,104,77.5,113,74,130,71,140,73,160,70,180,69,180,65,177,62,163,60,162,56,157,51,156,57,163,62,155,59,142,59,136,54,141,52,140,48,135,44,128,40,129,35.5,126,35,125,39,121,39,118,38,122,37,120,34,122,30,117,23,110,21,108,21,106,18,109,13,107,10,105,9,102,13,99,11,103,2,101,3,98,9,98,16,94,17,91,22,87,21,80,15,80,11,77,8,73,16,72,21,67,25,57,26,51,30,48,30,51,25,56,26,59,22,52,16,43,13,39,21,35,28,35,32,36,36,27,37,27,40,33,42,41,41,37,45,31,46,28,42,26,40,23,38,22,37,19,41,13,45.5,18,40,16,38,12,42,9,44,3,43,0,39.5,-2,37',
'-5,50,1,51,0,53,-2,56,-4,58.5,-6,57,-3,54,-5,52','-10,52,-6,52,-6,55,-9,54.5','-24,65.5,-15,66.5,-14,65,-20,63.5','130,32,136,34,141,36,142,40,145,43.5,142,45,140,41,137,37,132,35','121,18,122,14,126,8,123,8,120,14','109,2,117,7,119,5,116,-4,110,-3','95,5.5,104,-2,106,-6,101,-2','106,-6,114,-7.5,114,-8.5,106,-7.5','120,1,124,1,121,-2,122,-5,119,-4','131,-1,141,-3,150,-10,144,-8,138,-8',
'114,-22,122,-18,129,-15,132,-11.5,137,-12,136,-15,140,-17.5,142,-11,146,-19,153,-26,150,-37,144,-38.5,138,-35,131,-31.5,124,-33.5,115,-34','145,-41,148,-41,147,-43.5','173,-35,178,-38,175,-41.5,173,-39','172,-41,174,-42,169,-46.5,167,-45','80,9,82,7,80,6','-85,22,-75,20,-77,20,-83,22.7','-74,20,-69,19,-72,18',
'-180,-78,-150,-77,-120,-74,-100,-73,-75,-73,-60,-64,-62,-74,-40,-78,-20,-73,0,-70,40,-69,70,-68,90,-66,130,-66,160,-70,170,-77,180,-78,180,-90,-180,-90'];

const canvas2d = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const texOf = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const landTexture = () => texOf(canvas2d(2048, 1024, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.filter = 'blur(3px)';
  const poly = (s, c) => { const a = s.split(',').map(Number); g.beginPath(); for (let i = 0; i < a.length; i += 2) g.lineTo((a[i] + 180) / 360 * w, (90 - a[i + 1]) / 180 * h); g.closePath(); g.fillStyle = c; g.fill(); };
  LAND.forEach(s => poly(s, '#fff')); poly('47,45,52,46,54,41,53,37,50,37.5,49,41', '#000');
}));
const RINGS = canvas2d(1024, 1, (g, w) => {
  for (let i = 0; i < w; i++) {
    const r = 1.2 + 1.1 * i / w, n = .5 + .5 * Math.sin(i * .7) * Math.sin(i * .23 + 1) * Math.sin(i * .071);
    let a = r < 1.235 ? 0 : r < 1.525 ? .18 + .18 * n : r < 1.95 ? .78 + .2 * n : r < 2.025 ? .06 : r < 2.27 ? (Math.abs(r - 2.214) < .006 ? .05 : .56 + .14 * n) : 0;
    const l = 150 + 70 * n + (r > 1.525 && r < 1.95 ? 22 : 0); g.fillStyle = `rgba(${l},${l * .9},${l * .74},${a})`; g.fillRect(i, 0, 1, 1);
  }
});

class Stage {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.autoClear = false; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.setClearColor(0x030406, 1);
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.space = new THREE.Scene(); this.local = new THREE.Scene(); this.cabin = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(60, 1, 1, 9000); this.camL = new THREE.PerspectiveCamera(60, 1, .5, 3e5); this.camC = new THREE.PerspectiveCamera(60, 1, .05, 30);
    this.time = 0; this.head = 0; this.chase = 1; this.camU = 0; this.shift = 1;
    this.white = V3(1, 1, 1); this.hasHalf = !!r.extensions.get('EXT_color_buffer_float') || !!r.extensions.get('EXT_color_buffer_half_float');
    this.bakes = []; this.queue = [];
    this.buildSky(); this.buildBodies(); this.buildShip(); this.buildGround(); this.buildCabin();
  }
  /* ---- textures painted on the GPU ---- */
  bake(kind, w, code) {
    const rt = new THREE.WebGLRenderTarget(w, w / 2, { type: this.hasHalf ? THREE.HalfFloatType : THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
    rt.texture.wrapS = THREE.RepeatWrapping; rt.texture.anisotropy = 8;
    this.land ||= landTexture();
    const mat = new THREE.ShaderMaterial({ uniforms: { land: { value: this.land } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: BAKE_HEAD + (code || BAKES[kind]) + 'gl_FragColor=vec4(max(col,0.),h);}', depthTest: false, depthWrite: false });
    const sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; sc.add(q);
    this.queue.push(() => { this.r.setRenderTarget(rt); this.r.render(sc, this.cam); this.r.setRenderTarget(null); mat.dispose(); });
    return rt.texture;
  }
  warmUp() { const f = this.queue.shift(); if (f) f(); return this.queue.length; }

  buildSky() {
    const g3 = v => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;
    const milky = this.bake('milky', small ? 1024 : 2048, MILKY.replace('NGPV', g3(skyDir(12.857, 27.13))).replace('GCV', g3(skyDir(17.761, -28.94))).replace('LMCV', g3(skyDir(5.39, -69.75))).replace('SMCV', g3(skyDir(.877, -72.8))));
    this.skyU = { milky: { value: milky }, vel: { value: V3(0, 0, -1) }, beta: { value: 0 }, gain: { value: 1 } };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({ uniforms: this.skyU, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthTest: false, depthWrite: false }));
    dome.frustumCulled = false; dome.renderOrder = -10; this.space.add(dome);
    const pos = [], mag = [], temp = [], add = (d, m, t) => { pos.push(d.x, d.y, d.z); mag.push(m); temp.push(t); };
    for (let i = 0; i < STARS.length; i += 4) add(skyDir(STARS[i], STARS[i + 1]), STARS[i + 2], STARS[i + 3]);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, gp = skyDir(12.857, 27.13), temps = [3600, 4300, 5000, 5900, 7200, 9500, 15000];
    for (let i = 0; i < 9000; i++) {
      const z = rnd() * 2 - 1, a = rnd() * 6.2832, s = Math.sqrt(1 - z * z), d = V3(s * Math.cos(a), s * Math.sin(a), z);
      if (i % 2) d.addScaledVector(gp, -d.dot(gp) * (.55 + .4 * rnd())).normalize();
      add(d, 2.9 + 3.9 * Math.pow(rnd(), .42), temps[Math.floor(rnd() * 7)]);
    }
    const field = pos.length / 3; for (let i = 0; i < 700; i++) { const a = rnd() * 6.2832, q = Math.sqrt(rnd()) * .09; add(V3(q * Math.cos(a), q * Math.sin(a), -1).normalize(), 6.2 + 2.6 * rnd(), temps[Math.floor(rnd() * 7)]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('mag', new THREE.Float32BufferAttribute(mag, 1)); geo.setAttribute('temp', new THREE.Float32BufferAttribute(temp, 1));
    this.starU = { vel: this.skyU.vel, beta: this.skyU.beta, px: { value: this.dpr }, gain: { value: 1 } };
    const pts = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: this.starU, vertexShader: STARS_VERT, fragmentShader: STARS_FRAG, blending: THREE.AdditiveBlending, transparent: false, depthTest: false, depthWrite: false }));
    pts.frustumCulled = false; pts.renderOrder = -9; geo.setDrawRange(0, field); this.showField = on => geo.setDrawRange(0, on ? field + 700 : field); this.space.add(pts);
    this.spaceLight = new THREE.DirectionalLight(0xfff4e4, 3.2); this.space.add(this.spaceLight, this.spaceLight.target, new THREE.AmbientLight(0x9fb2d0, .9));
  }

  planet(b, kind, o = {}) {
    const w = o.w || (small ? 1024 : 2048), map = this.bake(kind, w), g = new THREE.Group(), ringN = V3(0, 1, 0);
    const u = { map: { value: map }, map2: { value: o.map2 || map }, ringTex: { value: o.ring || null }, sun: { value: V3(1, 0, 0) }, tint: { value: V3(1, 1, 1) }, atm: { value: V3(...(o.atm || [0, 0, 0])) }, texel: { value: new THREE.Vector2(1.2 / w, 2.4 / w) },
      bump: { value: o.bump || 0 }, earth: { value: o.earth ? 1 : 0 }, atmo: { value: o.atmo || 0 }, spin: { value: 0 }, amb: { value: .018 }, ringOn: { value: o.ring ? 1 : 0 }, ringN: { value: ringN }, cen: { value: V3() }, rad: { value: 1 }, power: { value: o.power || 3 } };
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64), new THREE.ShaderMaterial({ uniforms: u, vertexShader: BODY_VERT, fragmentShader: BODY_FRAG })), tilt = new THREE.Group();
    tilt.rotation.set(o.tx || 0, 0, rad(o.tilt || 0)); ball.rotation.y = o.turn || 0; tilt.add(ball); g.add(tilt);
    if (o.halo) { const h = new THREE.Mesh(new THREE.SphereGeometry(o.halo, 96, 48), new THREE.ShaderMaterial({ uniforms: u, vertexShader: BODY_VERT, fragmentShader: HALO_FRAG, side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); g.add(h); }
    if (o.ring) { const m = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.3, 180, 1), new THREE.ShaderMaterial({ uniforms: u, vertexShader: BODY_VERT, fragmentShader: RING_FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false })); m.rotation.x = Math.PI / 2; tilt.add(m); }
    if (o.scale) ball.scale.set(...o.scale);
    this.space.add(g); g.updateMatrixWorld(true); ringN.set(0, 1, 0).transformDirection(tilt.matrixWorld);
    Object.assign(b, { g, u, ball, spin: o.spin || 0, turn: o.turn || 0, emph: 0 });
  }
  starBody(b, hot, cool, size) {
    const g = new THREE.Group(), u = { hot: { value: V3(...hot) }, cool: { value: V3(...cool) }, tint: { value: V3(1, 1, 1) }, time: { value: 0 } };
    g.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), new THREE.ShaderMaterial({ uniforms: u, vertexShader: BODY_VERT, fragmentShader: STAR_FRAG })));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: new THREE.Color(...hot), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
    this.space.add(glow); this.space.add(g); Object.assign(b, { g, u, glow, glowSize: size, hot, emph: b.emph || 0, spin: 0 });
  }
  buildBodies() {
    this.glowTex = texOf(canvas2d(256, 256, (g, w) => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, 1], [.06, .9], [.14, .42], [.3, .15], [.6, .035], [1, 0]].forEach(([p, a]) => q.addColorStop(p, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.fillRect(0, 0, w, w); }));
    const S = small ? 512 : 1024, clouds = this.bake('clouds', small ? 1024 : 2048);
    this.planet(byId.earth, 'earth', { map2: clouds, earth: 1, bump: .5, atm: [.36, .6, 1], atmo: .72, halo: 1.022, power: 4.6 });
    /* Turn Earth so that the launch site, on the south coast of Africa, points along the route. */
    { const p = this.latLon(-34.5, 20), n = V3(0, 1, 0); n.addScaledVector(p, -p.dot(n)).normalize(); const e = n.clone().cross(p);
      const from = new THREE.Matrix4().makeBasis(e, n, p), to = new THREE.Matrix4().makeBasis(V3(0, 1, 0).cross(V3(0, 0, -1)), V3(0, 1, 0), V3(0, 0, -1));
      byId.earth.ball.quaternion.setFromRotationMatrix(to.multiply(from.transpose())); byId.earth.u.ringN.value.set(0, 1, 0).applyQuaternion(byId.earth.ball.quaternion); }
    this.planet(byId.moon, 'moon', { bump: .42, turn: -1.57 });
    this.planet(byId.mars, 'mars', { bump: .3, atm: [.85, .62, .45], atmo: .3, tilt: 25, turn: -.95, spin: .006, halo: 1.012, power: 5 });
    this.planet(byId.ceres, 'ceres', { bump: .55, w: S, turn: .8, spin: .006 });
    this.planet(byId.jupiter, 'jupiter', { atm: [.8, .68, .52], atmo: .25, tilt: 3, turn: -1.15, spin: .01 });
    this.planet(byId.saturn, 'saturn', { atm: [.85, .74, .52], atmo: .25, tilt: 20, tx: .32, ring: texOf(RINGS), spin: .016, w: S, scale: [1, .92, 1] });
    this.planet(byId.uranus, 'uranus', { atm: [.7, .92, .96], atmo: .4, tilt: 98, w: S, spin: .01 });
    this.planet(byId.neptune, 'neptune', { atm: [.5, .72, 1], atmo: .45, tilt: 28, turn: -.15, w: S, spin: .008, halo: 1.02, power: 4 });
    this.planet(byId.pluto, 'pluto', { bump: .4, atm: [.5, .65, .9], atmo: .22, tilt: -20, turn: -.95, halo: 1.03, power: 3 });
    this.planet(byId.oort, 'ice', { bump: .8, w: S, scale: [1, .68, .82], spin: .02, turn: 1 });
    this.starBody(byId.proxima, [1, .56, .3], [.72, .12, .03], .5); this.starBody(SUN, [1, .95, .84], [1, .62, .22], 1);
    /* Moons and the planet of Proxima, placed near their parents at their real distances. */
    this.extra = [
      { name: 'Io', p: 'jupiter', d: 421800, R: 1821.6, k: 'io', v: [-.72, .1, -.5] }, { name: 'Europa', p: 'jupiter', d: 671100, R: 1560.8, k: 'europa', v: [-.2, .26, -.9] },
      { name: 'Ganymede', p: 'jupiter', d: 1070400, R: 2634, k: 'ganymede', v: [-.5, -.13, -.8] }, { name: 'Callisto', p: 'jupiter', d: 1882700, R: 2410, k: 'callisto', v: [-.18, -.2, -.96] },
      { name: 'Proxima b', p: 'proxima', d: 7.26e6, R: 7000, k: 'proxb', v: [-.3, .2, -.93] },
    ].map(m => { const P = byId[m.p], v = V3(...m.v).normalize(), b = { ...m, moon: true, big: 5, show: m.R * 5, parent: P, pos: P.pos - v.z * m.d, lx: P.lx + v.x * m.d, ly: P.ly + v.y * m.d }; this.planet(b, m.k, { w: 512, bump: .3 }); return b; });
    this.craft(byId.iss, this.issModel()); this.craft(byId.voyager, this.voyagerModel());
    this.all = [SUN, ...BODIES, ...this.extra];
  }
  latLon(lat, lon) { const a = rad(lat), o = rad(lon); return V3(Math.cos(o) * Math.cos(a), Math.sin(a), -Math.sin(o) * Math.cos(a)); }
  craft(b, model) { const g = new THREE.Group(); g.add(model); this.space.add(g); Object.assign(b, { g, model, emph: 0, spin: .012 }); }
  mat(color, rough = .6, metal = .1, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }); }
  issModel() {
    const g = new THREE.Group(), white = this.mat(0xe4e3de, .5), grey = this.mat(0xa7a9ab, .5, .3), dark = this.mat(0x5d6064, .5, .5), gold = this.mat(0xc79a4a, .4, .5);
    const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
    const rod = (a, b, r, m) => { const d = V3(...b).sub(V3(...a)), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 6), m); o.position.set(...a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); g.add(o); };
    const cells = texOf(canvas2d(512, 128, (c, w, h) => { c.fillStyle = '#d29a4c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 48; i++)for (let j = 0; j < 10; j++) { c.fillStyle = ['#8a5524', '#7c4a1f', '#96602b'][(i * 7 + j * 5) % 3]; c.fillRect(i * w / 48 + 1, j * h / 10 + 1, w / 48 - 2, h / 10 - 2); } c.fillStyle = '#e9c27c'; for (let i = 0; i <= 8; i++) c.fillRect(i * w / 8 - 1, 0, 3, h); }), true);
    const blue = texOf(canvas2d(128, 64, (c, w, h) => { c.fillStyle = '#8f9bb8'; c.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++)for (let j = 0; j < 6; j++) { c.fillStyle = (i + j) % 3 ? '#1e2f63' : '#294080'; c.fillRect(i * w / 12 + 1, j * h / 6 + 1, w / 12 - 2, h / 6 - 2); } }), true);
    const folds = texOf(canvas2d(64, 256, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f4f3ee' : '#d3d4d2'; c.fillRect(0, i * 16, w, 15); c.fillStyle = '#8b8e91'; c.fillRect(0, i * 16 + 15, w, 1); } }), true);
    const lit = (map, k) => this.mat(0xffffff, .4, .15, { map, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: k }), P = lit(cells, .32), S = lit(blue, .4), R = lit(folds, .16);
    const t = .022; for (const [y, z] of [[t, t], [t, -t], [-t, t], [-t, -t]]) rod([-.97, y, z], [.97, y, z], .0035, grey);
    for (let i = 0; i < 38; i++) { const x = -.97 + i * .0511, X = Math.min(.97, x + .0511); rod([x, t, t], [X, -t, t], .0022, grey); rod([x, -t, -t], [X, t, -t], .0022, grey); rod([x, t, t], [X, t, -t], .0022, grey); rod([x, -t, -t], [x, -t, t], .0022, grey); }
    for (const x of [-.44, -.3, -.12, .12, .3, .44]) add(new THREE.BoxGeometry(.07, .05, .05), x % .3 ? white : gold, x, 0, 0);
    for (const x of [-.92, -.66, .66, .92]) { add(new THREE.CylinderGeometry(.026, .026, .07, 16), gold, x, 0, 0); for (const s of [-1, 1]) { for (const k of [-1, 1]) add(new THREE.PlaneGeometry(.62, .092), P, x + k * .054, .36 * s, 0, 0, 0, Math.PI / 2); rod([x, 0, 0], [x, .69 * s, 0], .005, grey); add(new THREE.BoxGeometry(.21, .014, .016), dark, x, .045 * s, 0); add(new THREE.BoxGeometry(.21, .01, .012), dark, x, .675 * s, 0); } }
    for (const x of [-.2, .2]) for (const k of [-1, 0, 1]) add(new THREE.PlaneGeometry(.062, .34), R, x + k * .068, -.02, -.2, Math.PI / 2 - .25, 0, 0);
    for (const x of [-.53, .53]) add(new THREE.PlaneGeometry(.06, .22), R, x, .02, -.14, Math.PI / 2 - .25, 0, 0);
    const mod = (r, l, x, y, z, ax, m = white) => { const o = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 28), m); o.add(body); for (const e of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(e > 0 ? r * .62 : r, e > 0 ? r : r * .62, r * .5, 28), grey); c.position.y = e * (l / 2 + r * .25); o.add(c); } for (let i = 1; i < 4; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(r * 1.01, r * .045, 6, 28), grey); b.rotation.x = Math.PI / 2; b.position.y = -l / 2 + l * i / 4; o.add(b); } o.position.set(x, y, z); if (ax === 'z') o.rotation.x = Math.PI / 2; if (ax === 'x') o.rotation.z = Math.PI / 2; g.add(o); };
    const y = -.085; mod(.04, .15, 0, y, -.02, 'z'); mod(.042, .1, 0, y, .13, 'z'); mod(.038, .19, 0, y, -.21, 'z', grey); mod(.042, .15, 0, y, .28, 'z', white); mod(.04, .13, .13, y, .28, 'x'); mod(.044, .2, -.16, y, .28, 'x'); mod(.03, .1, -.16, y + .075, .28, 'x'); mod(.036, .2, 0, y, -.42, 'z'); mod(.03, .12, 0, y - .09, -.36, 'y', grey); mod(.03, .1, 0, y + .085, .13, 'y'); mod(.028, .12, 0, y - .1, .13, 'y', gold);
    add(new THREE.BoxGeometry(.1, .008, .1), dark, -.29, y - .02, .28); for (const s of [-1, 1]) { add(new THREE.PlaneGeometry(.24, .07), S, s * .17, y, -.42, -.2); add(new THREE.PlaneGeometry(.17, .05), S, s * .12, y - .11, -.36, -.2); }
    rod([.06, .03, .02], [.18, .16, .1], .006, white); rod([.18, .16, .1], [.33, .08, .2], .006, white); add(new THREE.SphereGeometry(.011, 12, 8), grey, .18, .16, .1); add(new THREE.SphereGeometry(.022, 20, 14), this.mat(0x223a55, .15, .5, { emissive: 0xffd9a0, emissiveIntensity: .25 }), 0, y - .045, .06);
    const o = new THREE.Group(); g.rotation.set(.32, -.62, .1); o.add(g); return o;
  }
  voyagerModel() {
    const g = new THREE.Group(), white = this.mat(0xe9e7e0, .55, 0, { side: THREE.DoubleSide }), dark = this.mat(0x4a4845, .6, .5), gold = this.mat(0xd9a441, .3, .8, { emissive: 0x3a2405 });
    const rod = (a, b, r, m = dark) => { const d = b.clone().sub(a), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); g.add(o); };
    const dish = []; for (let i = 0; i <= 14; i++) { const r = i / 14 * .43; dish.push(new THREE.Vector2(r, r * r * .62)); }
    const D = new THREE.Mesh(new THREE.LatheGeometry(dish, 56), white); D.position.y = .1; g.add(D);
    const bus = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .1, 10), this.mat(0x2c2b2a, .5, .5)); bus.position.y = .02; g.add(bus);
    const rec = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .02, 32), gold); rec.rotation.x = Math.PI / 2; rec.position.set(0, .02, .205); g.add(rec);
    for (const a of [0, 2.1, 4.2]) rod(V3(Math.cos(a) * .3, .16, Math.sin(a) * .3), V3(0, .42, 0), .006); const sub = new THREE.Mesh(new THREE.CylinderGeometry(.05, .03, .05, 16), dark); sub.position.y = .42; g.add(sub);
    rod(V3(.18, 0, 0), V3(1.05, -.22, .1), .012, white); rod(V3(-.18, 0, 0), V3(-.75, -.12, .05), .018); rod(V3(0, 0, -.1), V3(-.5, -.75, -.5), .005, white); rod(V3(0, 0, -.1), V3(.5, -.75, -.5), .005, white);
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .13, 14), dark); c.position.set(-.55 - i * .15, -.08 - i * .032, .035); c.rotation.z = Math.PI / 2 + .2; g.add(c); }
    for (const [x, y, s] of [[.62, -.1, .08], [.72, -.06, .06], [.78, -.17, .07]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(s, s, s * 1.5), white); c.position.set(x, y, .05); g.add(c); }
    g.rotation.set(.95, .3, .35); return g;
  }
  /* ---- the ship: 58 m long, nose along -Z ---- */
  buildShip() {
    const ship = this.ship = new THREE.Group(), prof = [[3.6, -25], [4.1, -23.4], [4.35, -20], [4.35, 8], [4.2, 13], [3.75, 18], [3.0, 22.5], [2.0, 26.5], [1.05, 29], [.35, 30.2], [0, 30.6]];
    const curve = new THREE.SplineCurve(prof.slice(3).map(p => new THREE.Vector2(...p))).getPoints(36);
    const pts = [...prof.slice(0, 3).map(p => new THREE.Vector2(...p)), ...curve], L = new THREE.LatheGeometry(pts, 72);
    { const p = L.attributes.position, uv = L.attributes.uv; for (let i = 0; i < p.count; i++) uv.setY(i, (p.getY(i) + 25) / 55.6); }
    const hull = canvas2d(2048, 2048, (g, w, h) => {
      const Y = m => h * (1 - (m + 25) / 55.6); g.fillStyle = '#e4e2da'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '70,74,80'},${.02 + .03 * ((i * 37) % 10) / 10})`; g.fillRect((i * 613) % w, (i * 389) % h, 30 + (i * 53) % 160, 20 + (i * 91) % 120); }
      g.strokeStyle = 'rgba(40,44,50,.34)'; g.lineWidth = 2; for (let m = -22; m < 28; m += 3.4) { g.beginPath(); g.moveTo(0, Y(m)); g.lineTo(w, Y(m)); g.stroke(); }
      for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * w / 16, 0); g.lineTo(i * w / 16, h); g.stroke(); }
      g.fillStyle = '#e8501f'; g.fillRect(0, Y(11.2), w, Y(9.6) - Y(11.2)); g.fillRect(0, Y(-19), w, Y(-20.2) - Y(-19)); g.fillStyle = '#23262b'; g.fillRect(0, Y(-20.2), w, h);
      for (const c of [.25, .75]) { g.fillStyle = '#171b22'; for (let i = -3; i <= 3; i++) { g.beginPath(); g.roundRect(c * w + i * 74 - 25, Y(20.6), 50, 78, 16); g.fill(); } g.fillStyle = 'rgba(255,214,150,.9)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(c * w + (i - 2.5) * 84, Y(14.2), 14, 0, 7); g.fill(); }
        g.save(); g.translate(c * w, Y(-4)); g.rotate(-Math.PI / 2); g.fillStyle = '#23262b'; g.font = '600 150px Jost, Futura, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.scale(1, .82); g.fillText('LIGHT SPEED', 0, 0); g.restore(); }
    });
    const map = texOf(hull, true); map.wrapS = THREE.RepeatWrapping; L.rotateX(-Math.PI / 2); ship.add(new THREE.Mesh(L, this.mat(0xffffff, .42, .12, { map })));
    const orange = this.mat(0xe8501f, .45, .1), dark = this.mat(0x24272c, .5, .45), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0, 14); sh.quadraticCurveTo(3, 8, 6.4, 1); sh.lineTo(6.6, -5); sh.quadraticCurveTo(3, -2.6, 0, -3); sh.closePath();
    const fin = new THREE.ExtrudeGeometry(sh, { depth: .34, bevelEnabled: true, bevelThickness: .16, bevelSize: .16, bevelSegments: 2 }); fin.translate(3.9, -20, -.17); fin.rotateX(-Math.PI / 2);
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(fin, i % 2 ? this.mat(0xdedbd2, .5) : orange); f.rotation.z = Math.PI / 4 + i * Math.PI / 2; ship.add(f); }
    const noz = new THREE.LatheGeometry([[.6, 0], [.8, -.7], [1.2, -1.9], [1.42, -3.1]].map(p => new THREE.Vector2(...p)), 32); noz.rotateX(-Math.PI / 2);
    this.hot = new THREE.MeshBasicMaterial({ color: 0xffc08a, toneMapped: false }); const nozM = this.mat(0x35373b, .4, .7, { side: THREE.DoubleSide });
    this.plumeU = { time: { value: 0 }, power: { value: 1 }, tint: { value: V3(1, 1, 1) } };
    const pm = new THREE.ShaderMaterial({ uniforms: this.plumeU, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: PLUME_FRAG, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.plume = new THREE.Group(); this.plume.position.z = 27.6;
    for (let i = 0; i < 5; i++) { const a = i * Math.PI / 2 + Math.PI / 4, r = i < 4 ? 2.35 : 0, x = Math.cos(a) * r, y = Math.sin(a) * r, n = new THREE.Mesh(noz, nozM); n.position.set(x, y, 24.6); ship.add(n);
      const d = new THREE.Mesh(new THREE.CircleGeometry(.9, 24), this.hot); d.position.set(x, y, 25.9); ship.add(d); const c = new THREE.CylinderGeometry(1.25, .12, 1, 24, 20, true); c.translate(0, -.5, 0); c.rotateX(-Math.PI / 2); const p = new THREE.Mesh(c, pm); p.position.set(x, y, 0); this.plume.add(p); }
    ship.add(this.plume); this.flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xff9a5a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); this.flare.position.z = 29; ship.add(this.flare);
    this.beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); this.beacon.scale.setScalar(12); this.beacon.position.set(1.5, 4.6, 6); ship.add(this.beacon);
    this.local.add(ship); this.key = new THREE.DirectionalLight(0xffe2c2, 3.4); this.key.position.copy(SUN_DIR).multiplyScalar(100); this.fill = new THREE.HemisphereLight(0xb9cdea, 0x50443a, 1); this.rim = new THREE.DirectionalLight(0x9ab6ff, .7); this.rim.position.set(60, -20, 60);
    this.local.add(this.key, this.fill, this.rim);
  }
  buildGround() {
    const G = this.ground = new THREE.Group(); G.rotation.x = -Math.PI / 2; this.local.add(G);
    this.airU = { alt: { value: 0 }, sun: { value: SUN_DIR }, glow: { value: V3(1, 1, 1) } };
    this.air = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ uniforms: this.airU, vertexShader: SKY_VERT, fragmentShader: AIR_FRAG, side: THREE.BackSide, blending: THREE.CustomBlending, depthTest: false, depthWrite: false })); this.air.frustumCulled = false; this.air.renderOrder = -20; this.local.add(this.air);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(150000, 96), new THREE.ShaderMaterial({ uniforms: this.airU, vertexShader: GROUND_VERT, fragmentShader: GROUND_FRAG, blending: THREE.CustomBlending, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.renderOrder = -15; disc.frustumCulled = false; G.add(disc);
    const P = this.pad = new THREE.Group(); G.add(P); const steel = this.mat(0x8c3b26, .7, .3), grey = this.mat(0x9a9890, .85), dark = this.mat(0x3a3c40, .7, .3), white = this.mat(0xe6e4dc, .6);
    const box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); P.add(o); return o; };
    const bar = (a, b, r, m) => { const d = V3(...b).sub(V3(...a)), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 6), m); o.position.set(...a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); P.add(o); };
    box(34, 5, 34, 0, 2.5, 0, grey); box(13, 5.2, 13, 0, 2.6, 0, dark); box(60, 2, 60, 0, 1, 0, grey);
    const tx = -17, tz = 8, s = 3.4; for (const a of [-s, s]) for (const b of [-s, s]) bar([tx + a, 5, tz + b], [tx + a, 74, tz + b], .32, steel);
    for (let y = 5; y < 74; y += 5.75) { const c = [[-s, -s], [s, -s], [s, s], [-s, s]]; c.forEach((p, i) => { const q = c[(i + 1) % 4]; bar([tx + p[0], y, tz + p[1]], [tx + q[0], y, tz + q[1]], .16, steel); bar([tx + p[0], y, tz + p[1]], [tx + q[0], y + 5.75, tz + q[1]], .13, steel); }); }
    this.arms = [22, 40, 54].map(y => { const a = new THREE.Group(); a.position.set(tx + s, y, tz - s); const o = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.4, 1.6), steel); o.position.x = 5.3; a.add(o); a.rotation.y = .3; P.add(a); return a; });
    bar([tx, 74, tz], [tx, 92, tz], .22, white);
    for (const [x, z] of [[62, 48], [-66, 52], [6, 84]]) { bar([x, 0, z], [x, 88, z], .5, white); bar([x, 88, z], [x, 100, z], .15, dark); }
    const tank = new THREE.Mesh(new THREE.SphereGeometry(8, 32, 20), white); tank.position.set(118, 13, 66); P.add(tank); for (let i = 0; i < 6; i++) bar([118 + 6 * Math.cos(i * 1.047), 0, 66 + 6 * Math.sin(i * 1.047)], [118 + 6 * Math.cos(i * 1.047), 11, 66 + 6 * Math.sin(i * 1.047)], .4, dark);
    box(70, 14, 30, -260, 7, 260, white); box(26, 34, 26, -310, 17, 280, white); box(46, 9, 24, 210, 4.5, 330, grey);
    const lamp = new THREE.SpriteMaterial({ map: this.glowTex, color: 0xffd9a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }); for (const [x, y, z] of [[tx, 30, tz - 4], [tx, 52, tz - 4], [tx, 73, tz - 4], [24, 7, 24], [-24, 7, -24], [24, 7, -24]]) { const l = new THREE.Sprite(lamp); l.position.set(x, y, z); l.scale.setScalar(9); P.add(l); }
    const puff = texOf(canvas2d(128, 128, (g) => { for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46) * 36, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, q = g.createRadialGradient(x, y, 0, x, y, 24); q.addColorStop(0, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } }), true);
    const cumulus = [1, 2, 3].map(k => texOf(canvas2d(256, 128, g => { let q = k * 77; const R = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) { const u = R(), x = 34 + u * 188, top = Math.sin(u * Math.PI) * (30 + 26 * Math.sin(u * 9 + k)), y = 92 - R() * Math.max(4, top), w = 12 + R() * 17, l = 205 + 50 * (92 - y) / 60, c = g.createRadialGradient(x, y, 0, x, y, w); c.addColorStop(0, `rgba(${l},${l},${l + 4},.3)`); c.addColorStop(1, `rgba(${l},${l},${l + 4},0)`); g.fillStyle = c; g.fillRect(0, 0, 256, 128); } }), true));
    let seed = 3; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    this.clouds = Array.from({ length: 90 }, (_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: cumulus[i % 3], color: 0xf6efe6, transparent: true, depthWrite: false, opacity: .75, toneMapped: false })), near = i < 26, a = rnd() * 6.283, r = near ? 300 + rnd() * 2600 : 9000 + rnd() * 42000; m.position.set(Math.cos(a) * r, 3400 + rnd() * 2600, Math.sin(a) * r); const k = near ? 900 + rnd() * 1600 : 3500 + rnd() * 6500; m.scale.set(k * (2.2 + rnd()), k * .5, 1); G.add(m); return m; });
    this.smoke = Array.from({ length: 70 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0, rotation: rnd() * 6, toneMapped: false })); m.userData = { a: rnd() * 6.283, v: 14 + rnd() * 30, d: rnd() * 5, up: rnd() }; P.add(m); return m; });
  }
  buildCabin() {
    const g = this.frame = new THREE.Group(), metal = this.mat(0x59616c, .6, .15), edge = this.mat(0x22262c, .8, .1), acc = this.mat(0xe8501f, .5, .1);
    const beam = (a, b, w, d, m) => { const v = b.clone().sub(a), o = new THREE.Mesh(new THREE.BoxGeometry(w, v.length() + w * .6, d), m), mid = a.clone().addScaledVector(v, .5), y = v.clone().normalize(), z = mid.clone().normalize(), x = y.clone().cross(z).normalize(); z.crossVectors(x, y); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); o.position.copy(mid); g.add(o); };
    const ring = (yaw, up, dn, z) => [[-.52, up], [.52, up], [1, .34], [1, -.4], [.6, dn], [-.6, dn], [-1, -.4], [-1, .34]].map(([x, y]) => V3(x * yaw, Math.abs(y) < .5 ? y * up * 1.4 : y, z));
    const A = ring(1.14, .72, -.6, -1.25), B = ring(1.95, 1.25, -1.1, -.35), Cc = ring(1.95, 1.25, -1.1, .9), D = ring(1.0, .7, -.7, 1.7);
    [A, B, Cc, D].forEach((R, k) => R.forEach((p, i) => { const q = R[(i + 1) % 8]; beam(p, q, k === 0 ? .085 : .1, .1, metal); beam(p.clone().multiplyScalar(.985), q.clone().multiplyScalar(.985), .028, .1, edge); }));
    for (let i = 0; i < 8; i++) { beam(A[i], B[i], .075, .09, metal); beam(B[i], Cc[i], .09, .09, metal); beam(Cc[i], D[i], .08, .09, metal); }
    const plate = (pts, m) => { const geo = new THREE.BufferGeometry().setFromPoints([pts[0], pts[1], pts[2], pts[0], pts[2], pts[3]]); geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, m)); };
    const floor = this.mat(0x1c1f24, .9, .1, { side: THREE.DoubleSide }); plate([A[4], A[5], B[5], B[4]], floor); plate([B[4], B[5], Cc[5], Cc[4]], floor); plate([Cc[4], Cc[5], D[5], D[4]], floor);
    this.buildDash(g, beam, A, B, metal, edge, acc);
    this.cabin.add(g); this.cabKey = new THREE.DirectionalLight(0xffe8cf, 1.6); this.cabKey.position.copy(SUN_DIR); this.cabFill = new THREE.HemisphereLight(0xa9bcda, 0x8a5a3c, 1.5); this.cabin.add(this.cabKey, this.cabFill);
  }

  buildDash(g, beam, A, B, metal, edge, acc) {
    const put3 = (geo, m, x, y, z, aim = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (aim) o.lookAt(0, 0, 0); g.add(o); return o; };
    const shell = this.mat(0x4a515b, .7, .1), face = this.mat(0x1a1d22, .8, .1), soft = this.mat(0x2a2521, .95, 0), glow = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
    /* hood, sloping desk and side wings */
    const prof = new THREE.Shape(); [[-1.3, -.47], [-1.2, -.365], [-1.13, -.36], [-1.1, -.385], [-.72, -.66], [-.7, -.95], [-1.3, -.95]].forEach(([z, y], i) => prof[i ? 'lineTo' : 'moveTo'](z, y));
    const desk = new THREE.ExtrudeGeometry(prof, { depth: 2.1, bevelEnabled: false }); desk.translate(0, 0, -1.05); desk.rotateY(-Math.PI / 2); desk.computeVertexNormals(); const D = new THREE.Mesh(desk, shell); D.scale.x = 1; g.add(D);
    for (const s of [-1, 1]) { beam(V3(s * 1.05, -.36, -1.14), V3(s * 1.5, -.42, -.55), .1, .05, shell); beam(V3(s * 1.05, -.37, -1.12), V3(s * -.0, -.355, -1.17), .045, .05, soft); }
    beam(V3(-1.05, -.378, -1.095), V3(1.05, -.378, -1.095), .007, .01, glow(0xff7a45));
    const on = (x, t, lift = .006) => V3(x, -.385 - .275 * t, -1.1 + .38 * t).add(V3(0, .81 * lift, .586 * lift)), tilt = -Math.atan2(.38, .275);
    const flat = (geo, m, x, t, lift) => { const o = new THREE.Mesh(geo, m); o.position.copy(on(x, t, lift)); o.rotation.x = tilt + .0; g.add(o); return o; };
    this.screens = [-.85, -.51, .51, .85].map((x, i) => { flat(new THREE.PlaneGeometry(.318, .205), face, x, .235, .004); const c = canvas2d(384, 240, () => { }), t = texOf(c, true); flat(new THREE.PlaneGeometry(.3, .188), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), x, .235, .008); return { c, t, g: c.getContext('2d') }; });
    const cols = [0xff6a35, 0x7fd6a0, 0xffd27a, 0x8fb8ff, 0xdfe3e8]; this.leds = [];
    for (let i = 0; i < 12; i++) { const m = glow(cols[(i * 3) % 5]); flat(new THREE.BoxGeometry(.018, .012, .008), m, -.09 + (i % 6) * .036, .07 + .08 * Math.floor(i / 6), .008); this.leds.push(m); }
    for (let i = 0; i < 26; i++) { const x = -.95 + i * .076; flat(new THREE.BoxGeometry(.03, .018, .012), i % 7 === 3 ? acc : metal, x, .8, .01); }
    flat(new THREE.BoxGeometry(.055, .2, .004), face, 0, .55, .004); this.lever = new THREE.Group(); const st = new THREE.Mesh(new THREE.BoxGeometry(.014, .014, .075), metal), kn = new THREE.Mesh(new THREE.BoxGeometry(.075, .024, .03), acc); st.position.z = .035; kn.position.z = .08; this.lever.add(st, kn); this.lever.rotation.x = tilt; this.leverAt = on; g.add(this.lever);
    /* bolts, grab handles and light strips on the window frame */
    const bolt = new THREE.CylinderGeometry(.011, .011, .012, 6); bolt.rotateX(Math.PI / 2); const N = A.length; A.forEach((p, i) => { const q = A[(i + 1) % N]; for (const k of [.12, .37, .63, .88]) { const v = p.clone().lerp(q, k).multiplyScalar(.94); put3(bolt, metal, v.x, v.y, v.z); } });
    A.forEach((p, i) => { const v = p.clone().multiplyScalar(.95); put3(new THREE.CylinderGeometry(.062, .07, .03, 8).rotateX(Math.PI / 2), metal, v.x, v.y, v.z); });
    for (const i of [2, 7]) { const p = A[i], q = B[i], a = p.clone().lerp(q, .25).multiplyScalar(.9), b = p.clone().lerp(q, .7).multiplyScalar(.9); beam(a, b, .022, .022, acc); beam(a, p.clone().lerp(q, .25), .016, .016, edge); beam(b, p.clone().lerp(q, .7), .016, .016, edge); }
    this.strip = glow(0xffc79a); beam(A[0].clone().multiplyScalar(.955), A[1].clone().multiplyScalar(.955), .008, .008, this.strip);
    /* overhead switch panel */
    for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) put3(new THREE.BoxGeometry(.022, .034, .02), j && i % 5 === 1 ? acc : metal, -.42 + i * .065, .8 + j * .07, -1.12 + j * .05);
    const warm = new THREE.PointLight(0xffa066, .5, 2.4, 1.6), cool = new THREE.PointLight(0x9cc4ff, .45, 2.6, 1.6); warm.position.set(0, .45, -.7); cool.position.set(0, -.25, -.75); g.add(warm, cool);
  }
  drawScreens(sim) {
    const next = sim.next(), b = sim.beta, g = sim.gamma, S = this.screens, font = (k, n, w = 500) => { k.font = `${w} ${n}px Barlow,sans-serif`; };
    const begin = (s, title) => { const k = s.g; k.fillStyle = '#071015'; k.fillRect(0, 0, 384, 240); font(k, 25); k.textAlign = 'left'; k.fillStyle = '#8fa9b5'; k.fillText(title, 18, 34); return k; };
    { const k = begin(S[0], 'Speed'); k.lineWidth = 20; k.lineCap = 'butt'; k.strokeStyle = '#1c3039'; k.beginPath(); k.arc(192, 196, 128, Math.PI, 2 * Math.PI); k.stroke(); k.strokeStyle = '#ff7a45'; k.beginPath(); k.arc(192, 196, 128, Math.PI, Math.PI * (1 + Math.max(.004, sim.mode === 'fly' ? sim.x : throttleFor(sim.v)))); k.stroke(); k.textAlign = 'center'; k.fillStyle = '#f1efe8'; font(k, 54, 600); k.fillText(b < .001 ? sig(sim.v) : fmtPct(b).slice(0, 7), 192, 186); font(k, 25); k.fillStyle = '#8fa9b5'; k.fillText(b < .001 ? 'km/s' : '% light speed', 192, 222); }
    { const k = begin(S[1], 'Clocks'); const dial = (x, a, c, n) => { k.strokeStyle = c; k.lineWidth = 6; k.beginPath(); k.arc(x, 122, 58, 0, 7); k.stroke(); k.lineWidth = 7; k.lineCap = 'round'; k.beginPath(); k.moveTo(x, 122); k.lineTo(x + 44 * Math.sin(a), 122 - 44 * Math.cos(a)); k.stroke(); k.textAlign = 'center'; k.fillStyle = '#d5dde1'; font(k, 26); k.fillText(n, x, 218); }; dial(104, this.handE || 0, '#5ca0ff', 'Earth'); dial(280, this.handS || 0, '#ff7a45', 'Ship'); }
    { const k = begin(S[2], 'Distance ahead'), d = next ? Math.abs(next.pos - sim.s) : 0; for (const [y, w, c, n] of [[66, 1, '#5ca0ff', 'From Earth'], [148, 1 / g, '#ff7a45', 'On board']]) { font(k, 24); k.textAlign = 'left'; k.fillStyle = '#d5dde1'; k.fillText(n, 18, y + 16); k.textAlign = 'right'; k.fillText(g < 1.001 || w === 1 ? '100%' : nf(w * 100, 1) + '%', 366, y + 16); k.fillStyle = '#1c3039'; k.fillRect(18, y + 28, 348, 22); k.fillStyle = c; k.fillRect(18, y + 28, Math.max(3, 348 * w), 22); } }
    { const k = begin(S[3], next ? next.name : 'No target'), d = next ? Math.abs(next.pos - sim.s) : 0; k.strokeStyle = '#1f3b46'; k.lineWidth = 3; for (const r of [28, 56, 84]) { k.beginPath(); k.arc(192, 140, r, 0, 7); k.stroke(); } k.beginPath(); k.moveTo(92, 140); k.lineTo(292, 140); k.moveTo(192, 48); k.lineTo(192, 232); k.stroke(); if (next) { const u = clamp(Math.log10(1 + d / next.show) / 7, .05, 1), a = next.side || 0; k.fillStyle = '#ff7a45'; k.beginPath(); k.arc(192 + Math.cos(a) * 84 * (1 - u), 140 - Math.sin(a) * 84 * (1 - u), 10 + 14 * (1 - u), 0, 7); k.fill(); } }
    S.forEach(s => { s.t.needsUpdate = true; }); this.leds.forEach((m, i) => m.color.setHex([0xff6a35, 0x7fd6a0, 0xffd27a, 0x8fb8ff, 0xdfe3e8][(i * 3) % 5]).multiplyScalar(!calm && Math.sin(this.time * (.5 + i * .13) + i * 2) > .55 ? 1 : .28));
  }

  /* ---- place every object for one observer ---- */
  tintOf(d, floor = .3) {
    if (d <= 1) { const k = Math.max(floor, Math.pow(d, .7)); return V3(k, k * Math.pow(Math.max(d, .12), .75), k * Math.pow(Math.max(d, .1), 1.5)); }
    const k = Math.min(1.7, Math.pow(d, .35)); return V3(k * Math.pow(d, -.6), k * Math.pow(d, -.2), k);
  }
  bend(d, beta, dir) {                                                   /* aberration of one direction */
    const mu = -d.z * dir, g = gammaOf(beta), dop = g * (1 + beta * mu), m2 = (mu + beta) / (1 + beta * mu), sl = Math.hypot(d.x, d.y), k = sl > 1e-12 ? Math.sqrt(Math.max(0, 1 - m2 * m2)) / sl : 0;
    return { dir: V3(d.x * k, d.y * k, -m2 * dir), dop };
  }
  place(s, beta, dir, opt) {
    this.skyU.vel.value.set(0, 0, -dir); this.skyU.beta.value = beta;
    for (const b of this.all) {
      const x = b.fixed ? b.fixed.x : b.lx, y = b.fixed ? b.fixed.y : b.ly, z = b.fixed ? b.fixed.z + s : -(b.pos - s), D = Math.hypot(x, y, z), size = opt.enlarge ? (b.show || b.R) : b.R;
      let al = Math.asin(Math.min(size / D, .999999)); if (b.emph > .001 && opt.enlarge) al = Math.hypot(al, .0075 * b.emph);
      const q = this.bend(V3(x / D, y / D, z / D), beta, dir); al = Math.min(2 * Math.atan(Math.tan(al / 2) / q.dop), 1.55);
      const far = 50 * Math.log2(1 + D), r = far * Math.sin(al), hide = opt.fromEarth && (b.i === 0 || b.craft || b === SUN);
      b.g.visible = !hide && al > 1e-5; b.g.position.copy(q.dir).multiplyScalar(far); b.g.scale.setScalar(r); b.view = q.dir; b.ang = al; b.D = D;
      const tint = beta > .003 ? this.tintOf(q.dop) : this.white;
      if (b.u) b.u.tint.value.copy(tint);
      if (b.u && b.u.sun) { b.u.cen.value.copy(b.g.position); b.u.rad.value = r; const p = b.parent && b.parent.star ? V3(b.parent.lx - x, b.parent.ly - y, -(b.parent.pos - s) - z) : V3(SUN.fixed.x - x, SUN.fixed.y - y, SUN.fixed.z + s - z); b.u.sun.value.copy(p.normalize()); }
      if (b.glow) { const near = b === SUN ? .34 * Math.pow(clamp(AU / D, 1e-6, 4), .33) : .16 * Math.pow(clamp(4e6 / D, 1e-9, 3), .12) * b.emph; b.glow.visible = !hide && near > .002; b.glow.position.copy(q.dir).multiplyScalar(far * .998); b.glow.scale.setScalar(far * 2 * Math.max(near / Math.max(q.dop, .4), Math.sin(al) * 2.6)); b.glow.material.color.setRGB(b.hot[0] * tint.x, b.hot[1] * tint.y, b.hot[2] * tint.z); }
    }
    this.spaceLight.position.copy(SUN_DIR).multiplyScalar(10);
  }
  animate(sim, dt, opt) {
    this.time += dt; const next = sim.next();
    for (const b of this.all) {
      if (b === next && b.spin && b.ball && b.emph < .02) b.ball.rotation.y = b.turn;
      b.emph += ((b === next || (b.parent && b.parent === next && b.star) ? 1 : 0) - b.emph) * Math.min(1, dt * 2.5);
      if (!calm && b.spin) { if (b.ball) b.ball.rotation.y += b.spin * dt * 1.5; else b.model.rotation.y += b.spin * dt; } if (b.star) b.u.time.value = this.time;
    }
    byId.earth.u.spin.value = this.time * .0004;
    { const c = sim.nearest().body, f = c.i && Math.abs(sim.s - c.pos) < 40 * c.show ? c : next, w = f && f.lx ? -Math.sign(f.lx) * sim.dir : 1; this.side = this.side === undefined ? w : this.side + (w - this.side) * Math.min(1, dt * .9); }
    const h = Math.max(0, sim.s) * 1000, burn = sim.mode === 'launch' ? 1 : sim.v > 0 ? .5 + .5 * sim.x : 0, power = sim.ignite || burn;
    this.airU.alt.value = h; this.plumeU.time.value = this.time; this.plumeU.power.value = Math.min(1, power * 1.2);
    this.plume.visible = this.flare.visible = power > .01; this.hot.color.setRGB(.15 + power, .12 + .72 * power, .1 + .5 * power); const flick = calm ? 1 : 1 + .06 * Math.sin(this.time * 41) + .04 * Math.sin(this.time * 67);
    this.plume.children.forEach(p => p.scale.set(1 + .2 * power, 1 + .2 * power, (10 + 44 * power) * flick)); this.flare.scale.setScalar((18 + 26 * power) * flick);
    this.head += ((sim.dir > 0 ? 0 : Math.PI) - this.head) * Math.min(1, dt * (calm ? 60 : 2.4));
    this.ground.visible = h < 9e4; this.air.visible = h < 1.6e5; this.ground.position.z = 28.5 + h + (0); this.pad.visible = h < 6000;
    const fade = 1 - smooth(4e4, 8e4, h); this.clouds.forEach(c => { c.material.opacity = .72 * fade; });
    const st = sim.mode === 'launch' ? sim.lt : -1; this.arms.forEach((a, i) => { a.rotation.y = .3 + (sim.ignite || st >= 0 ? 1.1 * smooth(0, 1, st < 0 ? sim.ignite * .6 : 1) : 0) * (1 + .1 * i); });
    this.smoke.forEach(m => { const u = m.userData, t = (sim.ignite ? sim.ignite * 1.6 : 0) + (st > 0 ? st + 1.6 : 0) - u.d; if (t <= 0 || h > 5000) { m.material.opacity = 0; return; } const r = 9 + u.v * Math.pow(t, .72); m.position.set(Math.cos(u.a) * r, 6 + u.up * 9 * Math.sqrt(t) + t, Math.sin(u.a) * r); m.scale.setScalar(16 + 13 * Math.pow(t, .8)); m.material.opacity = .9 * Math.min(1, t * 2) * (1 - smooth(9, 17, t)); });
    this.camU += ((sim.mode === 'pad' || sim.mode === 'launch' ? 0 : 1) - this.camU) * Math.min(1, dt * 1.3); this.shift += ((sim.mode === 'pad' && !sim.ignite ? 1 : 0) - this.shift) * Math.min(1, dt * 1.6);
    const flash = calm ? .4 : Math.pow(Math.max(0, Math.cos(this.time * Math.PI * 2)), 24); this.flash = flash;
  }
  look(pos, target, up) { return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(pos, target, up)); }
  shipCamera(look, chase, aspect, sim) {
    const yaw = look.yaw, pitch = look.pitch, qIn = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, this.head + yaw, 0, 'YXZ')), cam = this.camL;
    const wide = aspect < 1.1 ? 2 * Math.atan(Math.tan(rad(28)) / Math.max(aspect, .45) * 1.02) * 180 / Math.PI : 58; cam.fov = clamp(wide, 50, 84);
    /* outside, on the pad: camera stands near the ground with the sky as "up" */
    const a0 = Math.atan2(-130, 70) - yaw, e0 = clamp(-.075 - pitch * .7, -.13 + Math.min(1, sim.s) * -.5, 1.2), d0 = 148 * look.zoom * (aspect < 1 ? 1.12 : 1);
    const p0 = V3(Math.cos(a0) * Math.cos(e0) * d0, Math.sin(a0) * Math.cos(e0) * d0, -Math.sin(e0) * d0), f0 = p0.clone().negate().normalize(), right = f0.clone().cross(V3(0, 0, -1)).normalize();
    const t0 = right.clone().multiplyScalar(-34 * this.shift * (aspect > 1.1 ? 1 : 0)).add(V3(0, 0, -7 + (aspect > 1.1 ? 0 : 16) * this.shift)), q0 = this.look(p0, t0, V3(0, 0, -1));
    const sd = this.side || 0, az = this.head + .42 * sd + yaw, el = clamp(.2 - pitch, -1.35, 1.35), d1 = 118 * look.zoom * (aspect < 1 ? 1.25 : 1), p1 = V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d1), f1 = p1.clone().negate().normalize(), r1 = f1.clone().cross(V3(0, 1, 0)).normalize();
    const t1 = r1.multiplyScalar(aspect > 1.1 ? 14 * sd : 0).add(V3(0, 12, 0)), q1 = this.look(p1, t1, V3(0, 1, 0)), u = smooth(0, 1, this.camU);
    const pO = p0.clone().lerp(p1, u), qO = q0.clone().slerp(q1, u), k = smooth(0, 1, chase);
    cam.position.copy(pO).multiplyScalar(k); cam.quaternion.copy(qIn).slerp(qO, k);
    const shake = calm || k > .5 ? 0 : (sim.ignite ? .3 * sim.ignite : sim.mode === 'launch' ? (1 - smooth(4, 20, sim.lt)) : 0) * .0045; if (shake) cam.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(shake * Math.sin(this.time * 47), shake * Math.sin(this.time * 39 + 1), shake * Math.sin(this.time * 31))));
    cam.near = .5; cam.far = 3e5;
  }
  view(rect, H) { const { x, y, w, h } = rect; this.r.setViewport(x, H - y - h, w, h); this.r.setScissor(x, H - y - h, w, h); this.r.setScissorTest(true); this.r.clear(); }
  sync(cam, src, aspect) { cam.fov = src.fov; cam.aspect = aspect; cam.quaternion.copy(src.quaternion); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
  lights(t, k = 1) { this.key.color.setRGB(1 * t.x, .87 * t.y, .74 * t.z); this.key.intensity = 3.4 * k; this.fill.color.setRGB(.7 * t.x, .8 * t.y, .95 * t.z); this.fill.groundColor.setRGB(.32 * t.x, .27 * t.y, .23 * t.z); this.fill.intensity = k; this.rim.color.setRGB(.6 * t.x, .72 * t.y, 1 * t.z); this.plumeU.tint.value.copy(t); this.flare.material.color.setRGB(1 * t.x, .6 * t.y, .35 * t.z); this.beacon.material.color.setRGB(t.x, t.y, t.z); }
  drawShipPane(rect, H, sim, look, chase, opt) {
    if (rect.w < 2 || rect.h < 2) return; const a = rect.w / rect.h, beta = opt.relativity ? sim.beta : 0;
    this.shipCamera(look, chase, a, sim); this.sync(this.camL, this.camL, a); this.sync(this.cam, this.camL, a); this.sync(this.camC, this.camL, a);
    this.view(rect, H); this.starU.gain.value = this.skyU.gain.value = smooth(12, 75, sim.s); this.place(sim.s, beta, sim.dir, { enlarge: opt.enlarge }); this.r.render(this.space, this.cam);
    this.r.clearDepth(); const out = chase > .22; this.ship.visible = out; this.ship.scale.setScalar(1); this.ship.position.set(0, 0, 0); this.ship.rotation.set(0, this.head, 0); this.beacon.material.opacity = this.flash * (sim.mode === 'pad' ? 0 : 1); this.lights(this.white);
    this.r.render(this.local, this.camL);
    if (chase < .05) { this.handE = (this.handE || 0) + (opt.dt || 0) * 1.6; this.handS = (this.handS || 0) + (opt.dt || 0) * 1.6 / sim.gamma; if ((this.scr = (this.scr || 0) + 1) % 4 === 1) this.drawScreens(sim); this.lever.position.copy(this.leverAt(0, .9 - .62 * sim.xt, .004)); this.r.clearDepth(); this.frame.rotation.y = this.head; this.frame.position.y = 0; this.cabKey.intensity = 1.7; this.r.render(this.cabin, this.camC); }
  }
  /* Earth: a camera on the ground during launch, then a telescope that follows the ship. */
  drawEarthPane(rect, H, sim, seen, opt) {
    if (rect.w < 2 || rect.h < 2) return; const a = rect.w / rect.h, h = Math.max(0, sim.s) * 1000, tele = h > 6.5e4 || sim.mode === 'fly' || sim.mode === 'park', cam = this.camL;
    const g = this.ground.visible, r = this.air.visible; this.ship.visible = true; this.ship.rotation.set(0, sim.hist.length && seen.b < 0 ? Math.PI : 0, 0);
    if (!tele) {
      cam.position.set(-420, -640, 28.5 + h - 7); const dist = cam.position.length(); cam.quaternion.copy(this.look(cam.position, V3(0, 0, sim.mode === 'pad' ? 6 : 10), V3(0, 0, -1)));
      cam.fov = clamp(2 * Math.atan((64 + dist * .012) / dist) * 180 / Math.PI / Math.min(1, a * 1.1), .15, 70); cam.near = Math.max(.5, dist * .01); cam.far = 3e5 + dist; this.lights(this.white);
    } else {
      this.ground.visible = this.air.visible = false; const k = 1 / (1 + .05 * Math.log2(1 + seen.s / 200)), d = 175 / k; cam.position.copy(V3(.52, .3, 1).normalize().multiplyScalar(d)); if (seen.b < 0) cam.position.set(cam.position.x, cam.position.y, cam.position.z);
      cam.quaternion.copy(this.look(cam.position, V3(0, 0, 4), V3(0, 1, 0))); cam.fov = 34 / Math.min(1, a); cam.near = 1; cam.far = 3000; const dim = clamp(1 - .02 * Math.log10(1 + seen.s / 1000), .6, 1); this.lights(this.tintOf(seen.doppler, .34).multiplyScalar(dim));
    }
    this.view(rect, H); this.sync(cam, cam, a); this.cam.position.set(0, 0, 0);
    if (tele) { this.cam.fov = 3.4 / Math.min(1, a); this.cam.quaternion.identity(); this.cam.aspect = a; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); } else this.sync(this.cam, cam, a);
    this.starU.gain.value = tele ? 1.3 : smooth(12, 75, sim.s); this.skyU.gain.value = tele ? .5 : this.starU.gain.value; this.place(0, 0, 1, { enlarge: false, fromEarth: true }); this.showField(tele); this.r.render(this.space, this.cam); this.showField(false); this.r.clearDepth();
    this.earthPhase = (this.earthPhase || 0) + (opt.dt || 0) * clamp(seen.doppler, 0, 4); this.beacon.material.opacity = calm ? .5 : Math.pow(Math.max(0, Math.cos(this.earthPhase * Math.PI * 2)), 24); const p = this.plume.visible, f = this.flare.visible; if (tele) this.plume.visible = this.flare.visible = Math.abs(seen.b) > 0;
    this.r.render(this.local, cam); this.plume.visible = p; this.flare.visible = f; this.ground.visible = g; this.air.visible = r; this.tele = tele;
  }
  resize(w, h) { this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.starU.px.value = this.dpr; }
  portrait(b) {                                                           /* small picture for the info card */
    const N = 224, rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 50), L = new THREE.DirectionalLight(0xffffff, 4); L.position.set(-3, 2, 3); sc.add(L, new THREE.AmbientLight(0xffffff, .5));
    const g = b.g, keep = [g.position.clone(), g.scale.clone(), g.visible]; g.visible = true; g.position.set(0, 0, -5.4); g.scale.setScalar(b.id === 'saturn' ? .5 : .95); if (b.u) { b.u.tint.value.set(1, 1, 1); if (b.u.sun) { b.u.sun.value.set(-.55, .35, .76); b.u.cen.value.copy(g.position); b.u.rad.value = g.scale.x; } }
    sc.add(g); this.r.setScissorTest(false); this.r.setRenderTarget(rt); this.r.setClearColor(0, 0); this.r.clear(); this.r.render(sc, cam); const px = new Uint8Array(N * N * 4); this.r.readRenderTargetPixels(rt, 0, 0, N, N, px); this.r.setRenderTarget(null); this.r.setClearColor(0x030406, 1); rt.dispose();
    this.space.add(g); g.position.copy(keep[0]); g.scale.copy(keep[1]); g.visible = keep[2];
    return canvas2d(N, N, c => { const im = c.createImageData(N, N); for (let y = 0; y < N; y++)for (let x = 0; x < N; x++) { const i = ((N - 1 - y) * N + x) * 4, j = (y * N + x) * 4; for (let k = 0; k < 3; k++) im.data[j + k] = b.craft ? 255 * Math.pow(px[i + k] / 255, .4545) : px[i + k]; im.data[j + 3] = Math.max(px[i + 3], 0); } c.putImageData(im, 0, 0); });
  }
}
