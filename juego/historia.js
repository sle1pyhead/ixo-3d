// La historia: capítulos, relatos que se leen, ecos, revelaciones de Doña Tule, favores entre vecinos, criaturas, carreras de los caminos, modo foto y la crónica que lo reúne todo.
// Los textos viven en relatos.js (arte/relatos.txt). Todo sale de la partida; una partida anterior empieza con lo que ya tenía hecho.
const Historia = (() => {
  let X, save, el, L, S; const $ = i => document.getElementById(i), REG = [1, 2, 3, 4, 6, 7, 8, 9], CORRO = [10, 1, 2, 3, 4, 6, 7, 8, 9], I = Sim.INFO;
  const R = (k, ...a) => { const q = RELATOS[k]; if (!q) return k; const x = q[Idioma.i] || q[0]; return a.length ? x.replace(/\{(\d)\}/g, (_, i) => a[i]) : x; };
  const jefe = r => r === 10 ? 'Neblina' : r === 5 ? 'Bochorno' : Sim.GUARD.find(g => g[0] === r)[1], hecho = r => r === 10 ? !!save.mid : r === 5 ? !!save.end : X.have(r, 7), quien = r => vec[r].who, nGem = () => X.gemas().filter(Boolean).length;
  let vec = {}, N = [], BE = [], BA = {}, tule, amigo, corro, fies = [];
  function init(c) {
    X = c; ({ save, el, L } = c); S = c.state; const vieja = c.count() > 0 || save.vis.length > 0; if (save.pro === undefined) save.pro = vieja ? 1 : 0;
    if (!save.abi) save.abi = save.vis.filter(i => REG.includes(i)); if (!save.cap) save.cap = [...REG, 10, 5].filter(hecho).concat(vieja ? [0] : []); for (const k of ['doc', 'leg', 'nov', 'fos']) if (!save[k]) save[k] = []; for (const k of ['fav', 'tul', 'tuv']) if (save[k] === undefined) save[k] = 0; for (const k of ['esj', 'aut']) if (save[k] === undefined) save[k] = 1; if (!save.esv) save.esv = vieja ? [...REG, 10].filter(hecho).map(r => 'j' + r).concat(save.end ? ['por', 'epi'] : [], save.nov.length >= 8 ? [] : []) : []; if (!save.ret) save.ret = {};
    try { fotos = JSON.parse(localStorage.getItem('ixo3d-album')) || []; } catch (e) { fotos = []; }
    for (const e of X.land().w.ents) { if (e.k === 'vecino') vec[e.reg] = e; else if (e.k === 'npc') tule = e; else if (/^(nota|eco)$/.test(e.k)) N.push(e); else if (e.k === 'bestia') BE.push(e); else if (e.k === 'baliza') (BA[e.reg] = BA[e.reg] || [])[e.i] = e; else if (e.k === 'amigo') amigo = e; else if (e.k === 'corro') corro = e; else if (e.k === 'fiesta') fies.push(e); }
    botones(); sincro();
  }
  // El mundo enseña lo que ha pasado: farolillos en los pueblos salvados, piedras encendidas en el corro y Bochorno en el patio
  function sincro() { for (const e of N) { e.ya = save.doc.includes(e.doc); e.nov = save.nov.includes(e.reg); } for (const e of fies) e.on = +hecho(e.reg); amigo.on = +!!save.end; let v = save.nov.length >= 8 ? 1 : 0; CORRO.forEach((r, i) => { if (i && hecho(r)) v |= 1 << i; }); corro.v = v; for (const r of REG) Mod.yo.ok[r] = hecho(r); tule.q = save.tul < nGem() ? 1 : 0; }
  const encendidas = () => { let n = 0; for (let i = 0; i < 9; i++) n += corro.v >> i & 1; return n; };

  // ---- Frases al pie: jefes y capítulos. No paran el juego ----
  let sT = 0; function frase(a, b, n = 330) { const q = $('frase'); q.children[0].textContent = a; q.children[1].textContent = b; q.hidden = false; q.className = ''; void q.offsetWidth; q.className = 'v'; sT = n; }
  const calla = () => { sT = 0; $('frase').hidden = true; };

  // ---- Páginas: leer, recordar y las escenas ----
  let re = null;
  function abre(pags, o = {}) { calla(); re = { p: pags, i: 0, t: 0, ...o }; $('relato').classList.toggle('escena', !!o.escena); document.body.classList.toggle('escena', !!o.escena); X.show('relato'); pinta(); }
  function pinta() { const q = re.p[re.i], fin = re.i === re.p.length - 1; $('relN').textContent = q.t || ''; $('relN').hidden = !q.t; $('relX').textContent = q.x; const h = document.querySelector('.hojaR'); h.style.animation = 'none'; void h.offsetWidth; h.style.animation = ''; $('relS').textContent = R(fin ? 'u.cie' : 'u.sig'); $('relF').textContent = R('u.sal'); $('relF').hidden = fin || !re.escena; $('relI').textContent = re.p.length > 1 ? `${re.i + 1}/${re.p.length}` : ''; if (q.al) q.al(); re.t = 0; if (q.c) { const d = $('telon'); Cine.pasa(q.c, q.x, { visto: nGem() >= 8 || !!save.end, quieto: save.mvr, poco: save.des2 || window.IXO_PATATA }); d.style.animation = 'none'; void d.offsetWidth; d.style.animation = ''; } $('telon').hidden = !q.c; $('relB').hidden = !q.c || !save.aut; $('relB').style.width = 0; }
  // Un paso de la escena: los planos animados avanzan solos tras el tiempo de lectura; el último de todos espera al jugador
  function tic() { if (!re) return; re.k = (re.k || 0) + 1; const q = re.p[re.i]; if (!q.c) return; Cine.tic(); if (!save.aut) return; if (Cine.t % 6 === 0) $('relB').style.width = Cine.k * 100 + '%'; if (Cine.fin && q.c !== 'fin') sigue(1); }
  const cine = (ids, t, x = i => R(i)) => ids.map((c, i) => ({ c, x: x(c), t: i ? '' : t }));
  function sigue(solo) { if (!re) return; if (solo !== 1) Sound.play('ui'); if (++re.i >= re.p.length) return cierra(); pinta(); }
  function cierra() { if (!re) return; const f = re.fin; re = null; if (Cine.escena) { Cine.cierra(); Vista.teatro(null); } document.body.classList.remove('escena'); X.show('juego'); X.store(); sincro(); if (f) f(); }
  const pV = new THREE.Vector3(), pM = new THREE.Vector3();
  function camara(cam) { if (!re || !re.escena) return; re.t++; const q = re.p[re.i], w = S().w, [x, y, z, r, h, a0 = 0] = q.f || re.f, a = a0 + (save.mvr ? 0 : re.t * .0014), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; let b = y; for (let k = .3; k <= 1; k += .1) b = Math.max(b, w.g(x + (px - x) * k, z + (pz - z) * k)); pV.set(px, Math.max(y + h, b + 1.2), pz); pM.set(x, y + (q.m ?? 1), z); if (re.i === 0 && re.t === 1 || !re.v) { re.v = pV.clone(); re.m = pM.clone(); } re.v.lerp(pV, .06); re.m.lerp(pM, .06); cam.position.copy(re.v); cam.lookAt(re.m); }
  const plano = (e, r, h, a = 0, m = 1) => [e.x, e.y, e.z, r, h, a, m];
  function prologo(f) { save.pro = 1; abre(cine(['p1', 'p2', 'p5', 'p3', 'p4', 'p6'], R('c0.t')), { escena: 1, fin: f }); }
  const visto = k => { if (!save.esv.includes(k)) save.esv.push(k); }, guarda = (r, f) => { visto('j' + r); abre(cine(['j' + r + 1, 'j' + r + 2], R('u.loq', X.nom(jefe(r)))), { escena: 1, fin: f }); }, recuerda = (a, b, f) => { const p = []; for (let i = a; i <= b; i++) p.push(...cine(['h' + i, 'q' + i], R('u.rcd', i))); abre(p, { escena: 1, fin: f }); };
  const porton = f => { visto('por'); abre(cine(['t1', 't2'], L('Portón del Tiempo')), { escena: 1, fin: f }); }, huevo = f => { visto('hue'); abre(cine(['i1', 'i2', 'i3', 'i4', 'i5'], R('i0.t')), { escena: 1, fin: f }); }, tarde = f => { visto('tar'); abre(cine(['y1', 'y2', 'y3', 'y4'], R('y0.t')), { escena: 1, fin: f }); };
  // Llegada a una región: el pueblo desde lejos y el primer saludo de su vecino, en el propio mundo
  function llega(r, f) { const e = vec[r], q = fies.find(e => e.reg === r); abre([{ t: `${R('u.cn')} · ${R(`c${r}.t`)}`, x: R(`c${r}.a`), f: [q.x, q.y - 6, q.z, 30, 13, e.a + .7, 2] }, { t: X.nom(e.who), x: R('a' + r), f: plano(e, 3.1, 1.2, e.a + .45, .72) }], { escena: 1, fin: f }); }
  function epilogo(f) { const s = S(), p = s.p, a = amigo.a; save.epi = amigo.on = 1; if (f) { p.x = amigo.x + Math.sin(a) * 3; p.z = amigo.z + Math.cos(a) * 3; p.y = s.w.g(p.x, p.z); p.a = a + Math.PI; p.vx = p.vz = 0; }
    visto('epi'); abre([...cine(['e1', 'e2', 'e3', 'e4', 'e6', 'e7', 'e8', 'e5'], R('c5.t')), { c: 'fin', t: 'Ixo 3D: Los Jades del Lago', x: R('u.cre') }], { escena: 1, fin: () => { if (f) f(); } }); }

  // ---- Lo que se lee ----
  const tit = d => { const k = d[0], r = +d.slice(1); return k === 'v' ? R(d + '.n') : k === 'm' ? R('u.mu', X.nom(jefe(r))) : k === 'x' ? R('u.ec', L(I[r].name)) : k === 'd' ? R('u.ask', L(I[r].name)) : R(d + '.t'); }, cuerpo = d => d[0] === 'v' ? R(d + '.d') : d[0] === 'm' || d[0] === 'd' ? R(d) : R(d + '.x');
  function lee(d, luego) { const nuevo = !save.doc.includes(d), e = N.find(e => e.doc === d); if (nuevo) { save.doc.push(d); save.lu += 5; } Sound.play(d[0] === 'x' ? 'appear' : 'marca'); const fin = () => { if (nuevo) X.msg(d[0] === 'd' ? R('u.asn', TODO.asc.filter(q => save.doc.includes(q)).length) : R('u.nue', tit(d)), 170, 'jade'); if (luego) luego(); }; if (d[0] === 'x') abre([{ t: tit(d), x: R(d + '1') }, { x: R(d + '2') }], { escena: S().w.regs ? 1 : 0, f: plano(e, 6.5, 2, e.a + .5), fin }); else abre([{ t: tit(d), x: cuerpo(d) }], { fin }); }

  // ---- Quién responde a qué ----
  const CAD = [1, 6, 9, 4, 7, 8, 3, 2, 1], ES = /^(nota|eco|salida|corro|amigo)$/;
  function premio(n) { save.lu += n; X.store(); }
  function favor() { const k = save.fav; Sound.play(k === 8 ? 'region' : 'stepdone'); const r = CAD[k]; save.fav++; abre([{ t: X.nom(quien(r)), x: R('f' + k) }], { fin: () => { if (k === 8) { premio(100); X.title(R('u.cad'), L('{0} luces', 100), 'nueva'); } else X.msg(R('u.llv', X.nom(quien(CAD[k + 1])), R('o' + k)), 220, 'jade'); } }); }
  function habla(e) {
    if (e.k === 'nota') { const v = save.doc.includes(e.doc), d = e.doc; if (v && d[0] === 'v' && save.end && !save.nov.includes(e.reg)) return { a: tit(d), t: R('u.nov'), b: R('u.tal'), f: () => talla(e.reg) }; return { a: v ? tit(d) : '???', t: R({ estela: 'u.est', libro: 'u.lib', mural: 'u.mur', ascua: 'u.asx' }[e.forma]), b: R(e.forma === 'mural' ? 'u.mir' : 'u.leer'), f: () => lee(d) }; }
    if (e.k === 'eco') return { a: R('u.ec', L(I[e.reg].name)), t: R('u.ecx'), b: R('u.rec'), f: () => lee(e.doc) };
    if (e.k === 'corro') return { a: R('u.cor'), t: R('u.cox', encendidas()) };
    if (e.k === 'amigo') return { a: X.nom('Bochorno'), t: R('k.bor') };
    const m = META[e.reg], b = save.ret[e.reg]; return ret ? { a: '', t: '' } : { a: R('u.crr', L(Sim.VILLA[e.reg][0])), t: R('u.crx', ...m) + (b ? ' ' + R('u.mej', b) : ''), b: R('u.emp'), f: () => corre(e.reg) };
  }
  // Vecino de una región: antes manda su encargo; después habla de lo que ha cambiado y participa en la cadena de favores
  function vecino(e, dice, enc) { const r = e.reg, ok = hecho(r), o = { t: ok ? R(`n${r}${save.end ? 'b' : 'a'}`) : dice, r: 1 }; if (save.fav > 0 && save.fav < 9 && CAD[save.fav] === r) Object.assign(o, { b: R('u.dar', R('o' + (save.fav - 1))), f: favor }); else if (!save.fav && ok && r === 1) Object.assign(o, { b: R('u.fav'), f: favor }); return o; }
  function abuela(dice) { const n = nGem(), o = { t: dice, r: 1 }; if (save.tul < n) { o.b = R('u.esc'); o.f = () => { const a = save.tul + 1; save.tul = n; Sound.play('marca'); recuerda(a, n); }; } return o; }
  function talla(r) { save.nov.push(r); premio(10); Sound.play('drum'); const n = save.nov.length; sincro(); X.msg(R('u.nvx', n), 200, 'jade'); abre([{ t: R(`v${r}.n`), x: R('w' + r) }], { fin: () => { if (n === 8) { premio(100); X.title(R('c12.t'), R('u.cc'), 'nueva'); Sound.play('region'); } } }); }

  // ---- Carreras de los caminos: oro, plata y bronce en segundos (medidos con la física del juego) ----
  const META = { 1: [14, 18, 26], 2: [20, 26, 38], 3: [17, 22, 32], 4: [17, 22, 32], 6: [10.5, 13.5, 20], 7: [20, 26, 38], 8: [16, 20, 29], 9: [14, 19, 27] }; let ret = null;
  const medalla = r => { const b = save.ret[r], m = META[r]; return !b ? 0 : b <= m[0] ? 3 : b <= m[1] ? 2 : 1; };
  function corre(r) { fin(); ret = { r, i: 0, t: 0, T: META[r][2] * 60 }; luz(); Sound.play('drum'); }
  const luz = () => BA[ret.r].forEach((e, i) => e.on = i === ret.i || i === ret.i + 1 ? 1 : 0), fin = () => { if (ret) BA[ret.r].forEach(e => e.on = 0); ret = null; };
  function carrera(s) { if (!ret) return; const p = s.p, e = BA[ret.r][ret.i]; if (!s.w.regs || s.mis || s.race || Math.hypot(e.x - p.x, e.z - p.z) > 80) return fin(); if (s.freeze) return; if (++ret.t > ret.T) { fin(); Sound.play('racefail'); X.msg(R('u.tar'), 170); return; }
    if (Math.hypot(e.x - p.x, e.z - p.z) < 3 && Math.abs(e.y - p.y) < 5) { Vista.burst(e.x, e.y + 1.4, e.z, [0xffd23c, 0xffffff], 16, 4, 6, .1, 30); if (++ret.i < 7) { Sound.play('ring'); luz(); return; } const r = ret.r, t = Math.round(ret.t / 6) / 10, ant = medalla(r), b = save.ret[r]; fin(); if (!b || t < b) save.ret[r] = t; const m = medalla(r), n = m > ant ? (m - ant) * 10 : 0; premio(n); X.title(R('u.m' + (t <= META[r][0] ? 3 : t <= META[r][1] ? 2 : 1)), !b || t < b ? R('u.nre', t) : R('u.mej', b), 'nueva'); Sound.play('region'); } }

  // ---- Criaturas legendarias: cada una tiene su hora; un coletazo cerca las espanta ----
  const HORA = { 1: 'n', 2: 'o', 3: 'd', 4: 'd', 6: 'n', 7: 'o', 8: 'd', 9: 'n' }, toca = r => { if (!save.cic) return true; const h = HORA[r], n = Vista.dia.n; return h === 'o' ? Vista.dia.o > .12 : h === 'n' ? n > .5 : n < .5; };
  function bestias(s) { const p = s.p; for (const e of BE) { const d = Math.hypot(e.x - p.x, e.z - p.z); if (e.miedo > 0) e.miedo--; if (!e.on) { if (d > 12 && d < 140 && !(e.miedo > 0) && toca(e.reg)) e.on = 1; continue; } if (d > 60 && !toca(e.reg)) { e.on = 0; continue; } if (d > 30) continue; e.a += Sim.wrapA(Math.atan2(p.x - e.x, p.z - e.z) - e.a) * .03;
    if (d < 10 && p.dash) { e.on = 0; e.miedo = 60 * 25; e.n = 0; Vista.burst(e.x, e.y + 1.2, e.z, [0xffffff, 0xffe9a8], 26, 5, 5, .12, 40); X.msg(R('u.hue'), 170); } else if (d < 5.5) { if (++e.n === 45 && !save.leg.includes(e.reg)) { save.leg.push(e.reg); premio(20); Sound.play('region'); X.title(R(`l${e.reg}.n`), R('u.lgx', R(`l${e.reg}.n`)), 'nueva'); } } else e.n = 0; } }

  // ---- Paso del juego ----
  function paso(s, t) {
    if (sT) { if (!--sT) $('frase').hidden = true; else if (sT % 6 === 0) { const d = $('dialogo'); $('frase').style.bottom = d.hidden ? '' : innerHeight - d.getBoundingClientRect().top + 8 + 'px'; } } carrera(s); if (!s.w.regs) return; bestias(s); if (t % 30) return; sincro(); if (X.ocupado() || s.mis || s.race || ret || s.freeze || sT) return;
    if (!save.cap.includes(0) && save.vis.length) save.cap.push(0);
    const ab = REG.find(r => save.vis.includes(r) && !save.abi.includes(r)), ce = [...REG, 10, 5].find(r => hecho(r) && !save.cap.includes(r)), g = nGem();
    if (ce) { save.cap.push(ce); if (REG.includes(ce) && !save.abi.includes(ce)) save.abi.push(ce); const z = () => frase(`${R('u.cc')} · ${R(`c${ce}.t`)}`, R(`c${ce}.z`), 520); if (ce !== 5 && save.esj && !save.esv.includes('j' + ce)) guarda(ce, z); else z(); X.store(); } else if (ab) { save.abi.push(ab); if (save.esj) llega(ab); else frase(`${R('u.cn')} · ${R(`c${ab}.t`)}`, R(`c${ab}.a`), 470); X.store(); }
    else if (g === 9 && !save.end && save.esj && !save.esv.includes('por')) { porton(); X.store(); }
    else if (save.end && !save.abi.includes(12)) { save.abi.push(12); frase(`${R('u.cn')} · ${R('c12.t')}`, R('c12.a'), 520); X.store(); } else if (save.nov.length >= 8 && save.esj && !save.esv.includes('hue')) { huevo(); X.store(); }
    else if (save.end && save.esj && !save.esv.includes('tar') && TODO.asc.every(d => save.doc.includes(d))) { premio(100); tarde(() => X.title(R('y0.t'), L('{0} luces', 100), 'nueva')); }
    else if (save.nov.length >= 8 && !save.cap.includes(12)) { save.cap.push(12); frase(`${R('u.cc')} · ${R('c12.t')}`, R('c12.z'), 520); X.store(); }
    else if (save.tul < g && save.tuv < g) { save.tuv = g; X.msg(R('u.tu'), 220, 'jade'); }
  }
  function evento(e, s) { const w = s.w; if (!w.boss || e.k !== 'roar' && e.k !== 'bossdie') return; const r = I[s.id].arena ? I[s.id].par : s.id; if (RELATOS[`g${r}a`]) frase(X.nom(w.boss.who), R(`g${r}${e.k === 'roar' ? 'a' : 'z'}`), e.k === 'roar' ? 260 : 400); }

  // ---- Modo foto ----
  let fo = null, fotos = []; const FIL = ['', 'sepia(.28) saturate(1.35) hue-rotate(-8deg)', 'grayscale(1) contrast(1.12)', 'saturate(1.5) brightness(1.08) blur(.4px)'];
  function foto() { fo = { a: S().p.a + .5, h: 1.4, d: 6, f: 0 }; calla(); X.show('foto'); rotF(); }
  let ges = 0; const rotF = () => { $('foP').textContent = R('u.pos', R(ges ? 'u.g' + ges : 'u.f0')); $('foL').textContent = R('u.fil', R('u.f' + fo.f)); $('c').style.filter = FIL[fo.f]; };
  const finFoto = () => { $('c').style.filter = ''; fo = null; ges = 0; };
  function mueve(a, h, d) { if (!fo) return; fo.a += a; fo.h = Math.max(-.4, Math.min(9, fo.h + h)); fo.d = Math.max(2.4, Math.min(26, fo.d + d)); }
  function camFoto(cam) { if (!fo) return; const p = S().p, w = S().w, x = p.x + Math.sin(fo.a) * fo.d, z = p.z + Math.cos(fo.a) * fo.d, y = Math.max(p.y + .6 + fo.h * Math.max(1, fo.d / 6), w.g(x, z) + .5); cam.position.set(x, y, z); cam.lookAt(p.x, p.y + .9, p.z); }
  function sujetos() { const s = S(), c = Vista.cam, v = new THREE.Vector3(), l = []; for (const e of s.w.ents) { const k = e.k === 'animal' ? 'a' : e.k === 'vecino' ? 'n' : e.k === 'bestia' ? 'l' : 0; if (!k || !e.on || !e.reg) continue; const d = Math.hypot(e.x - c.position.x, e.z - c.position.z); if (d > 32) continue; v.set(e.x, e.y + .8, e.z).project(c); if (v.z < 1 && Math.abs(v.x) < .85 && Math.abs(v.y) < .85) { let ve = 1; for (let i = .2; i < .95; i += .1) if (s.w.hill(c.position.x + (e.x - c.position.x) * i, c.position.z + (e.z - c.position.z) * i) > c.position.y + (e.y + .8 - c.position.y) * i) ve = 0; if (ve && !l.includes(k + e.reg)) l.push(k + e.reg); } } return l; }
  const nomS = k => k[0] === 'l' ? R(k + '.n') : Extra.fichas().find(q => q.id === k).n();
  function dispara() { if (!fo) return; X.render(); const g = $('c'), k = document.createElement('canvas'), W = 480, H = Math.round(W * g.height / g.width) || 270; k.width = W; k.height = H; const c = k.getContext('2d'); c.filter = FIL[fo.f] || 'none'; c.drawImage(g, 0, 0, W, H); const q = sujetos(), n = q.filter(e => !save.fos.includes(e)); fotos.unshift({ d: k.toDataURL('image/jpeg', .82), s: q, r: S().id }); if (fotos.length > 12) fotos.pop(); guardaF(); Sound.play('marca'); $('flash').className = ''; void $('flash').offsetWidth; $('flash').className = 'v'; if (n.length) { save.fos.push(...n); premio(5 * n.length); $('foT').textContent = R('u.nfo', n.map(nomS).join(', ')); } else $('foT').textContent = R('u.gua'); X.store(); }
  // Si el almacén se llena, se quitan las fotos más viejas: la partida va aparte y no corre peligro
  function guardaF() { while (fotos.length) try { localStorage.setItem('ixo3d-album', JSON.stringify(fotos)); return; } catch (e) { fotos.pop(); } try { localStorage.removeItem('ixo3d-album'); } catch (e) { } }

  // ---- La crónica ----
  let sec = 'cap', selF = -1;
  const TODO = { pue: REG.map(r => 'v' + r), doc: [...REG.flatMap(r => ['b' + r, 'm' + r]), 's1', 's2', 's3', 's4'], eco: REG.map(r => 'x' + r), asc: REG.map(r => 'd' + r) };
  const ESC = () => [[R('c0.t'), 1, prologo], ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [R('u.rcd', i), i <= save.tul, f => recuerda(i, i, f)]), ...[...REG, 10].map(r => [R('u.loq', X.nom(jefe(r))), hecho(r), f => guarda(r, f)]), [L('Portón del Tiempo'), save.esv.includes('por') || !!save.end, porton], [R('u.eps'), !!save.end, epilogo], [R('i0.t'), save.nov.length >= 8, huevo], [R('y0.t'), !!save.end && TODO.asc.every(d => save.doc.includes(d)), tarde]];
  const cuenta = () => { const n = l => l.filter(d => save.doc.includes(d)).length; return { cap: [save.cap.length, 12], cro: [save.tul, 9], pue: [n(TODO.pue), 8], doc: [n(TODO.doc), 20], eco: [n(TODO.eco), 8], asc: [n(TODO.asc), 8], esn: [ESC().filter(q => q[1]).length, 23], per: [gente().filter(q => q[1]).length, 20], leg: [save.leg.length, 8], car: [REG.filter(r => save.ret[r]).length, 8], alb: [save.fos.length, 24] }; };
  const gente = () => [['ixo', 1, 'Ixo', () => R('k.ixo')], ['tule', 1, X.nom('Doña Tule'), () => R('k.tule')], ['boc', 1, X.nom('Bochorno'), () => R(save.end ? 'k.boc2' : 'k.boc')], ['ne', hecho(10), X.nom('Neblina'), () => R('c10.z')], ...REG.map(r => ['v' + r, hecho(r) || save.vis.includes(r), X.nom(quien(r)), () => hecho(r) ? R(`n${r}${save.end ? 'b' : 'a'}`) : L('Vive en {0}', L(I[r].name))]), ...REG.map(r => ['g' + r, hecho(r), X.nom(jefe(r)), () => (save.doc.includes('m' + r) ? R('m' + r) + ' ' : '') + `«${R(`g${r}z`)}»`])];
  function cronica(h) {
    const pag = (t, x, o) => { const b = el('button', 'mi' + (o ? '' : ' e2')), d = el('div'); d.append(el('span', '', t)); b.append(d); if (x) b.append(el('small', '', x)); if (o) b.onclick = o; else b.disabled = true; h.append(b); return b; }, va = (e, n) => () => { save.des = { x: e.x, z: e.z, n }; X.store(); X.show('juego'); X.msg(L('Marcado en el mapa'), 100); }, K = cuenta();
    if (save.fav > 0 && save.fav < 9) { const e = vec[CAD[save.fav]]; pag(R('u.cad') + ` ${save.fav}/9`, R('u.llv', X.nom(e.who), R('o' + (save.fav - 1))), va(e, X.nom(e.who))); } if (save.tul < nGem()) pag(R('u.tu'), '', va(tule, X.nom('Doña Tule'))); if (save.end && save.nov.length < 8) { const e = N.find(e => e.doc[0] === 'v' && !save.nov.includes(e.reg)); pag(`${R('c12.t')} ${save.nov.length}/8`, `${R('u.nom')}: ${L(I[e.reg].name)}`, va(e, R('c12.t'))); }
    for (const k of ['cap', 'esn', 'cro', 'pue', 'doc', 'eco', 'asc', 'per', 'leg', 'car', 'alb']) {
      const b = el('button', 'reg' + (sec === k ? ' on' : '')); b.append(el('span', '', R('u.' + k)), el('small', '', K[k].join('/'))); b.setAttribute('aria-expanded', sec === k); b.style.setProperty('--c', { cap: '#ffd23c', cro: '#7ff5c4', pue: '#ff9a3c', doc: '#fff3de', eco: '#8ff0ff', esn: '#c8a0ff', asc: '#ffa860', per: '#ff8fab', leg: '#b79af0', car: '#ff5a72', alb: '#5fd0ff' }[k]); b.onclick = () => { sec = sec === k ? '' : k; selF = -1; X.menu(b); }; h.append(b); if (sec !== k) continue;
      if (k === 'cap') { pag(R('c0.t'), R('p2'), () => prologo()).append(el('small', 'pr', R('u.ver'))); for (const c of [...REG, 10, 5, 12]) { const a = save.abi.includes(c) || save.cap.includes(c) || c === 12 && save.end, z = save.cap.includes(c), q = pag(a ? R(`c${c}.t`) : '???', z ? R(`c${c}.z`) : a && RELATOS[`c${c}.a`] ? R(`c${c}.a`) : REG.includes(c) && save.vis.includes(c) ? L(I[c].name) : R('u.nah'), c === 5 && z && S().w.regs ? () => epilogo() : null); if (c === 5 && z) q.append(el('small', 'pr', R('u.ver'))); } }
      if (k === 'esn') for (const [n, ok, f] of ESC()) pag(ok ? n : '???', ok ? R('u.ver') : R('u.nah'), ok ? () => f() : null);
      if (k === 'cro') for (let i = 1; i <= 9; i++) pag(i <= save.tul ? `${i}.` : '???', i <= save.tul ? R('h' + i) : R('u.nah'));
      if (TODO[k]) for (const d of TODO[k]) { const v = save.doc.includes(d), r = +d.slice(1); pag(v ? tit(d) : '???', v ? k === 'eco' ? R(d + '1') : cuerpo(d).slice(0, 70) + '…' : d[0] === 's' ? L(I[0].name) : save.vis.includes(r) ? L(I[r].name) : R('u.nah'), v ? () => abre(k === 'eco' ? [{ t: tit(d), x: R(d + '1') }, { x: R(d + '2') }] : [{ t: tit(d), x: cuerpo(d) }]) : null); }
      if (k === 'per') for (const [, ok, n, x] of gente()) pag(ok ? n : '???', ok ? x() : R('u.nah'));
      if (k === 'leg') for (const r of REG) { const v = save.leg.includes(r), a = v || save.vis.includes(r); pag(v ? R(`l${r}.n`) : a ? R('u.ras', '???') : '???', a ? R(`l${r}.d`) : R('u.nah')); }
      if (k === 'car') for (const r of REG) { const a = save.vis.includes(r), t = save.ret[r], q = X.land().w.retos[r].s; pag(a ? R('u.crr', L(Sim.VILLA[r][0])) : '???', a ? t ? `${R('u.m' + medalla(r))} · ${R('u.mej', t)}` : R('u.crx', ...META[r]) : R('u.nah'), a ? va({ x: q[0], z: q[1] }, R('u.crr', L(Sim.VILLA[r][0]))) : null); }
      if (k === 'alb') { if (!fotos.length) pag(R('u.vac'), ''); const g = el('div', 'album'); fotos.forEach((f, i) => { const b = el('button', i === selF ? 'on' : ''), m = el('img'); m.src = f.d; m.alt = f.s.map(nomS).join(', ') || L(I[f.r].name); b.append(m, el('small', '', m.alt)); b.onclick = () => { selF = selF === i ? -1 : i; X.menu(b); }; g.append(b); }); h.append(g); const f = fotos[selF]; if (f) { const z = el('div', 'visor'), m = el('img'), p = el('div', 'fila'); m.src = f.d; m.alt = ''; if (!window.IxoAndroid) { const a = el('button', 'pri', R('u.des')); a.onclick = () => { const q = el('a'); q.href = f.d; q.download = 'ixo3d.jpg'; q.click(); }; p.append(a); } const d = el('button', '', R('u.bor')); d.onclick = () => { fotos.splice(selF, 1); selF = -1; guardaF(); X.menu(d); }; p.append(d); z.append(m, p); h.append(z); } for (const q of [...REG.map(r => 'a' + r), ...REG.map(r => 'n' + r), ...REG.map(r => 'l' + r)]) if (save.fos.includes(q)) pag('✓ ' + nomS(q), ''); }
    }
  }

  function botones() {
    $('relS').onclick = sigue; $('relF').onclick = () => { Sound.play('ui'); if (re && re.p[re.p.length - 1].al) re.p[re.p.length - 1].al(); cierra(); }; $('fotoB').onclick = () => { X.show('juego'); foto(); }; $('foD').onclick = dispara; $('foX').onclick = () => X.show('juego'); $('foP').onclick = () => { ges = (ges + 1) % 7; rotF(); }; $('foL').onclick = () => { fo.f = (fo.f + 1) % FIL.length; rotF(); };
    for (const [id, a, h, d] of [['foI', -.16, 0, 0], ['foR', .16, 0, 0], ['foU', 0, .45, 0], ['foA', 0, -.45, 0], ['foM', 0, 0, -.9], ['foN', 0, 0, .9]]) $(id).onclick = () => mueve(a, h, d);
    let q = null; const f = $('foto'); f.onpointerdown = e => { if (e.target === f) { q = [e.clientX, e.clientY]; f.setPointerCapture(e.pointerId); } }; f.onpointermove = e => { if (!q) return; mueve((q[0] - e.clientX) * .008, (e.clientY - q[1]) * .012, 0); q = [e.clientX, e.clientY]; }; f.onpointerup = f.onpointercancel = () => q = null; f.addEventListener('wheel', e => { mueve(0, 0, e.deltaY * .006); e.preventDefault(); }, { passive: false });
  }
  function rotula() { $('fotoB').textContent = R('u.fot'); $('foD').textContent = R('u.dis'); $('foX').textContent = R('u.cie'); $('foT').textContent = ''; const t = document.querySelector('[data-tab=cronica] span'); t.textContent = R('u.cron'); for (const [i, k] of [['foI', 'izq'], ['foR', 'der'], ['foU', 'sub'], ['foA', 'baj']]) $(i).setAttribute('aria-label', R('u.' + k)); }
  return { tic, guarda, recuerda, porton, huevo, tarde, llega, cine: (ids, t) => abre(cine(ids, t), { escena: 1 }), get gesto() { return ges; }, init, R, paso, evento, habla, vecino, abuela, es: e => ES.test(e.k), prologo, epilogo, camara: c => { camara(c); camFoto(c); }, sigue, cierra, calla, cronica, cuenta, rotula, foto, finFoto, dispara, mueve, corre, frase, get re() { return re; }, get ret() { return ret; }, get fotos() { return fotos; }, META, sujetos, sincro, bestias: () => BE, notas: () => N, balizas: () => BA, medalla };
})();
