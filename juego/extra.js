// Lo que rodea a la aventura: el día y la noche, los sucesos del cielo, las panorámicas, el diario de misiones, el museo y las estadísticas.
const Extra = (() => {
  let X, save, S, el, L; const $ = i => document.getElementById(i), REG = [1, 2, 3, 4, 6, 7, 8, 9], sua = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  function init(c) { X = c; save = c.save; el = c.el; L = c.L; S = c.state; if (save.hora === undefined) save.hora = .1; if (save.cic === undefined) save.cic = 1; if (!save.est) save.est = {}; if (!save.fau) save.fau = []; if (save.sen === undefined) save.sen = (save.sens ?? 1) + 1; if (save.gen === undefined) save.gen = 3; if (save.mvr === undefined) save.mvr = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 0; for (const k of ['ui', 'des2', 'con', 'pi', 'es']) if (save[k] === undefined) save[k] = 0; if (!save.tec) save.tec = {}; }
  const suma = (k, n = 1) => save.est[k] = (save.est[k] || 0) + n, est = k => save.est[k] || 0;

  // ---- Día y noche: una vuelta cada catorce minutos de juego ----
  const VUELTA = 14 * 3600; let cielo = 60 * 100, suc = null;
  function reloj() { const h = save.cic ? save.hora : .22, a = Math.sin(h * Math.PI * 2); Vista.dia.n = sua((.1 - a) / .4); Vista.dia.o = Math.exp(-((a / .22) ** 2)); }
  const noche = () => Vista.dia.n;
  // Sucesos raros y siempre de paso: no interrumpen ni piden nada
  const SUC = { estrellas: ['Lluvia de estrellas', 22], aurora: ['Una aurora cruza el cielo', 45], petalos: ['El viento trae pétalos', 24], iris: ['Ha salido el arcoíris', 40], luces: ['Las luciérnagas despiertan', 35] };
  function suceso(k) { suc = { k, t: SUC[k][1] * 60 }; suma('suc'); if (!save.fau.includes('s' + k)) { save.fau.push('s' + k); X.msg(L(SUC[k][0]), 170); } }
  function sucesos(s, t) {
    if (!s.w.regs) { Vista.dia.au = Vista.dia.iris = 0; return; } if (!suc) { if (--cielo > 0 || s.mis || s.race) return; cielo = 60 * (170 + Math.random() * 160); const l = noche() > .6 ? ['estrellas', 'aurora', 'luces'] : ['petalos', 'iris', 'petalos']; suceso(l[Math.random() * l.length | 0]); return; }
    const p = s.p, k = suc.k, T = --suc.t; Vista.dia.au += ((k === 'aurora' && T > 200 ? 1 : 0) - Vista.dia.au) * .01; Vista.dia.iris = k === 'iris' && T > 200 ? 1 : 0;
    if (k === 'estrellas' && t % 16 === 0) Vista.meteoro(); if (k === 'petalos' && t % 5 === 0) Vista.burst(p.x + Math.random() * 18 - 9, p.y + 4 + Math.random() * 3, p.z + Math.random() * 18 - 9, [[0xff9ac0, 0xffd0dc, 0xfff0f4][t % 3]], 1, 1.4, .35, .09, 150);
    if (k === 'luces' && t % 6 === 0) Vista.burst(p.x + Math.random() * 16 - 8, p.y + .4 + Math.random() * 1.6, p.z + Math.random() * 16 - 8, [[0xffe27a, 0xd8ff9a][t % 2]], 1, .5, -.25, .06, 130); if (T <= 0) { suc = null; Vista.dia.au = Vista.dia.iris = 0; }
  }

  // ---- Panorámicas: la cámara se aparta para presentar un lugar nuevo o un jefe. Cualquier botón la salta ----
  let pano = null; const P = new THREE.Vector3(), M = new THREE.Vector3(), A = new THREE.Vector3();
  function presenta(q) { const s = S(); if (q.cae) { if (!save.mvr && !pano) { pano = { t: 0, N: 176, jefe: 1, ...q }; document.body.classList.add('cine', 'pano'); } return true; } if (save.mvr || s.mis || s.race || X.ocupado() || s.freeze || !s.p.g && !s.p.swim) return false; const N = q.jefe ? 130 : 250; s.freeze = N; s.p.vx = s.p.vz = 0; s.p.dash = 0; pano = { t: 0, N, ...q }; document.body.classList.add('cine', 'pano'); return true; }
  function finPano() { if (!pano) return; pano = null; S().freeze = 0; document.body.classList.remove('cine', 'pano'); }
  function pasoPano(r) { if (!pano) return; const o = pano, s = S(); o.t++; if (o.t > 12 && o.t < o.N - 34 && (r.j || r.d || r.p) && !o.pre) o.t = o.N - 34; o.pre = r.j || r.d || r.p; if (o.t >= o.N || !s.freeze && !o.cae) finPano(); else if (!o.cae) s.freeze = Math.max(2, o.N - o.t); }
  function camPano(cam) {
    if (!pano) return; const o = pano, s = S(), p = s.p, e = sua(o.t / (o.jefe ? 26 : 46)) * (1 - sua((o.t - o.N + 34) / 34)); if (e <= 0) return; cam.getWorldDirection(A); A.multiplyScalar(8).add(cam.position);
    if (o.jefe) { const b = s.w.boss; if (o.a0 === undefined) o.a0 = Math.atan2(p.x - b.x, p.z - b.z); const a = o.a0 + (o.cae ? 1.25 : .5) - o.t * .004; const c = o.cae ? sua(o.t / 60) : 0, D = 8.5 - 1.9 * c, y = o.cae ? 0 : b.y; P.set(b.x + Math.sin(a) * D, y + 3.1 - c, b.z + Math.cos(a) * D); M.set(b.x, y + 1.9 - .7 * c, b.z); }
    else { const a = Math.atan2(p.x - o.x, p.z - o.z) + (o.t - 60) * .0016, D = Math.hypot(p.x - o.x, p.z - o.z), R = Math.max(o.R * 1.15, Math.min(D + 14, o.R * 1.7)); P.set(o.x + Math.sin(a) * R, 0, o.z + Math.cos(a) * R); let h = p.y; for (let k = 0; k <= 1; k += .125) h = Math.max(h, s.w.hill(P.x + (o.x - P.x) * k * .7, P.z + (o.z - P.z) * k * .7)); P.y = Math.min(h + 16, p.y + 70) + o.R * .28; M.set(o.x, o.y, o.z); }
    cam.position.lerp(P, e); cam.lookAt(A.lerp(M, e));
  }

  // ---- Lo que se va sumando ----
  let pas = 0;
  function paso(s, t, r) {
    if (save.cic && s.w.regs && !s.freeze) save.hora = (save.hora + 1 / VUELTA) % 1; reloj(); if (!s.freeze) sucesos(s, t); pasoPano(r); suma('t', 1 / 60); const p = s.p; if (!s.freeze) pas += Math.hypot(p.vx, p.vz) / 60; if (t % 60 === 0) { suma('m', pas); pas = 0; if (p.deep) suma('bajo'); }
    if (p.deep && t % 26 === 0) Vista.burst(p.x + Math.random() * 14 - 7, p.y - 1.5, p.z + Math.random() * 14 - 7, [0xd8ffff, 0x9fe8f0], 1, .3, -1.6, .07, 110);
    if (t % 30 === 0 && s.w.regs) for (const e of s.w.ents) if (e.k === 'animal' && Math.abs(e.x - p.x) < 7 && Math.abs(e.z - p.z) < 7 && !save.fau.includes('a' + e.reg)) nuevo('a' + e.reg);
    if (t % 600 === 0 && pct() >= 100 && !save.cien) { save.cien = 1; X.store(); X.title(L('¡Aventura completa al 100 %!'), L('Has encontrado todo lo que esconde el lago'), 'nueva'); Sound.play('region'); }
  }
  function nuevo(k) { if (save.fau.includes(k)) return; save.fau.push(k); const q = fichas().find(q => q.id === k); if (q) X.msg(L('Nuevo en el museo: {0}', q.n()), 130); }
  function evento(e) { if (e.k === 'foe') { suma('ene'); if (e.q) nuevo('e' + e.q); } else if (e.k === 'jump') suma('sal'); else if (e.k === 'flor') nuevo('f' + e.n); else if (e.k === 'faint') suma('des'); }

  // ---- Progreso: todo sale de la partida, nada se inventa ----
  function cuentas() {
    const j = X.count(), g = X.gemas(), enc = REG.reduce((a, i) => a + (save.ciu[i] || []).length, 0), ropa = save.gor.length + save.tra.length + save.acs.length, F = fichas(), cof = X.cofres();
    return [['Jades', j, X.total], ['Gemas del tiempo', g.filter(Boolean).length, g.length], ['Encargos de ciudad', enc, 48], ['Cofres', save.cof.length, cof], ['Regiones', REG.filter(i => save.vis.includes(i)).length, 8], ['Ciudades', save.vc.length, 8], ['Lugares', save.lug.length, Sim.SITES.length], ['Ropa', ropa, 40], ['Museo', F.filter(q => q.ok()).length, F.length]];
  }
  const pct = () => { const c = cuentas(); return Math.floor(100 * c.reduce((a, [, n, m]) => a + Math.min(1, n / m), 0) / c.length); };
  const hms = t => { t |= 0; const h = t / 3600 | 0, m = (t / 60 | 0) % 60; return h ? `${h} h ${m} min` : `${m} min`; }, num = n => Math.round(n).toLocaleString(save.lang);

  // ---- Diario: todas las misiones, con su objetivo, su avance, su estado y su premio ----
  let abierta = -1;
  function misiones(R) {
    const w = X.land().w, q = w.regs.find(e => e.id === R), l = [], I = Sim.INFO[R], v = w.ents.find(e => e.k === 'vecino' && e.reg === R), n7 = X.have(R, 7), si = n7 ? 5 : Math.min(4, save.st[R] || 0), ST = q.data.story || [];
    l.push({ t: L('Historia de {0}', X.nom(v.who)), o: n7 ? L('La región vuelve a estar en paz') : ST[si] ? L(ST[si].txt) : L('Vence al jefe en su guarida'), n: si, m: 5, p: L('Gema del tiempo y jade'), e: n7 ? 2 : si ? 1 : 0, x: q.data.spawn[0], z: q.data.spawn[2] });
    for (const j of q.data.jades) { if (j.id === 7) continue; const y = X.have(R, j.id), a = save.enc[R + ':' + j.id]; l.push({ t: L(j.name), o: y ? L('Conseguido') : a ? L(j.hint) : L('Pregunta en {0}', Sim.VILLA[R][0]), n: +y, m: 1, p: a === 2 || y ? L('Un jade') : L('Un jade y luces'), e: y ? 2 : a ? 1 : 0, j: a ? [R, j.id] : null, x: Sim.PUEBLO[R][0], z: Sim.PUEBLO[R][1] }); }
    const T = I.tem, g = w.tem[R]; l.push({ t: L(Sim.INFO[T].name), o: L('Cruza el templo entero.'), n: +X.have(R, 9), m: 1, p: L('Un jade'), e: X.have(R, 9) ? 2 : 0, x: g[0], z: g[1] });
    const u = w.urbes.find(u => u.par === R), h = save.ciu[R] || []; for (const m of u.mis) l.push({ t: L(m.ob), o: `${X.nom(m.who)}, ${Sim.CIUDAD[R].n}`, n: +h.includes(m.i), m: 1, p: L('{0} luces', X.paga), e: h.includes(m.i) ? 2 : S().mis && S().mis.i === m.i && S().w.ciudad === R ? 1 : 0, x: u.spawn[0], z: u.spawn[2] }); l.push({ t: L('El jade de la ciudad'), o: L('{0} de {1} encargos', h.length, 6), n: h.length, m: 6, p: L('Un jade'), e: X.have(R, 10) ? 2 : h.length ? 1 : 0, x: u.spawn[0], z: u.spawn[2] }); return l;
  }
  const EST = ['Pendiente', 'En curso', 'Completada'];
  function diario(h) {
    const P = pct(), z = el('div', 'prog'); z.append(el('b', '', P + ' %'), el('span', '', L('de la aventura'))); const tb = el('i'); tb.append(el('u')); tb.firstChild.style.width = P + '%'; z.append(tb); h.append(z);
    const c = el('div', 'cifras'); for (const [n, a, b] of cuentas()) { const q = el('div', a >= b ? 'ya' : ''); q.append(el('b', '', `${a}/${b}`), el('small', '', L(n))); c.append(q); } for (const [n, v] of [['Tiempo de juego', hms(est('t'))], ['Distancia', num(est('m')) + ' m'], ['Saltos', num(est('sal'))], ['Enemigos vencidos', num(est('ene'))], ['Tiempo buceando', hms(est('bajo'))], ['Sucesos del cielo', num(est('suc'))]]) { const q = el('div'); q.append(el('b', '', v), el('small', '', L(n))); c.append(q); } h.append(c);
    if (abierta < 0) abierta = REG.includes(S().id) ? S().id : 0; h.append(el('h3', '', L('Misiones')));
    for (const R of REG) { const sabe = save.vis.includes(R), l = sabe ? misiones(R) : [], n = l.filter(q => q.e === 2).length, b = el('button', 'reg' + (abierta === R ? ' on' : '')); b.append(el('span', '', sabe ? L(Sim.INFO[R].name) : '???'), el('small', '', sabe ? `${n}/${l.length}` : L('Región por descubrir'))); b.setAttribute('aria-expanded', abierta === R); b.disabled = !sabe; b.style.setProperty('--c', X.color(R)); b.onclick = () => { abierta = abierta === R ? 0 : R; X.menu(b); }; h.append(b); if (abierta !== R) continue;
      for (const q of [...l].sort((a, b) => [1, 0, 2][a.e] - [1, 0, 2][b.e])) { const m = el('button', 'mi e' + q.e), t = el('div'); t.append(el('span', '', q.t), el('em', '', L(EST[q.e]))); m.append(t, el('small', '', q.o)); const f = el('div', 'pie'), ba = el('i'); ba.append(el('u')); ba.firstChild.style.width = q.n / q.m * 100 + '%'; f.append(ba, el('small', '', `${q.n}/${q.m}`), el('small', 'pr', L('Premio: {0}', q.p))); m.append(f); if (q.e < 2) m.onclick = () => { if (q.j) X.sigue(q.j); else { save.des = { x: q.x, z: q.z, n: q.t }; X.store(); } X.show('juego'); X.msg(L('Marcado en el mapa'), 100); }; else m.disabled = true; h.append(m); } }
  }

  // ---- Museo: figuras en 3D de todo lo encontrado; lo que falta se ve en silueta ----
  let FI = null, selM = 0, cola = [], vivos = {}, giro = 0;
  function fichas() {
    if (FI) return FI; const l = [], add = (id, c, n, d, ok, f, e) => l.push({ id, c, n, d, ok, f, e }), w = X.land().w, I = Sim.INFO, H = i => save.fau.includes(i);
    add('n0', 'Vecinos', () => L('Doña Tule'), () => L('Vive en {0}', L(I[0].name)), () => true, () => Mod.make.npc({ a: 0 })); for (const R of REG) { const e = w.ents.find(e => e.k === 'vecino' && e.reg === R); add('n' + R, 'Vecinos', () => X.nom(e.who), () => L('Vive en {0}', L(I[R].name)), () => save.vis.includes(R), () => Mod.make.vecino({ ...e, a: 0 }), { who: e.who }); }
    for (const [R, who, v, beh] of Sim.GUARD) add('j' + R, 'Jefes', () => X.nom(who), () => L('Guardián de {0}', L(I[R].name)), () => X.have(R, 7), () => Mod.make.guardian({ v, beh, st: 'idle', a: 0, inv: 0, t: 0 }), { v, beh }); add('j10', 'Jefes', () => X.nom('Neblina'), () => L(I[10].name), () => !!save.mid, () => Mod.make.garza({ a: 0 })); add('j5', 'Jefes', () => X.nom('Bochorno'), () => L(I[5].name), () => !!save.end, () => Mod.make.boss({ a: 0 }));
    X.GEMAS.forEach((g, i) => add('g' + g, 'Gemas del tiempo', () => L(X.GEMA[g]), () => L('La guarda {0}', X.nom(g === 10 ? 'Neblina' : Sim.GUARD.find(q => q[0] === g)[1])), () => X.gemas()[i], () => Mod.gema(Mod.GEMC[g])));
    for (const R of REG) add('d' + R, 'Jades', () => L(I[R].name), () => L('{0} de {1} jades', (save.j[R] || []).length, 11), () => (save.j[R] || []).length > 0, () => Mod.make.jade({ id: 0, a: 0, reg: R }));
    for (const [k, n, d] of [['crab', 'Cangrejo tozudo', 'Camina de lado y se da la vuelta en los bordes'], ['cact', 'Cacto rodante', 'Pincha: mejor un coletazo que un salto'], ['mosq', 'Mosquito zumbón', 'Vuela en círculos y baja a picar'], ['totem', 'Tótem escupefuego', 'Dispara de lejos y se esconde de cerca']]) add('e' + k, 'Enemigos', () => L(n), () => L(d), () => H('e' + k), () => Mod.make[k]({ a: 0, reg: 1 }));
    [['Rana de huerto', 1], ['Murciélago de cristal', 2], ['Ardilla vieja', 3], ['Lagartija de ascua', 4], ['Tortuga del cenote', 6], ['Pingüino patinador', 7], ['Pajarillo de nube', 8], ['Gato de feria', 9]].forEach(([n, R]) => add('a' + R, 'Animales', () => L(n), () => L('Vive en {0}', L(I[R].name)), () => H('a' + R), () => Mod.make.animal({ reg: R, a: 0, n: 0, fz: 1 }), { reg: R }));
    [1, 2, 3, 4].forEach(n => add('f' + n, 'Flores de poder', () => L('Flor de {0}', L(['', 'Viento', 'Eco', 'Nenúfar', 'Luna'][n])), () => L(['', 'Un gran salto de aire, también en pleno vuelo', 'Una onda que vence a los enemigos cercanos', 'Crea una hoja bajo tus pies', 'Todo va más despacio menos tú'][n]), () => H('f' + n), () => Mod.make.flor({ n, a: 0 }), { n })); return FI = l;
  }
  const FALSO = { k: '', st: 'idle', x: 0, y: 0, z: 0, n: 0, reg: 1, t: 0, inv: 0, on: 1, op: 0, fz: 1, hx: 0, hz: 0, hp: 4, max: 4, q: 0, a: 0 }, OJO = { x: 0, y: 0, z: 9 };
  // Se anima con datos de mentira y se deja en su sitio: así se esconden las señales que solo tienen sentido en el mundo
  const mueve = (q, o, t) => { if (o.anim) try { o.anim(t, { ...FALSO, ...q.e }, OJO, t); } catch (e) { o.anim = null; } o.position.set(0, 0, 0); };
  const crea = q => { let o = vivos[q.id]; if (!o) { o = vivos[q.id] = q.f(); mueve(q, o, 0); } return o; };
  function museo(h) {
    const F = fichas(), n = F.filter(q => q.ok()).length, q = F[selM], ok = q.ok(), v = el('div', 'vitrina'), c = el('canvas'); c.width = c.height = 300; c.id = 'vit'; v.append(c, el('b', '', ok ? q.n() : '???'), el('small', '', ok ? q.d() : L('Aún no lo has encontrado')), el('small', 'n', L('{0} de {1} piezas', n, F.length))); const r = el('div', 'piezas'); cola = []; let u = '';
    F.forEach((q, i) => { if (q.c !== u) { u = q.c; const l = F.filter(e => e.c === u); r.append(el('h3', '', `${L(u)} ${l.filter(e => e.ok()).length}/${l.length}`)); } const b = el('button', (i === selM ? 'on' : '') + (q.ok() ? '' : ' no')), k = el('canvas'); k.width = k.height = 96; b.append(k); b.setAttribute('aria-label', q.ok() ? q.n() : L('Aún no lo has encontrado')); b.onclick = () => { selM = i; giro = 0; X.menu(b); }; r.append(b); cola.push([q, k]); }); h.append(v, r); mira();
  }
  const mira = () => { const k = $('vit'); if (!k) return; const q = fichas()[selM], o = crea(q); mueve(q, o, giro * 80 | 0); Vista.figura(o, k, giro, !q.ok()); };
  const minis = {};
  function pinta(t) { if (!$('vit')) return; giro += .012; if (t % 2 === 0) mira(); for (let i = 0; i < 2 && cola.length; i++) { const [q, k] = cola.shift(), id = q.id + +q.ok(); if (!k.isConnected) continue; if (!minis[id]) { minis[id] = document.createElement('canvas'); minis[id].width = minis[id].height = 96; Vista.figura(crea(q), minis[id], .45, !q.ok()); } k.getContext('2d').drawImage(minis[id], 0, 0); } }

  return { init, paso, evento, presenta, finPano, camPano, get pano() { return pano; }, diario, museo, pinta, noche, reloj, suceso, pct, cuentas, fichas, misiones, nuevo, menu: b => X.menu(b) };
})();
