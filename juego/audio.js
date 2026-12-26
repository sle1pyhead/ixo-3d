// Sonido: música por capas (base, ritmo y melodía sincronizadas), ambientes y efectos. Todo va incluido en musica/.
const Sound = (() => {
  let ac, master, mus, musF, duckG, sfx, amb, ambF, mv = 1, fv = 1, avv = 1, want = null, cur = null, rate = 32000, wetN = false, menuN = false, duckT = 0;
  const raw = {}, songs = {}, loading = {}, FX = {}, AMB = {}, pend = [], now = () => ac.currentTime, to = (p, v, k) => p.setTargetAtTime(v, now(), k);
  const st = { mov: 0, pel: 0, cal: 0, fase: 0 }, mix = {}, last = {};
  const bin = b => { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
  const decode = (b, r) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, r).decodeAudioData(bin(b));

  // ---- Música ----
  // Cada tema se carga la primera vez que hace falta; en memoria solo quedan los dos últimos.
  function load(n) {
    if (songs[n]) return Promise.resolve(songs[n]); if (loading[n]) return loading[n];
    return loading[n] = new Promise((ok, no) => { raw[n] = ok; const s = document.createElement('script'); s.src = `musica/${n}.js`; s.onload = () => s.remove(); s.onerror = no; document.head.append(s); })
      .then(async q => { const o = { n, t: q.t, p: q.p, bpm: q.bpm, b: {} }; for (const k of ['base', 'ritmo', 'melodia']) o.b[k] = await decode(q[k], rate); songs[n] = o; delete loading[n]; return o; }).catch(e => { delete loading[n]; delete raw[n]; throw e; });
  }
  function forget() { for (const n in songs) if (n !== want && (!cur || cur.n !== n)) delete songs[n]; }
  function levels(k = .5) { // cuánto suena cada capa según lo que ocurre
    if (!cur) return; const jefe = cur.jefe, p = st.pel, v = jefe ? [1, p ? 1 : .25, p ? .75 + st.fase * .14 : .12] : [st.cal ? .7 : .95, p ? 1.35 : st.cal ? .12 : .3 + st.mov * .6, p ? .9 : st.cal ? .55 : .85 + st.mov * .15];
    ['base', 'ritmo', 'melodia'].forEach((c, i) => to(cur.g[c].gain, v[i], k));
  }
  function swap(o) { // el tema nuevo entra mientras el anterior se apaga
    const t = now() + .05, fade = o.n.startsWith('jefe') || /mist|dry/.test(o.n) ? .35 : 1; if (cur) { const c = cur; to(c.out.gain, 0, fade * .8); c.src.forEach(s => s.stop(t + fade * 5)); setTimeout(() => { c.out.disconnect(); forget(); }, fade * 5200 + 200); }
    const out = ac.createGain(); out.gain.value = 0; out.connect(musF); cur = { n: o.n, out, g: {}, src: [], jefe: /^jefe|mist|dry/.test(o.n) };
    for (const k in o.b) { const s = ac.createBufferSource(), g = cur.g[k] = ac.createGain(); s.buffer = o.b[k]; s.loop = true; s.loopStart = o.p; s.loopEnd = o.p + o.t; g.gain.value = k === 'base' ? .9 : 0; s.connect(g).connect(out); s.start(t, o.p); cur.src.push(s); } to(out.gain, 1, fade); levels(1);
  }
  function music(n) { if (n) want = n; if (!ac || !mv || !want || (cur && cur.n === want)) return; const q = want; load(q).then(o => { if (want === q && mv && (!cur || cur.n !== q)) swap(o); }).catch(() => {}); }
  function silence() { if (!cur) return; cur.src.forEach(s => s.stop()); cur.out.disconnect(); cur = null; }
  const tone = () => { if (ac) { to(musF.frequency, wetN ? 620 : menuN ? 1500 : 19000, .15); to(ambF.frequency, menuN ? 700 : 19000, .15); } };
  function duck(v, s) { to(duckG.gain, v, .06); clearTimeout(duckT); duckT = setTimeout(() => to(duckG.gain, 1, .5), s * 1000); }

  // ---- Ambientes: bucles que se mezclan según el lugar ----
  function ambient(m) { // {pajaros: 0..1, agua: 0..1, ...}
    if (!ac) return; for (const k in AMB) { const v = (avv && m[k]) || 0, a = AMB[k]; if (v > .01 && !a.s) { a.s = ac.createBufferSource(); a.g = ac.createGain(); a.g.gain.value = 0; a.s.buffer = a.b; a.s.loop = true; a.s.loopStart = .06; a.s.loopEnd = .06 + a.t; a.s.connect(a.g).connect(amb); a.s.start(0, .06 + Math.random() * a.t); a.q = 0; } if (!a.s) continue; if (Math.abs(v - a.v) > .01 || a.v === undefined) { a.v = v; to(a.g.gain, v, k === 'planeo' ? .1 : .7); } a.q = v > .01 ? 0 : a.q + 1; if (a.q > 60) { a.s.stop(); a.g.disconnect(); a.s = null; a.v = undefined; } }
  }

  // ---- Efectos ----
  const MISMO = { check: 'stepdone', glyph: 'appear', win: 'bossdie', creak: 'pasom', crumb: 'puff', step: 0 }, GRANDE = { jade: 3, region: 3.2, bossdie: 3.8, epica: 1.6, appear: .9, stepdone: .7 }, ESCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]; let run = 0;
  function play(k, v = 1) {
    if (k in MISMO) k = MISMO[k]; const f = FX[k]; if (!ac || !fv || !f || ac.state !== 'running') return; const t = now(); if (t - (last[k] ?? -9) < .035) return;
    let r = /jade|region|bossdie|epica|appear|stepdone|heart|faint|tick/.test(k) ? 1 : .94 + Math.random() * .12; if (k === 'fly') { run = t - (last.fly ?? -9) < .6 ? Math.min(run + 1, 9) : 0; r = 2 ** (ESCALA[run] / 12); } last[k] = t;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = f.b; s.playbackRate.value = r; g.gain.value = f.g * v; s.connect(g).connect(sfx); s.start(); if (GRANDE[k]) duck(.3, GRANDE[k]);
  }
  function unpack() { while (ac && pend.length) { const [fx, am, len] = pend.shift(); for (const k in fx) decode(fx[k][0], 32000).then(b => FX[k] = { b, g: fx[k][1] }).catch(() => {}); for (const k in am) decode(am[k], 24000).then(b => AMB[k] = { b, t: len }).catch(() => {}); } }

  function start() {
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return; }
      const G = (v, d) => { const g = ac.createGain(); g.gain.value = v; g.connect(d); return g; }, F = d => { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 19000; f.connect(d); return f; };
      master = ac.createDynamicsCompressor(); Object.assign(master.threshold, { value: -8 }); master.ratio.value = 6; master.attack.value = .004; master.release.value = .18; master.connect(ac.destination);
      mus = G(mv * .85, master); duckG = G(1, mus); musF = F(duckG); sfx = G(fv * .9, master); amb = G(avv * .55, ambF = F(master)); tone(); unpack(); music();
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }
  return {
    start, play, music, ambient, prepara(n) { if (ac && mv) load(n).catch(() => {}); }, pista(n, q) { if (raw[n]) { raw[n](q); delete raw[n]; } }, efectos(...a) { pend.push(a); unpack(); },
    water(v) { wetN = v; tone(); }, menu(v) { menuN = v; tone(); }, pause() { if (ac) ac.suspend(); },
    vol(m, f, a = f) { const on = !mv && m; mv = m; fv = f; avv = a; if (!ac) return; mus.gain.value = m * .85; sfx.gain.value = f * .9; amb.gain.value = a * .55; if (!m) silence(); else if (on || !cur) music(); }, quality(r) { rate = r; },
    // mov: se mueve; pel: hay peligro o prisa; cal: conversación; fase: 0 a 2, lo avanzado que va un jefe
    state(o) { let c = 0; for (const k in o) if (st[k] !== o[k]) { st[k] = o[k]; c = 1; } if (c && ac) levels(o.pel ? .25 : 1.1); },
    info: () => ({ on: ac && ac.state, want, cur: cur && cur.n, capas: cur && Object.fromEntries(Object.entries(cur.g).map(([k, g]) => [k, +g.gain.value.toFixed(2)])), fx: Object.keys(FX).length, amb: Object.keys(AMB).filter(k => AMB[k].s), mem: Object.values(songs).reduce((a, o) => a + Object.values(o.b).reduce((x, b) => x + b.length * b.numberOfChannels * 4, 0), 0) / 1e6 | 0 })
  };
})();
