/* TRAMALab en movimiento.
   Regla: el movimiento sale de las piezas (la mano, el tachado, los recortes, el lápiz, los papeles, la trama) y lo maneja quien baja.
   Solo la portada se anima sola, una vez. Sin librerías. Con “menos movimiento” este archivo no hace nada. */
(() => {
  'use strict';
  const raiz = document.documentElement;
  if (!raiz.classList.contains('mov')) return;
  const $ = (s, d = document) => d.querySelector(s);
  const $$ = (s, d = document) => [...d.querySelectorAll(s)];
  const chico = matchMedia('(max-width:900px)');
  const SALE = 'cubic-bezier(.16,1,.3,1)', CAE = 'cubic-bezier(.3,1.35,.5,1)', FUERTE = 'cubic-bezier(.7,0,.2,1)';
  const entre = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- Motor: cada escena es una animación en pausa que avanza con el desplazamiento ---------- */
  let escenas = [], corriendo = false, ultimo = 0;
  // cuadros: [momento de 0 a 1, propiedades, curva hacia el siguiente]
  const pista = (el, cuadros) => {
    const k = cuadros.map(([offset, p, easing = 'linear']) => ({ offset, easing, ...p }));
    if (k[0].offset > 0) k.unshift({ ...k[0], offset: 0, easing: 'linear' });
    if (k.at(-1).offset < 1) k.push({ ...k.at(-1), offset: 1 });
    const a = el.animate(k, { duration: 1000, fill: 'both' });
    a.pause();
    return a;
  };
  const escena = (desde, hasta, pistas, ya) => { // ya: si devuelve sí, la escena se completa aunque falte bajar
    const tope = raiz.scrollHeight - innerHeight - 2;
    hasta = Math.min(hasta, tope); desde = Math.min(desde, hasta - 1);
    escenas.push({ desde, hasta, pistas, ya, p: -1 });
  };
  const arriba = el => el.getBoundingClientRect().top + scrollY;

  const cuadro = ahora => {
    const dt = Math.min(.05, (ahora - ultimo) / 1000 || .016);
    ultimo = ahora;
    let sigue = false;
    for (const e of escenas) {
      const meta = e.ya?.() ? 1 : entre((scrollY - e.desde) / (e.hasta - e.desde));
      if (e.p === meta) continue;
      e.p = e.p < 0 ? meta : e.p + (meta - e.p) * (1 - Math.exp(-dt * 11));
      if (Math.abs(meta - e.p) < .0006) e.p = meta; else sigue = true;
      for (const a of e.pistas) a.currentTime = e.p * 1000;
    }
    if (papeles(dt)) sigue = true;
    corriendo = sigue;
    if (sigue) requestAnimationFrame(cuadro);
  };
  const mover = () => { if (!corriendo) { corriendo = true; ultimo = performance.now(); requestAnimationFrame(cuadro); } };

  /* ---------- Portada: los papeles cuelgan de la chinche ---------- */
  const portada = $('.portada'), afiche = $('.h-afiche-i'), hoja = $('.h-hoja-i'), tarjeta = $('.h-tarjeta-i');
  let ang = 0, vel = 0, abre = 0, yAntes = scrollY;
  function papeles(dt) {
    const y = scrollY, alto = portada.offsetHeight;
    if (y > alto + 200 && Math.abs(ang) < .01 && Math.abs(vel) < .01) { yAntes = y; return false; }
    vel += entre((y - yAntes) * -.16, -9, 9);
    yAntes = y;
    vel += (-88 * ang - 3.6 * vel) * dt;
    ang = entre(ang + vel * dt, -6, 6);
    const meta = entre(y / alto);
    abre += (meta - abre) * (1 - Math.exp(-dt * 9));
    const quieto = Math.abs(ang) < .012 && Math.abs(vel) < .05 && Math.abs(meta - abre) < .0008;
    if (quieto) { ang = vel = 0; abre = meta; }
    const n = v => v.toFixed(3);
    afiche.setAttribute('transform', `rotate(${n(ang)} 617 303)`);
    hoja.setAttribute('transform', `translate(${n(abre * 70)} ${n(abre * -18)}) rotate(${n(abre * 9 - ang * .55)} 940 790)`);
    tarjeta.setAttribute('transform', `translate(${n(abre * 46)} ${n(abre * 60)}) rotate(${n(ang * .6 - abre * 8)} 850 845)`);
    return !quieto;
  }
  let px = null;
  $('.portada .caja').addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = afiche.getBoundingClientRect();
    const dentro = e.clientX > r.left - 30 && e.clientX < r.right + 30 && e.clientY > r.top && e.clientY < r.bottom + 30;
    if (dentro && px !== null) { vel += entre((e.clientX - px) * -.22, -5, 5); mover(); }
    px = dentro ? e.clientX : null;
  });

  function entrada() {
    const T = (el, k, o) => el && el.animate(k, { fill: 'backwards', easing: SALE, duration: 700, ...o });
    const G = 1340; // el golpe
    const ren = $$('.portada h1 .ren>span');
    T($('.portada .ceja'), [{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
    ren.slice(0, 2).forEach((s, i) => T(s, [{ transform: 'translateY(125%) rotate(4deg)' }, { transform: 'none' }], { delay: 60 + i * 90, duration: 760 }));
    T(ren[2], [{ opacity: 0, transform: 'scale(1.25)' }, { opacity: 1, transform: 'none' }], { delay: 400, duration: 130, easing: 'ease-in' });
    T($('.p-panel'), [{ clipPath: 'polygon(0 0,0 0,-20% 100%,0 100%)' }, { clipPath: 'polygon(0 0,120% 0,100% 100%,0 100%)' }], { delay: 470, duration: 560, easing: FUERTE });
    [...$('.portada-bajada').children].forEach((e, i) => T(e, [{ opacity: 0, translate: '-34px 0' }, { opacity: 1, translate: '0 0' }], { delay: 660 + i * 90, duration: 620 }));

    // igual. igual. igual. — la misma palabra, repetida, hasta que llega la mano
    const caja = $('.portada .caja'), base = ren[2].parentElement, est = getComputedStyle(base), capa = document.createElement('div');
    let izq = base.offsetLeft, alto = base.offsetTop;
    for (let p = base.offsetParent; p && p !== caja; p = p.offsetParent) { izq += p.offsetLeft; alto += p.offsetTop; }
    capa.setAttribute('aria-hidden', 'true');
    Object.assign(capa.style, { position: 'absolute', left: izq + 'px', top: alto + 'px', width: 0, height: 0, zIndex: 0, pointerEvents: 'none', color: est.color, font: est.font, transform: est.transform, transformOrigin: '0 0' });
    caja.append(capa);
    const paso = base.offsetWidth * 1.08, cuantos = Math.min(5, Math.ceil((innerWidth - izq - base.offsetWidth) / paso));
    let fin = null;
    for (let i = 1; i <= cuantos; i++) {
      const s = document.createElement('span');
      s.textContent = 'igual.';
      Object.assign(s.style, { position: 'absolute', left: paso * i + 'px', top: 0, whiteSpace: 'nowrap' });
      capa.append(s);
      const d = 440 + i * 95;
      T(s, [{ opacity: 0, transform: 'scale(1.25)' }, { opacity: 1, transform: 'none' }], { delay: d, duration: 110, easing: 'ease-in' });
      const lado = i % 2 ? -1 : 1;
      fin = s.animate([
        { transform: 'none', easing: 'cubic-bezier(.2,.7,.5,1)' },
        { transform: `translate(${lado * 14 + i * 8}px,-${26 + i * 9}px) rotate(${lado * 7}deg)`, offset: .24, easing: 'cubic-bezier(.55,0,.95,.55)' },
        { transform: `translate(${lado * 50 + i * 26}px,${innerHeight}px) rotate(${lado * (38 + i * 11)}deg)` }
      ], { delay: G + i * 26, duration: 820, fill: 'forwards' });
    }
    if (fin) fin.finished.then(() => capa.remove(), () => {}); else capa.remove();

    // La mano trae el afiche y lo clava
    const origen = (s, o) => { const e = $(s); e.style.transformOrigin = o; return e; };
    const lejos = chico.matches ? 'translate(1250px,-240px) rotate(24deg)' : 'translate(760px,-1180px) rotate(26deg)';
    const mano = [{ transform: lejos }, { transform: 'translate(26px,-34px) rotate(2deg)', offset: .8, easing: 'ease-in' }, { transform: 'none' }];
    for (const s of ['.h-mano', '.h-afiche']) T(origen(s, '617px 303px'), mano, { delay: 840, duration: G - 840, easing: 'cubic-bezier(.3,.6,.5,1)' });
    T($('.h-golpe'), [{ transform: 'none' }, { transform: 'translate(-7px,15px)' }, { transform: 'translate(4px,-7px)' }, { transform: 'translate(-2px,3px)' }, { transform: 'none' }], { delay: G, duration: 260, easing: 'linear' });
    T($('.p-est'), [{ transform: 'scale(0) rotate(-34deg)' }, { transform: 'scale(1.07) rotate(2deg)', offset: .6 }, { transform: 'none' }], { delay: G, duration: 560, easing: 'cubic-bezier(.2,.8,.3,1)' });
    [['.c1', '548px 283px'], ['.c2', '418px 284px']].forEach(([s, o], i) =>
      T(origen(s, o), [{ transform: 'scale(0)' }, { transform: 'scale(1.18)', offset: .5 }, { transform: 'none' }], { delay: G + 20 + i * 45, duration: 420 }));
    T(origen('.h-hoja', '800px 760px'), [{ transform: 'translate(-150px,30px) rotate(-16deg)', opacity: 0 }, { opacity: 1, offset: .05 }, { transform: 'none', opacity: 1 }], { delay: G + 40, duration: 620, easing: CAE });
    T(origen('.h-tarjeta', '850px 850px'), [{ transform: 'translate(260px,520px) rotate(48deg)' }, { transform: 'none' }], { delay: G + 90, duration: 640, easing: CAE });
    setTimeout(() => { vel += 34; mover(); }, G);
  }

  /* ---------- La diferencia: cada afiche se arma por capas ---------- */
  // Qué se mueve, en qué tramo de la escena (0 a 1) si se baja, y con qué demora y duración (ms) si se eligió un oficio.
  // parte: 1 la frase hecha, 2 el dibujo, 3 lo que decís vos. En el celular cada parte es una escena.
  // al bajar, las palabras crecen desde el renglón; al elegir, caen desde arriba. Cayendo y a medio bajar, taparían lo demás
  const piezas = (af, bajando) => {
    const lista = [], palabras = $$('.af-chica>*,.af-media>*', af), n = palabras.length, G = 540 + n * 75; // G: cae la palabra gigante
    const va = (parte, els, cuadros, baja, elige) => els.forEach((el, i) => el && lista.push({ parte, el, cuadros, baja: baja(i), elige: elige(i) }));
    const nada = { opacity: 0 }, todo = { opacity: 1 }, quieto = { transform: 'none', opacity: 1 };
    const golpe = (grande, giro) => bajando ? [[0, { transform: 'scale(.55) rotate(5deg)', opacity: 0 }, CAE], [.4, todo], [1, quieto]] : [[0, { transform: `scale(${grande}) rotate(${giro}deg)`, opacity: 0 }, 'ease-in'], [.3, todo, 'ease-in'], [1, quieto]];
    va(1, $$('.af-hecha .tr', af), [[0, { transform: 'translateX(-22%) rotate(-5deg)', opacity: 0 }, SALE], [.3, todo], [1, quieto]], i => [.02 + i * .05, .16 + i * .05], i => [190 + i * 70, 340]);
    va(1, $$('.af-hecha i', af), [[0, { transform: 'rotate(-1.6deg) scaleX(0)' }, 'cubic-bezier(.6,0,.3,1)'], [1, { transform: 'rotate(-1.6deg)' }]], i => [.22 + i * .07, .3 + i * .07], i => [470 + i * 120, 190]);
    va(2, [$('.a-est', af)], [[0, { transform: 'scale(0) rotate(-38deg)' }, 'cubic-bezier(.2,.8,.3,1)'], [.6, { transform: 'scale(1.09) rotate(2.5deg)' }, 'ease-in-out'], [1, { transform: 'none' }]], () => [.34, .54], () => [70, 560]);
    va(2, [$('.af-figura', af)], [[0, { transform: 'translateY(103%)' }, 'cubic-bezier(.15,.75,.35,1)'], [.52, { transform: 'translateY(0%) scale(.965,1.075)' }, 'ease-in-out'], [.76, { transform: 'scale(1.02,.975)' }, 'ease-in-out'], [1, { transform: 'none' }]], () => [.38, .62], () => [120, 660]);
    va(2, [$('.a-rayo', af)], [[0, { transform: 'scale(0)' }, SALE], [1, { transform: 'none' }]], () => [.56, .7], () => [300, 460]);
    va(2, [$('.a-cinta', af)], [[0, { transform: 'scale(0,.3)' }, 'cubic-bezier(.3,.7,.4,1)'], [.68, { transform: 'scale(1.05,1.03)' }, 'ease-in-out'], [1, { transform: 'none' }]], () => [.58, .74], () => [330, 440]);
    va(3, $$('.af-vos h2 .ren', af), [[0, { transform: 'translateY(55%)', opacity: 0 }, SALE], [1, quieto]], i => [.56 + i * .03, .68 + i * .03], i => [240 + i * 60, 380]);
    va(3, [$('.af-lugar', af)], [[0, nada], [1, todo]], () => [.64, .7], () => [400, 260]);
    va(3, palabras, golpe(1.9, -8), i => [.68 + i * .14 / n, .75 + i * .14 / n], i => [520 + i * 75, 190]);
    va(3, [$('.af-gig .pa', af)], golpe(2.3, -5), () => [.84, .92], () => [G, 210]);
    va(3, [$('.cierra', af)], [[0, { transform: 'scale(0) rotate(40deg)' }, CAE], [1, { transform: 'none' }]], () => [.91, .97], () => [G + 190, 320]);
    va(3, [$('.af-pie', af)], [[0, nada, SALE], [1, todo]], () => [.93, 1], () => [G + 260, 320]);
    return Object.assign(lista, { G });
  };

  /* ---------- Escenas ---------- */
  let eligio = false; // ya se tocó un rubro
  let armado = null; // a qué altura de la página el afiche ya se ve entero
  function armar() {
    escenas.forEach(e => e.pistas.forEach(a => a.cancel()));
    escenas = [];
    const vh = innerHeight, movil = chico.matches;

    // La cinta roja cruza de lado a lado y trae el texto
    const tira = $('.tira'), yt = arriba(tira);
    escena(yt - vh * 1.02, yt - vh * .6, [
      pista($('.tira-cinta'), [[0, { clipPath: 'polygon(0% 0%,0% 0%,-8% 100%,0% 100%)' }, 'cubic-bezier(.3,.6,.3,1)'], [.7, { clipPath: 'polygon(0% 0%,108% 0%,100% 100%,0% 100%)' }]]),
      pista($('.tira .titulo'), [[0, { transform: 'translateX(-16%)' }, SALE], [1, { transform: 'none' }]]),
      pista($('.tira-nota'), [[.45, { transform: 'translateX(40px)', opacity: 0 }, SALE], [1, { transform: 'none', opacity: 1 }]])
    ]);

    // El afiche se arma a medida que se baja: la frase hecha y su tachado, el estallido, quien habla, la cinta y lo que dice
    const dif = $('.diferencia'), fija = $('.dif-fija'), est = getComputedStyle(fija), af = $('.af:not([data-dibujo])');
    const prende = est.position === 'sticky', libre = prende ? dif.offsetHeight - parseFloat(getComputedStyle(dif).paddingBottom) - fija.offsetHeight : 0; // se fija desde el CSS
    const partes = piezas(af, true), lleva = (parte, a, b) => partes.filter(z => !parte || z.parte === parte).map(z => {
      const [d, h] = z.baja.map(v => entre((v - a) / (b - a)));
      return pista(z.el, z.cuadros.map(([t, p, c]) => [d + (h - d) * t, p, c]));
    });
    if (movil) {
      const h = arriba($('.af-hecha', af)), e = arriba($('.af-escena', af)), f = arriba($('.af-frase', af));
      escena(h - vh * .92, h - vh * .42, lleva(1, 0, .4), () => eligio);
      escena(e - vh * .96, e - vh * .46, lleva(2, .32, .76), () => eligio);
      escena(f - vh * 1.02, f - vh * .52, lleva(3, .54, 1), () => eligio);
      armado = arriba(dif);
    } else {
      const y = arriba(dif), pega = y - (prende ? parseFloat(est.top) : 0);
      escena(y - vh * .62, prende ? pega + libre * .9 : y - vh * .02, lleva(0, 0, 1), () => eligio);
      armado = prende ? pega + libre * .92 : y;
    }

    // El lápiz pinta la franja de un trazo, baja y arma el mes
    const sub = $('.rec-banda'), mes = $('.arte-mes'), lapiz = $('.m-lapiz');
    const PUNTA = [527, 960.5];
    lapiz.style.transformOrigin = `${PUNTA[0]}px ${PUNTA[1]}px`;
    const inv = mes.getScreenCTM().inverse(), rs = sub.getBoundingClientRect(), medio = sub.offsetHeight / 2;
    const en = (x, y) => { const p = new DOMPoint(x, y).matrixTransform(inv); return [p.x - PUNTA[0], p.y - PUNTA[1]]; };
    const lap = ([x, y], g, dx = 0, dy = 0) => ({ transform: `translate(${(x + dx).toFixed(1)}px,${(y + dy).toFixed(1)}px) rotate(${g}deg)` });
    const ini = en(rs.left, rs.bottom - medio), fin = en(rs.right, rs.top + medio);
    const cae = (s, o, a, b, t) => { const e = $(s); e.style.transformOrigin = o; return pista(e, [[a, { transform: t, opacity: 0 }, CAE], [a + .025, { opacity: 1 }], [b, { transform: 'none', opacity: 1 }]]); };
    const ys = arriba(sub), ym = arriba(mes), hm = mes.getBoundingClientRect().height;
    escena(ys - vh * .84, ym + hm * .56 - vh * .5, [
      pista(sub, [[.05, { clipPath: 'polygon(0% 0%,0% 0%,-3% 100%,0% 100%)' }, 'cubic-bezier(.4,0,.5,1)'], [.36, { clipPath: 'polygon(0% 0%,103% 0%,100% 100%,0% 100%)' }]]),
      pista(lapiz, [[0, lap(ini, 62, -820, 160), 'ease-out'], [.05, lap(ini, 48), 'cubic-bezier(.4,0,.5,1)'], [.36, lap(fin, 84), 'ease-in-out'], [.44, lap(fin, 88, -30, -34), 'cubic-bezier(.4,0,.7,.6)'], [.64, lap([fin[0] * .34, fin[1] * .4], 58), 'cubic-bezier(.3,.4,.4,1)'], [.86, lap([0, 0], 2.5, -10, -8), 'ease-out'], [.93, lap([0, 0], 0)]]),
      pista($('.m-base'), [[.04, { transform: 'translate(0px,420px) rotate(-7deg)' }, SALE], [.42, { transform: 'none' }]]),
      cae('.m-cafe', '380px 480px', .34, .54, 'translate(-300px,-260px) rotate(-34deg) scale(1.3)'),
      cae('.m-placa', '1200px 400px', .42, .62, 'translate(330px,-300px) rotate(30deg) scale(1.25)'),
      cae('.m-roto', '520px 860px', .5, .66, 'translate(-260px,240px) rotate(-50deg)'),
      cae('.m-reel', '690px 690px', .54, .74, 'translate(-40px,-420px) rotate(26deg) scale(1.4)')
    ]);

    // Las piezas se reparten como cartas
    const mesa = $('.obras'), yo = arriba(mesa), rm = mesa.getBoundingClientRect();
    escena(yo - vh * (movil ? .96 : .84), yo - vh * (movil ? .5 : .16), $$('.obra').map((o, i) => {
      const r = o.getBoundingClientRect(), giro = [-13, 9, -7, 15][i], a = i * .07;
      const x = movil ? 40 + i * 90 : rm.left + rm.width * .5 - (r.left + r.width / 2);
      return pista(o, [[a, { transform: `translate(${x.toFixed(0)}px,${movil ? 90 : 230}px) rotate(${giro}deg) scale(${movil ? .92 : .86})` }, 'cubic-bezier(.25,.9,.3,1)'], [.79 + a, { transform: 'none' }]]);
    }));

    // Los siete se asoman al mostrador. En el celular la fila, más larga que la pantalla, se corre a medida que se baja
    const gente = $('.gente'), yg = arriba(gente), hg = gente.offsetHeight;
    escena(yg - vh * .94, yg - vh * .42, $$('i', gente).flatMap((p, i) => {
      const a = (movil ? i % 3 : i) * .07;
      return [pista(p, [[a, { transform: `translateY(${i % 2 ? -102 : 102}%)` }, 'cubic-bezier(.2,.8,.3,1)'], [a + .36, { transform: 'none' }]]),
        pista($('img', p), [[a + .16, { transform: 'translateY(70%)' }, 'cubic-bezier(.2,.8,.3,1)'], [a + .42, { transform: 'translateY(0%) scale(.96,1.07)' }, 'ease-in-out'], [a + .5, { transform: 'scale(1.02,.98)' }, 'ease-in-out'], [a + .58, { transform: 'none' }]])];
    }));
    if (movil) escena(yg - vh * .8, yg + hg - vh * .1, [pista(gente, [[0, { transform: 'translateX(0px)' }], [1, { transform: `translateX(${Math.min(0, innerWidth - gente.offsetWidth)}px)` }]])]);

    // La flecha avanza y va plantando los pasos
    const camino = $('.camino'), yc = arriba(camino), hc = camino.offsetHeight;
    const pasos = $$('.pasos li'), llega = i => .06 + i * (movil ? .22 : .215);
    escena(yc - vh * .86, movil ? yc + hc - vh * .72 : yc - vh * .4, [
      pista($('.flecha i'), [[0, { transform: movil ? 'translateY(-100%)' : 'translateX(-100%)' }], [.9, { transform: movil ? 'translateY(0%)' : 'translateX(0%)' }]]),
      ...pasos.flatMap((li, i) => [
        pista($('.num', li), [[llega(i) - .06, { transform: 'translateY(-60%) rotate(-28deg) scale(.2)', opacity: 0 }, CAE], [llega(i) - .03, { opacity: 1 }], [llega(i) + .13, { transform: 'none', opacity: 1 }]]),
        ...[$('h3', li), $('p', li)].map((e, j) => pista(e, [[llega(i) + j * .03, { transform: 'translateY(26px)', opacity: 0 }, SALE], [llega(i) + .18 + j * .03, { transform: 'none', opacity: 1 }]]))
      ])
    ]);

    // La banda cruza, la hoja cae encima y de las respuestas y las redes se abre el perfil
    const plan = $('.planner'), yp = arriba(plan), yf = arriba($('.ficha-caja'));
    escena(yp - vh * .7, movil ? yf - vh * .5 : yp - vh * .06, [
      pista($('.per-banda'), [[.05, { clipPath: 'polygon(0% 0%,20% 0%,16% 100%,0% 100%)' }, 'cubic-bezier(.4,0,.3,1)'], [movil ? .4 : .5, { clipPath: 'polygon(0% 0%,104% 0%,100% 100%,0% 100%)' }]]),
      pista($('.ficha'), [[.18, { transform: `translate(${movil ? 12 : 26}%,46%) rotate(13deg)` }, 'cubic-bezier(.25,1.12,.4,1)'], [.78, { transform: 'none' }]]),
      pista($('.ficha-sombra'), [[.3, { transform: 'translate(20%,60%) rotate(-24deg)' }, SALE], [.92, { transform: 'rotate(-3.4deg)' }]])
    ]);
    $$('.ficha-dos>div').forEach(d => {
      const y = arriba(d);
      escena(y - vh * (movil ? .86 : .68), y - vh * (movil ? .6 : .43), $$('li', d).map((li, i) =>
        pista(li, [[i * .2, { transform: 'translateX(-18px)', opacity: 0 }, SALE], [.6 + i * .2, { transform: 'none', opacity: 1 }]])));
    });
    const per = $('.ficha-perfil'), ypf = arriba(per);
    escena(ypf - vh * (movil ? .92 : .82), ypf - vh * (movil ? .62 : .59), [
      pista(per, [[0, { clipPath: 'polygon(0% 0%,0% 0%,0% 4%,0% 4%)' }, FUERTE], [.42, { clipPath: 'polygon(0% 0%,100% 0%,100% 4%,0% 4%)' }, CAE], [.78, { clipPath: 'polygon(0% 0%,100% 0%,100% 100%,1.4% 100%)' }]]),
      ...[...per.children].map((e, i) => pista(e, [[.5 + i * .1, { transform: 'translateY(40%)', opacity: 0 }, SALE], [.88 + i * .12, { transform: 'none', opacity: 1 }]]))
    ]);

    // Se teje el numeral
    const yi = arriba($('.cierre'));
    const de = [[-190, 442], [760, 0], [190, -442], [-760, 0]];
    escena(yi - vh * .98, yi - vh * .42, $$('.iso g').map((g, i) => pista(g, [[i * .13, { transform: `translate(${de[i][0]}px,${de[i][1]}px)` }, 'cubic-bezier(.2,.8,.25,1)'], [.6 + i * .13, { transform: 'none' }]])));

    mover();
  }

  /* ---------- Lo que se mueve al tocar ---------- */
  const anda = (el, k, o) => el.animate(k, { duration: 420, easing: SALE, ...o });
  let soltar = null;
  window.cambiarAfiche = (sale, entra, lado) => {
    soltar?.(); // si venía otro cambio en camino, queda hecho
    eligio = true; mover();
    const filo = $('.af-filo'), d = chico.matches ? 26 : 11, ancho = chico.matches ? 16 : 7, L = piezas(entra), G = L.G;
    // Corte en diagonal: el afiche nuevo entra del lado del oficio elegido, con un filo rojo adelante
    const x0 = 100 + d + ancho, x1 = -d, de = x => lado > 0 ? x : 100 - x;
    const corte = (x, a) => `polygon(${[[x + d, 0], [a, 0], [a, 100], [x - d, 100]].map(([h, v]) => `${de(h).toFixed(1)}% ${lado > 0 ? v : 100 - v}%`).join(',')})`;
    const tira = x => `polygon(${[[x + d - ancho, 0], [x + d + .4, 0], [x - d + .4, 100], [x - d - ancho, 100]].map(([h, v]) => `${de(h).toFixed(1)}% ${lado > 0 ? v : 100 - v}%`).join(',')})`;
    const o = { duration: 470, easing: 'cubic-bezier(.6,0,.2,1)' };
    entra.classList.add('activo', 'entra');
    filo.style.visibility = 'visible';
    const tapa = entra.animate([{ clipPath: corte(x0, 160) }, { clipPath: corte(x1, 160) }], o);
    const todas = [tapa, filo.animate([{ clipPath: tira(x0) }, { clipPath: tira(x1 - ancho) }], o),
      sale.animate([{ transform: 'none' }, { transform: `translateX(${-5 * lado}%)` }], { ...o, fill: 'forwards' })];
    for (const z of L) todas.push(z.el.animate(z.cuadros.map(([offset, p, easing = 'linear']) => ({ offset, easing, ...p })), { delay: z.elige[0], duration: z.elige[1], fill: 'backwards' }));
    // Cuando cae la palabra gigante, tiembla la pared
    todas.push(entra.animate([{ transform: 'none' }, { transform: 'translate(-5px,8px)' }, { transform: 'translate(4px,-4px)' }, { transform: 'translate(-2px,2px)' }, { transform: 'none' }], { delay: G + 200, duration: 230 }));
    const listo = () => {
      sale.classList.remove('activo'); entra.classList.remove('entra');
      filo.style.visibility = '';
      todas[2].cancel();
    };
    soltar = () => { soltar = null; tapa.onfinish = null; listo(); todas.forEach(a => a.cancel()); };
    tapa.onfinish = listo;
  };

  // Con el mouse, las capas del afiche se corren un poco: el estallido para un lado, quien habla y lo que dice para el otro
  const pared = $('.afiches'), CAPAS = [['.a-est', -9, -5], ['.af-figura,.a-cinta,.a-mesa', 5, 0], ['.af-chica,.af-media,.af-gig', 10, 5], ['.af-hecha', -5, -3]];
  let hacia = [0, 0], va = [0, 0], moviendo = false;
  const correr = () => {
    va = va.map((v, i) => v + (hacia[i] - v) * .11);
    moviendo = Math.hypot(hacia[0] - va[0], hacia[1] - va[1]) > .002;
    if (!moviendo) va = [...hacia];
    for (const [s, x, y] of CAPAS) $$('.af.activo').forEach(a => $$(s, a).forEach(e => { e.style.translate = va[0] || va[1] ? `${(va[0] * x).toFixed(2)}px ${(va[1] * y).toFixed(2)}px` : ''; }));
    if (moviendo) requestAnimationFrame(correr);
  };
  const apuntar = (x, y) => { hacia = [x, y]; if (!moviendo) { moviendo = true; requestAnimationFrame(correr); } };
  pared.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || chico.matches) return;
    const r = pared.getBoundingClientRect();
    apuntar((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1);
  });
  pared.addEventListener('pointerleave', () => apuntar(0, 0));

  window.pasarLamina = (sale, ordenar) => {
    const va = anda(sale, [{ transform: 'none' }, { transform: 'translate(-64%,-5%) rotate(-13deg)' }], { duration: 240, easing: 'cubic-bezier(.4,0,.7,1)' });
    va.finished.then(() => {
      ordenar();
      anda(sale, [{ transform: 'translate(-64%,-5%) rotate(-13deg)' }, { transform: getComputedStyle(sale).transform }], { duration: 420 });
    }, ordenar);
  };

  // Quien elige un oficio o pide un ejemplo llega con el afiche ya armado
  const verAfiche = () => {
    if (!chico.matches) { if (scrollY < armado - 4) scrollTo({ top: armado, behavior: 'smooth' }); return; }
    // En el celular el afiche es más alto que la pantalla: se acomoda para que entren el dibujo y la frase, arriba de la barra
    const fin = innerHeight - $('.rubros').offsetHeight, a = $('.af.activo');
    const seVe = (q, cuanto) => { const r = $(q, a).getBoundingClientRect(); return (Math.min(r.bottom, fin) - Math.max(r.top, 0)) / r.height > cuanto; };
    if (!seVe('.af-escena', .7) || !seVe('.af-frase', .85)) scrollBy({ top: $('.af-frase', a).getBoundingClientRect().bottom - fin, behavior: 'smooth' });
  };
  $('.rubros').addEventListener('click', e => { if (e.target.closest('button')) { eligio = true; mover(); verAfiche(); } });
  $('.rubros').addEventListener('focusin', () => { if (!chico.matches) verAfiche(); });
  $$('a[href="#la-diferencia"]').forEach(a => a.addEventListener('click', e => {
    if (armado === null) return;
    e.preventDefault();
    const s = $('#la-diferencia');
    s.tabIndex = -1; s.focus({ preventScroll: true });
    history.pushState(null, '', '#la-diferencia');
    scrollTo({ top: armado, behavior: 'smooth' });
  }));

  /* ---------- Arranque ---------- */
  $$('.lineas').forEach(t => { t.innerHTML = t.innerHTML.split(/<br\s*\/?>/).map(l => `<span class="ren"><span>${l.trim()}</span></span>`).join(' '); });
  const mira = new IntersectionObserver(v => v.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); mira.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px', threshold: .15 });
  $$('.lineas,.cae,.formatos li,.tabla-caja').forEach(e => mira.observe(e));

  // Quien entra con /#la-diferencia llega con el afiche ya armado
  const directo = location.hash === '#la-diferencia' && performance.getEntriesByType('navigation')[0]?.type === 'navigate';
  let toco = false;
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { toco = true; }, { once: true, passive: true }));
  const ubicar = () => { if (directo && !toco) scrollTo({ top: armado, behavior: 'instant' }); };

  const letras = Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]);
  letras.then(() => {
    raiz.classList.add('lista');
    window.movimientoListo = true;
    if (scrollY < portada.offsetHeight * .5) entrada();
    armar();
    ubicar();
    addEventListener('scroll', mover, { passive: true });
    let ancho = innerWidth, alto = innerHeight, espera;
    addEventListener('resize', () => {
      // En el celular la barra del navegador cambia el alto a cada rato: eso no rearma nada
      if (innerWidth === ancho && (chico.matches || innerHeight === alto)) return;
      ancho = innerWidth; alto = innerHeight;
      clearTimeout(espera); espera = setTimeout(armar, 160);
    });
    addEventListener('load', () => { armar(); ubicar(); requestAnimationFrame(ubicar); }, { once: true });
  });
})();
