// El brief para clientes nuevos. Lo escrito queda en este navegador hasta que se envía; de la web lo retira TRAMALab Planner.
// Para cambiar una pregunta alcanza con tocar PASOS. “id” es la llave con la que se guarda: no repetirla.
// “titulo” va en dos tiempos, como los afiches de la web: el renglón tranquilo y lo que se dice fuerte. “quien” es el personaje (assets/afiches/).
const BUZON = "api/enviar"; // queda en /brief/api/enviar
const ESPERA_MS = 20000;
const LLAVE = "tramalab-brief-1";
const MAXIMO = 600;

const PASOS = [
  {
    nombre: "Tu negocio", titulo: ["Contanos de", "tu negocio."], quien: "ropa",
    bajada: "Primero tus datos y después 12 preguntas. Con frases cortas alcanza.",
    preguntas: [
      { id: "negocio", tipo: "corto", texto: "¿Cómo se llama tu negocio?", pista: "Si trabajás con tu nombre, poné ese.", obligatoria: "Escribí el nombre de tu negocio.", llenar: "organization" },
      { id: "persona", tipo: "corto", texto: "¿Y vos, cómo te llamás?", obligatoria: "Escribí tu nombre.", llenar: "name" },
      { id: "contacto", tipo: "corto", texto: "¿A qué WhatsApp o mail te contestamos?", pista: "Es para hablar con vos. No se publica.", obligatoria: "Dejanos un WhatsApp o un mail." },
      { id: "links", tipo: "corto", texto: "Tu Instagram y tu web", pista: "Pegá los enlaces o los nombres, si tenés." },
      { id: "vende", texto: "¿Qué vendés o qué servicio das?", pista: "Contalo como se lo dirías a alguien que te pregunta por primera vez.", obligatoria: "Contanos qué vendés o qué servicio das." },
      { id: "compran", texto: "¿Cómo te compran o te consultan?", pista: "Marcá todas las que van.", opciones: ["En el local", "Por WhatsApp", "En la tienda online", "Con turno", "A domicilio", "Por Mercado Libre"], otro: "¿De otra forma?", obligatoria: "Marcá al menos una o escribí otra." },
      { id: "datos", texto: "¿Qué datos podemos publicar?", pista: "Dirección o zona, horarios, teléfono, medios de pago, envíos. Solo vamos a publicar lo que pongas acá." },
      { id: "primero", texto: "¿Qué querés que se conozca primero?", pista: "Uno, dos o tres productos o servicios, y por qué esos.", obligatoria: "Contanos al menos uno." },
    ],
  },
  {
    nombre: "Tus clientes", titulo: ["Ahora,", "tus clientes."], quien: "barberia",
    bajada: "De acá salen las mejores ideas. Si te acordás de frases que te dijeron, escribilas tal cual.",
    preguntas: [
      { id: "quien", texto: "¿Quién te compra hoy? ¿A quién más querés llegar?", pista: "Pensá en una persona concreta: qué edad tiene, a qué se dedica, qué necesita.", obligatoria: "Contanos quién te compra." },
      { id: "preguntan", texto: "¿Qué te preguntan siempre antes de comprar?", pista: "Las dudas de todos los días, aunque te parezcan obvias, y qué les contestás.", obligatoria: "Escribí al menos una pregunta que te hagan." },
      { id: "eligen", texto: "¿Por qué te eligen a vos?", pista: "Qué hacés distinto, o qué te agradecen.", obligatoria: "Contanos por qué te eligen." },
    ],
  },
  {
    nombre: "Lo que buscás", titulo: ["Qué querés", "que pase."], quien: "arquitectura",
    bajada: "Así sabemos para qué publicamos.",
    preguntas: [
      { id: "objetivo", texto: "Cuando alguien ve tus redes, ¿qué querés que haga?", pista: "Elegí una o dos, las más importantes.", opciones: ["Que me escriba", "Que venga al local", "Que compre online", "Que saque un turno", "Que pida un presupuesto", "Que me conozca"], otro: "¿Algo más?", obligatoria: "Marcá al menos una o escribí otra." },
      { id: "fechas", texto: "¿Qué se viene en los próximos meses?", pista: "Lanzamientos, temporada alta, un aniversario, una fecha que no puede faltar." },
    ],
  },
  {
    nombre: "Tu estilo", titulo: ["Tu manera", "de hablar."], quien: "odontologia",
    bajada: "Queremos que suene a vos.",
    preguntas: [
      { id: "habla", texto: "¿Cómo le hablás a un cliente?", pista: "Escribí dos o tres frases que digas siempre, como te salen.", obligatoria: "Escribí al menos una frase tuya." },
      { id: "evitar", texto: "¿Qué no querés que digamos o mostremos?", pista: "Temas, palabras o promesas. Y si tu rubro tiene que llevar alguna leyenda legal, ponela acá." },
      { id: "material", texto: "¿Con qué contamos para trabajar?", pista: "Marcá lo que tengas.", opciones: ["Logo", "Manual de marca", "Fotos propias", "Videos propios", "Podemos grabar en el lugar", "Alguien puede salir en cámara"], otro: "Enlaces a tus archivos o a cuentas que te gusten" },
    ],
  },
];
const REPASO = PASOS.length;
const PARA_REVISAR = { titulo: ["Revisalo", "y envialo."], bajada: "Si algo no quedó bien, lo cambiás y volvés.", quien: "cosmetologia" };

