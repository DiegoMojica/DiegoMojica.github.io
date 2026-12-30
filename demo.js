// Chat y utilidades que comparten demo_citas.html y demo_menu.html. Todo es simulado: no envía mensajes reales.
const $ = id => document.getElementById(id);
const el = (etiqueta, props = {}, ...hijos) => {
  const e = Object.assign(document.createElement(etiqueta), props);
  e.append(...hijos);
  return e;
};
const datos = new URLSearchParams(location.hash.slice(1));
const negocio = datos.get("negocio") || "Tu negocio";
const dinero = n => "$" + n.toLocaleString("de-DE");
const ahora = () => new Date().toLocaleTimeString("es", {hour: "2-digit", minute: "2-digit"});
const limpio = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
const PAUSA = 800;

document.title = `${negocio}: demostración`;
document.querySelectorAll(".negocio").forEach(e => e.textContent = negocio);
document.querySelector(".inicial").textContent = negocio[0].toUpperCase();
onhashchange = () => location.reload();
$("reiniciar").onclick = () => location.reload();

function ver(vista) {
  document.body.dataset.vista = vista;
  document.querySelectorAll(".vistas button").forEach(b => {
    b.ariaPressed = b.value === vista;
    if (b.value === vista) b.classList.remove("aviso");
  });
  $("chat").scrollTop = $("chat").scrollHeight;
}
document.querySelectorAll(".vistas button").forEach(b => b.onclick = () => ver(b.value));
ver("cliente");

function agregar(nodo) {
  $("chat").append(nodo);
  $("chat").scrollTop = $("chat").scrollHeight;
}
const burbuja = (texto, clase = "") => agregar(el("div", {className: "burbuja " + clase}, texto, el("small", {textContent: ahora()})));
const momento = texto => agregar(el("p", {className: "momento", textContent: texto}));
const esperar = ms => new Promise(r => setTimeout(r, ms));

let cola = Promise.resolve();
// La cola mantiene el orden cuando el panel y la conversación escriben a la vez.
const bot = texto => cola = cola.then(async () => {
  const escribe = el("div", {className: "burbuja escribe", textContent: "Escribiendo…"});
  agregar(escribe);
  await esperar(PAUSA);
  escribe.remove();
  burbuja(texto);
});

let pendiente = null;
function responder(valor) {
  const {resolver} = pendiente;
  pendiente = null;
  $("opciones").replaceChildren();
  resolver(valor);
}
function esperarRespuesta(opciones = []) {
  $("opciones").replaceChildren(...opciones.map(o => el("button", {type: "button", textContent: o,
    onclick: () => { burbuja(o, "yo"); responder(o); }})));
  $("chat").scrollTop = $("chat").scrollHeight;
  return new Promise(resolver => pendiente = {opciones, resolver});
}
async function preguntar(texto, opciones) {
  await bot(texto);
  return esperarRespuesta(opciones);
}
$("escribir").onsubmit = e => {
  e.preventDefault();
  const campo = $("escribir").elements.texto, texto = campo.value.trim();
  if (!texto || !pendiente) return;
  campo.value = "";
  burbuja(texto, "yo");
  const {opciones} = pendiente, t = limpio(texto);
  if (!opciones.length) return responder(texto);
  const elegida = opciones.find(o => limpio(o).startsWith(t)) || opciones.find(o => limpio(o).includes(t));
  if (elegida) responder(elegida);
  else bot("No te entendí. Toca una de las opciones de abajo.");
};

function registrar(texto) {
  $("registro").querySelector(".libre")?.remove();
  $("registro").prepend(el("li", {className: "nuevo"}, el("time", {textContent: ahora()}), texto));
  if (document.body.dataset.vista === "cliente") document.querySelector(".vistas [value=negocio]").classList.add("aviso");
}
const cifras = pares => $("cifras").replaceChildren(...pares.map(([nombre, valor]) =>
  el("div", {}, el("b", {textContent: valor}), el("span", {textContent: nombre}))));

async function calificar() {
  const nota = await preguntar(`Gracias por elegir ${negocio}. ¿Cómo te fue?`, ["Excelente", "Bien", "Puede mejorar"]);
  registrar(`Opinión recibida: ${nota}`);
  await bot(nota === "Puede mejorar" ? "Gracias por decirlo. Le pasamos tu opinión al encargado." : "Nos alegra mucho. Te esperamos pronto.");
}
async function terminar() {
  momento("Fin de la demostración");
  await esperarRespuesta(["Empezar de nuevo"]);
  location.reload();
}
onresize = () => $("chat").scrollTop = $("chat").scrollHeight;
