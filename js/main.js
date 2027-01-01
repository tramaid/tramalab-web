/* TRAMALab: enlaces de WhatsApp, menú, rubros, carrusel y reels. El movimiento está en movimiento.js. */
(() => {
  'use strict';
  const $ = (s, d = document) => d.querySelector(s);
  const $$ = (s, d = document) => [...d.querySelectorAll(s)];

  // WhatsApp: el mensaje sale de data-wa
  $$('[data-wa]').forEach(a => {
    a.href += '?text=' + encodeURIComponent('Hola, TRAMALab. ' + a.dataset.wa);
    const texto = a.textContent.replace(/\s+/g, ' ').trim();
    a.setAttribute('aria-label', (/whatsapp/i.test(texto) ? texto : texto + ', por WhatsApp') + ' (abre otra pestaña)');
  });

  // Abierta con doble clic desde la carpeta, sin servidor, “brief/” mostraría la lista de archivos
  if (location.protocol === 'file:') $$('a[href="brief/"]').forEach(a => { a.href = 'brief/index.html'; });

  // El desplazamiento suave arranca con la página ya cargada: antes, un enlace directo (/#precios) erraba la sección
  addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('suave'), 300));

  // Cabeza: se guarda al bajar y vuelve al subir
  const cabeza = $('.cabeza'), boton = $('.abrir-menu'), menu = $('#menu');
  const abrir = si => {
    menu.classList.toggle('abierto', si);
    boton.setAttribute('aria-expanded', si);
    boton.setAttribute('aria-label', si ? 'Cerrar el menú' : 'Abrir el menú');
  };
  boton.addEventListener('click', () => abrir(!menu.classList.contains('abierto')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) abrir(false); });
  document.addEventListener('click', e => { if (!e.target.closest('.cabeza')) abrir(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('abierto')) { abrir(false); boton.focus(); }
  });
  // Con teclado: al salir de la cabeza, el menú no queda abierto tapando la página
  cabeza.addEventListener('focusout', e => { if (e.relatedTarget && !cabeza.contains(e.relatedTarget)) abrir(false); });

  // Al ir a una sección, para arriba o para abajo, la cabeza se guarda: si no, le tapa el rótulo
  let yendo = false, tope;
  const llegar = () => {
    if (!yendo) return;
    yendo = false; clearTimeout(tope);
    if (scrollY > 240) cabeza.classList.add('arriba');
  };
  addEventListener('scrollend', llegar);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && a.hash !== '#inicio' && a.hash !== '#principal') { yendo = true; clearTimeout(tope); tope = setTimeout(llegar, 2500); }
  });
  let antes = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (Math.abs(y - antes) < 6) return;
    cabeza.classList.toggle('arriba', (yendo || (y > antes && !cabeza.contains(document.activeElement))) && y > 240 && !menu.classList.contains('abierto'));
    antes = y;
  }, { passive: true });
  cabeza.addEventListener('focusin', () => cabeza.classList.remove('arriba'));

  // La diferencia: un afiche por oficio. Los siete están en la página; acá se elige cuál se ve
  const rubros = $$('.rubros button'), marcador = $('.marcador'), barra = $('.rubros');
  const pared = $('.afiches'), afiches = $$('.af', pared);
  let actual = afiches.findIndex(a => a.classList.contains('activo')), visto = actual; // el elegido y el que se ve
  // Los afiches que faltan se despiertan, y su figura se pide, cuando la sección está cerca: de a uno y en los ratos libres. Juntos, traban un celular lento
  const figura = a => {
    let img = $('.af-figura', a);
    a.classList.add('listo');
    if (!img) {
      img = new Image(1922, 740);
      img.className = 'af-figura'; img.decoding = 'async'; img.alt = a.dataset.alt; img.src = `assets/afiches/${a.dataset.dibujo}.svg`;
      $('.af-escena', a).append(img);
    }
    return img;
  };
  const libre = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 200);
  const pedir = i => {
    if (i >= afiches.length) return;
    libre(() => {
      const estaba = $('.af-figura', afiches[i]), img = figura(afiches[i]);
      if (estaba) return pedir(i + 1);
      img.onload = img.onerror = () => pedir(i + 1);
    });
  };
  new IntersectionObserver((v, o) => { if (v.some(e => e.isIntersecting)) { o.disconnect(); pedir(0); } }, { rootMargin: '500px 0px' }).observe(pared);
  const marcar = (b, saltar) => {
    marcador.style.transition = saltar ? 'none' : '';
    marcador.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`;
    marcador.style.width = b.offsetWidth + 'px';
    marcador.style.height = b.offsetHeight + 'px';
    // En el celular la barra se desliza: el elegido queda al medio
    if (barra.scrollWidth > barra.clientWidth) barra.scrollTo({ left: b.offsetLeft - (barra.clientWidth - b.offsetWidth) / 2, behavior: saltar ? 'instant' : 'smooth' });
  };
  marcar(rubros[actual], true);
  barra.classList.add('desliza');
  new ResizeObserver(() => marcar(rubros[actual], true)).observe(barra);
  document.fonts?.ready.then(() => marcar(rubros[actual], true));
  const elegir = (i, sentido) => { // sentido: 1 si pasa al siguiente, -1 al anterior; si no se dice, sale de la barra
    if (i === actual) return;
    const entra = afiches[i];
    actual = i;
    rubros.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
    marcar(rubros[i]);
    const limpio = s => $(s, entra).textContent.replace(/\s+/g, ' ').trim();
    $('#dicho').textContent = `${limpio('.af-lugar')}: ${limpio('.af-frase')}`;
    const poner = () => {
      if (i !== actual || i === visto) return;
      const sale = afiches[visto], lado = sentido || (i > visto ? 1 : -1);
      visto = i;
      if (window.cambiarAfiche) window.cambiarAfiche(sale, entra, lado);
      else afiches.forEach(a => a.classList.toggle('activo', a === entra));
    };
    // Si el dibujo todavía está viajando se lo espera un toque, no más
    Promise.race([figura(entra).decode().catch(() => {}), new Promise(r => setTimeout(r, 350))]).then(poner);
  };
  rubros.forEach((b, i) => b.addEventListener('click', () => elegir(i)));
  // Con las flechas del teclado, y con el dedo sobre el afiche, se pasa de uno a otro
  const vuelta = i => (i + afiches.length) % afiches.length;
  barra.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], i = rubros.indexOf(e.target);
    if (!d || i < 0) return;
    e.preventDefault();
    rubros[vuelta(i + d)].focus();
    elegir(vuelta(i + d), d);
  });
  let dedo = null;
  pared.addEventListener('touchstart', e => { const t = e.touches[0]; dedo = e.touches.length === 1 ? [t.clientX, t.clientY] : null; }, { passive: true });
  pared.addEventListener('touchend', e => {
    if (!dedo) return;
    const t = e.changedTouches[0], x = t.clientX - dedo[0], y = t.clientY - dedo[1];
    dedo = null;
    const d = x < 0 ? 1 : -1;
    if (Math.abs(x) > 48 && Math.abs(x) > Math.abs(y) * 1.6) elegir(vuelta(actual + d), d);
  }, { passive: true });

  // Carrusel: la lámina de adelante pasa atrás
  const mazo = $('.mazo'), laminas = $$('img', mazo), cuenta = $('.cuenta');
  let lamina = 0;
  const ordenar = () => laminas.forEach((img, i) => {
    const p = (i - lamina + laminas.length) % laminas.length;
    img.style.setProperty('--p', p);
    img.setAttribute('aria-hidden', p !== 0);
  });
  ordenar();
  mazo.addEventListener('click', () => {
    const sale = laminas[lamina];
    lamina = (lamina + 1) % laminas.length;
    cuenta.textContent = `Lámina ${lamina + 1} de ${laminas.length}`;
    // Lo que dice la lámina, para quien usa lector de pantalla
    const dice = document.createElement('span');
    dice.className = 'oculto'; dice.textContent = '. ' + laminas[lamina].alt;
    cuenta.append(dice);
    laminas.forEach(i => { i.loading = 'eager'; });
    window.pasarLamina ? window.pasarLamina(sale, ordenar) : ordenar();
  });

  // Reels: el video se carga recién cuando se pide
  const reels = {
    ciegas: { src: 'assets/pepperlabs/reel.mp4', titulo: 'Remarcar a ciegas',
      texto: '“Cambiaron 40 precios.” Una góndola dibujada: “Remarcar a ciegas”, y una etiqueta queda con el precio viejo. En la pantalla del sistema: “El sistema se acuerda por vos. Cada cambio de precio queda anotado.” Las etiquetas pasan a una hoja: “Tildás e imprimís.” Cierra con el logo de PepperLabs: “Cada número sabe de dónde vino.”' },
    mesa: { src: 'assets/pepperlabs/reel-mesa7.mp4', titulo: 'La mesa 7 pide la cuenta',
      texto: '“La mesa 7 pide la cuenta. Dividida en tres.” En la pantalla del sistema se ve el salón, con la mesa 7 marcada. “La comanda sale sola en la cocina.” “Dividís la cuenta”: cada plato va a una de las tres partes. “Cobrás, y ya está todo”: ticket emitido, mesa libre, stock actualizado y caja. Cierra con el logo de PepperLabs: “Y encima, lo que hace tu rubro.”' }
  };
  const visor = $('#visor'), video = $('#visor-video'), error = $('.visor-error');
  $$('[data-reel]').forEach(b => b.addEventListener('click', () => {
    const r = reels[b.dataset.reel];
    $('#visor-titulo').textContent = r.titulo;
    $('#visor-texto').textContent = r.texto;
    video.setAttribute('aria-label', 'Reel: ' + r.titulo);
    error.hidden = true;
    video.src = r.src;
    visor.showModal();
    document.documentElement.style.overflow = 'hidden';
    video.play().catch(() => {});
  }));
  video.addEventListener('error', () => { if (visor.open) error.hidden = false; });
  $('.visor-cerrar').addEventListener('click', () => visor.close());
  visor.addEventListener('click', e => { if (e.target === visor) visor.close(); });
  visor.addEventListener('close', () => {
    video.pause(); video.removeAttribute('src'); video.load();
    $('details', visor).open = false;
    document.documentElement.style.overflow = '';
  });
})();