const $ = (s) => document.querySelector(s);
const formulario = $("#brief");
const seguro = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

let respuestas = {};
try { respuestas = JSON.parse(localStorage.getItem(LLAVE)) ?? {}; } catch { /* sin guardado, el brief anda igual */ }
const guardar = () => { try { localStorage.setItem(LLAVE, JSON.stringify(respuestas)); } catch { /* ídem */ } };

const de = (q) => ({ texto: "", marcadas: [], ...respuestas[q.id] });
const contestada = (q) => Boolean(de(q).texto.trim() || de(q).marcadas.length);
const completo = (paso) => paso.preguntas.every((q) => !q.obligatoria || contestada(q));
const enPalabras = (q) => [de(q).marcadas.join(", "), de(q).texto.trim()].filter(Boolean).join("\n");
// El primer paso al que le falta algo obligatorio, o el repaso.
const hastaDonde = () => { const i = PASOS.findIndex((p) => !completo(p)); return i < 0 ? REPASO : i; };

// Lo que se envía y también lo que se descarga: el Planner lee los dos igual. Los datos van aparte de las 12 preguntas.
const DATOS = ["negocio", "persona", "contacto", "links"];
const NUMERO = Object.fromEntries(PASOS.flatMap((p) => p.preguntas).filter((q) => !DATOS.includes(q.id)).map((q, i) => [q.id, String(i + 1).padStart(2, "0")]));
function paquete() {
  const todas = PASOS.flatMap((p) => p.preguntas);
  respuestas.envio ??= crypto.randomUUID?.() ?? `brief-${Date.now()}-${Math.random().toString(36).slice(2)}`; // el mismo si se reintenta: no llega dos veces
  guardar();
  return {
    tipo: "tramalab-brief", formato: 1, id: respuestas.envio, enviado: new Date().toISOString(),
    datos: Object.fromEntries(DATOS.map((id) => [id, de({ id }).texto.trim()])),
    respuestas: todas.filter((q) => !DATOS.includes(q.id) && contestada(q)).map((q) => ({ id: q.id, pregunta: q.texto, respuesta: enPalabras(q) })),
  };
}

const TILDE = '<svg class="tilde" aria-hidden="true"><use href="#tilde"/></svg>';
const FLECHA = '<svg class="fl" aria-hidden="true"><use href="#fl-e"/></svg>';
function campo(q) {
  const r = de(q);
  const opcional = q.obligatoria ? "" : " <small>(opcional)</small>";
  const describen = [q.pista && `${q.id}-pista`, `${q.id}-error`].filter(Boolean).join(" ");
  const pista = q.pista ? `<p class="pista" id="${q.id}-pista">${q.pista}</p>` : "";
  const error = `<p class="error" id="${q.id}-error" hidden></p>`;
  const caja = q.tipo === "corto"
    ? `<input class="escribir" id="${q.id}" type="text" maxlength="200" value="${seguro(r.texto)}" autocomplete="${q.llenar ?? "off"}" aria-describedby="${describen}">`
    : `<textarea class="escribir" id="${q.id}" rows="3" maxlength="${MAXIMO}" aria-describedby="${describen}">${seguro(r.texto)}</textarea>`;
  const clase = `campo${DATOS.includes(q.id) ? " dato" : ""}${contestada(q) ? " hecha" : ""}`;
  const numero = NUMERO[q.id] ? `<span class="numero" aria-hidden="true">${NUMERO[q.id]}</span>` : "";
  if (!q.opciones) return `<div class="${clase}" id="${q.id}-campo">${numero}<label class="pregunta" for="${q.id}">${enPantalla(q)}${opcional}</label>${pista}${caja}${error}</div>`;
  const opciones = q.opciones.map((o) => `<label><input type="checkbox" name="${q.id}" value="${seguro(o)}"${r.marcadas.includes(o) ? " checked" : ""}><span>${TILDE}${o}</span></label>`).join("");
  return `<div class="${clase}" id="${q.id}-campo" role="group" aria-labelledby="${q.id}-pregunta" aria-describedby="${describen}">${numero}<p class="pregunta" id="${q.id}-pregunta">${q.texto}${opcional}</p>${pista}<div class="opciones">${opciones}</div>
    <label class="rotulo" for="${q.id}">${q.otro}</label><input class="escribir" id="${q.id}" type="text" maxlength="300" value="${seguro(r.texto)}" autocomplete="off">${error}</div>`;
}

const enPantalla = (q) => q.texto.replace("¿A ", "¿A&nbsp;"); // para que la “A” no quede sola al final del renglón
const camposHtml = (preguntas) => {
  const datos = preguntas.filter((q) => DATOS.includes(q.id)).map(campo).join("");
  return (datos && `<div class="datos">${datos}</div>`) + preguntas.filter((q) => !DATOS.includes(q.id)).map(campo).join("");
};
const pasoHtml = (i) => `<div class="campos">${camposHtml(PASOS[i].preguntas)}</div>
  <div class="botones">${i ? `<a class="boton linea" href="#${i}">Volver</a>` : ""}<button type="submit" class="boton">${i === REPASO - 1 ? "Ver cómo quedó" : "Seguir"}${FLECHA}</button></div>`;

const repasoHtml = () => `<div class="enviar">
    <button type="submit" class="boton rojo" id="mandar">Enviar a TRAMALab${FLECHA}</button>
    <div class="enviado" id="fallo" role="alert" hidden></div>
  </div>
  ${PASOS.map((p, i) => `<section class="repaso"><div class="repaso-alto"><h2>${p.nombre}</h2><a class="enlace" href="#${i + 1}" aria-label="Cambiar ${p.nombre.toLowerCase()}">Cambiar</a></div>
    <dl>${p.preguntas.map((q) => `<dt>${NUMERO[q.id] ? `<b aria-hidden="true">${NUMERO[q.id]}</b>` : ""}${q.texto}</dt><dd${contestada(q) ? "" : ' class="vacia"'}>${contestada(q) ? seguro(enPalabras(q)) : "Sin contestar"}</dd>`).join("")}</dl></section>`).join("")}
  <div class="al-pie"><p class="nota">Tus respuestas están solo en este navegador hasta que las envíes.</p><button type="button" class="enlace" data-hacer="borrar">Borrar todo</button></div>`;

const afiche = (quien) => `../assets/afiches/${quien}.svg`;
function titular([dice, grito]) {
  $("#titulo").innerHTML = `<span class="dice">${dice}</span> <span class="grito">${grito.split(" ").map((p) => `<span>${p}</span>`).join(" ")}</span>`;
}

let actual = -1;
let enviando = false;
function mostrar(i, conFoco) {
  actual = i;
  const repaso = i === REPASO;
  const cartel = repaso ? PARA_REVISAR : PASOS[i];
  document.body.dataset.paso = repaso ? "revisar" : i + 1;
  titular(cartel.titulo);
  $("#bajada").textContent = cartel.bajada;
  const figura = $("#figura");
  figura.onload = () => { figura.style.visibility = ""; };
  figura.src = afiche(cartel.quien);
  if (!figura.complete) figura.style.visibility = "hidden"; // con conexión lenta, que no quede el personaje del paso anterior
  if (!repaso) new Image().src = afiche((PASOS[i + 1] ?? PARA_REVISAR).quien); // la del paso que sigue, para que ya esté
  $("#paso").textContent = repaso ? "Ya está completo" : `Paso ${i + 1} de ${REPASO}`;
  document.title = `${repaso ? "Revisalo y envialo" : PASOS[i].nombre} | Brief de TRAMALab`;
  formulario.innerHTML = repaso ? repasoHtml() : pasoHtml(i);
  document.querySelectorAll(".tira").forEach((t, n) => t.classList.toggle("lista", n < i));
  if (conFoco) entrar(); else document.body.classList.add("entra");
}
function entrar() {
  document.body.classList.remove("entra");
  void document.body.offsetWidth; // para que la entrada vuelva a correr
  document.body.classList.add("entra");
  scrollTo(0, 0);
  $("#titulo").focus({ preventScroll: true });
}
// La dirección dice el paso (#1 a #4, #revisar), así la flecha del navegador funciona. No deja saltear lo obligatorio.
function ir(conFoco = true) {
  const pedido = location.hash === "#revisar" ? REPASO : Math.max(0, (Number(location.hash.slice(1)) || 1) - 1);
  const i = Math.min(pedido, hastaDonde());
  if (i !== pedido) history.replaceState(null, "", `#${i + 1}`);
  mostrar(i, conFoco);
}

const preguntaDe = (el) => PASOS[actual]?.preguntas.find((q) => q.id === (el.name || el.id));
function avisar(q, texto) {
  $(`#${q.id}-error`).textContent = texto;
  $(`#${q.id}-error`).hidden = !texto;
  if (texto) $(`#${q.id}`).setAttribute("aria-invalid", "true"); else $(`#${q.id}`).removeAttribute("aria-invalid");
}
formulario.addEventListener("input", (e) => {
  const q = preguntaDe(e.target);
  if (!q) return;
  delete respuestas.envio; // si cambió algo después de un intento, es otro envío
  respuestas[q.id] = { texto: $(`#${q.id}`).value, marcadas: [...formulario.querySelectorAll(`[name="${q.id}"]:checked`)].map((c) => c.value) };
  guardar();
  $(`#${q.id}-campo`).classList.toggle("hecha", contestada(q));
  if (contestada(q)) avisar(q, "");
});
formulario.addEventListener("submit", (e) => {
  e.preventDefault();
  if (actual === REPASO) return llego(); // muestra: acá no se envía nada
  const faltan = PASOS[actual].preguntas.filter((q) => q.obligatoria && !contestada(q));
  faltan.forEach((q) => avisar(q, q.obligatoria));
  if (faltan.length) {
    const [q] = faltan;
    (q.opciones ? formulario.querySelector(`[name="${q.id}"]`) : $(`#${q.id}`)).focus();
    $("#voz").textContent = faltan.length === 1 ? "Falta una respuesta." : `Faltan ${faltan.length} respuestas.`;
    return;
  }
  location.hash = actual + 1 === REPASO ? "revisar" : String(actual + 2);
});

const MOTIVOS = {
  429: "Se enviaron varios briefs desde esta conexión. Probá de nuevo en una hora.",
  red: "No se pudo enviar. Fijate si tenés internet y probá de nuevo.",
};
async function enviar() {
  if (enviando) return;
  enviando = true;
  const boton = $("#mandar");
  const fallo = $("#fallo");
  boton.textContent = "Enviando…";
  boton.setAttribute("aria-disabled", "true");
  fallo.hidden = true;
  let motivo = null;
  try {
    const r = await fetch(BUZON, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(paquete()), signal: AbortSignal.timeout(ESPERA_MS) });
    // Tiene que contestar el buzón: un 200 de otra página no quiere decir que haya llegado.
    if (!r.ok || (await r.json()).ok !== true) motivo = MOTIVOS[r.status] ?? "Hubo un problema de nuestro lado. Probá de nuevo en un rato.";
  } catch { motivo = MOTIVOS.red; }
  enviando = false;
  if (!motivo) return llego();
  if (!boton.isConnected) return; // mientras tanto se fue a otro paso
  boton.textContent = "Probar de nuevo";
  boton.removeAttribute("aria-disabled");
  fallo.innerHTML = `<p><b>${motivo}</b> Tus respuestas siguen acá. También podés descargarlas y mandarnos el archivo.</p><button type="button" class="enlace" data-hacer="descargar">Descargar mis respuestas</button>`;
  fallo.hidden = false;
}
// Ya está en la web: acá no queda nada guardado, por si la compu es de otro.
function llego() {
  const nombre = de({ id: "persona" }).texto.trim();
  respuestas = {};
  try { localStorage.removeItem(LLAVE); } catch { /* ídem */ }
  history.replaceState(null, "", location.pathname);
  document.body.dataset.paso = "enviado";
  titular(["Listo,", "ya nos llegó."]);
  $("#bajada").textContent = `Así se ve cuando llega, ${nombre}. Como esto es una muestra, no se envió nada.`;
  $("#paso").textContent = "Enviado";
  document.title = "Listo, ya nos llegó | Brief de TRAMALab";
  formulario.innerHTML = '<div class="botones"><a class="boton" href="../">Ir a la web de TRAMALab' + FLECHA + "</a></div>";
  // El numeral, que se tejió de a una tira por paso, se teje entero en grande
  const grande = $("#tejido").cloneNode(true);
  grande.removeAttribute("id");
  grande.querySelector("defs").remove();
  $(".figura").replaceChildren(grande);
  document.querySelectorAll(".avance .tira").forEach((t) => t.classList.add("lista"));
  grande.querySelectorAll(".tira").forEach((t) => t.classList.remove("lista"));
  entrar();
  requestAnimationFrame(() => requestAnimationFrame(() => grande.querySelectorAll(".tira").forEach((t) => t.classList.add("lista"))));
}
function descargar() {
  const p = paquete();
  const nombre = p.datos.negocio.normalize("NFD").replace(/\p{M}/gu, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "tramalab";
  const enlace = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: "application/json" })), download: `brief-${nombre}.json` });
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 10000);
}
formulario.addEventListener("click", (e) => {
  const boton = e.target.closest("[data-hacer]");
  if (boton?.dataset.hacer === "descargar") descargar();
  if (boton?.dataset.hacer === "borrar" && confirm("¿Borramos todas tus respuestas? No se pueden recuperar.")) {
    respuestas = {};
    try { localStorage.removeItem(LLAVE); } catch { /* ídem */ }
    if (location.hash === "#1") ir(); else location.hash = "1";
  }
});
addEventListener("hashchange", () => ir());
ir(false);
