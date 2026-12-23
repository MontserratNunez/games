const canvas = document.getElementById('juego');
const ctx = canvas.getContext('2d');

const FRUTAS = ['o', '@', '&', 'Q'];
const BOMBA = '*';
const VIDAS_INICIALES = 3;
const PROBABILIDAD_BOMBA = 0.25;
const RADIO_OBJETO = 20;

const canasta = { x: 0, y: canvas.height - 60, ancho: 90, alto: 36, velocidad: 420 };
const boton = { x: canvas.width / 2 - 90, y: 380, ancho: 180, alto: 52 };
const teclas = { izquierda: false, derecha: false };

let estado = 'inicio'; // 'inicio' | 'jugando' | 'fin'
let objetos = [];
let puntaje = 0;
let vidas = VIDAS_INICIALES;
let esperaSiguiente = 0;
let ultimoTiempo = 0;

function reiniciar() {
  objetos = [];
  puntaje = 0;
  vidas = VIDAS_INICIALES;
  esperaSiguiente = 0;
  canasta.x = (canvas.width - canasta.ancho) / 2;
}

function empezar() {
  reiniciar();
  estado = 'jugando';
}

function crearObjeto() {
  const esBomba = Math.random() < PROBABILIDAD_BOMBA;
  objetos.push({
    x: RADIO_OBJETO + Math.random() * (canvas.width - 2 * RADIO_OBJETO),
    y: -RADIO_OBJETO,
    esBomba,
    icono: esBomba ? BOMBA : FRUTAS[Math.floor(Math.random() * FRUTAS.length)],
  });
}

function limitarCanasta() {
  canasta.x = Math.max(0, Math.min(canvas.width - canasta.ancho, canasta.x));
}

function tocaCanasta(o) {
  return o.y + RADIO_OBJETO >= canasta.y &&
         o.y - RADIO_OBJETO <= canasta.y + canasta.alto &&
         o.x + RADIO_OBJETO / 2 >= canasta.x &&
         o.x - RADIO_OBJETO / 2 <= canasta.x + canasta.ancho;
}

function actualizar(dt) {
  const direccion = (teclas.derecha ? 1 : 0) - (teclas.izquierda ? 1 : 0);
  canasta.x += direccion * canasta.velocidad * dt;
  limitarCanasta();

  // La dificultad sube con el puntaje, con un tope para que siga siendo jugable
  const velocidadCaida = Math.min(180 + puntaje * 8, 520);
  const intervalo = Math.max(0.9 - puntaje * 0.015, 0.35);

  esperaSiguiente -= dt;
  if (esperaSiguiente <= 0) {
    crearObjeto();
    esperaSiguiente = intervalo;
  }

  objetos = objetos.filter((o) => {
    o.y += velocidadCaida * dt;
    if (tocaCanasta(o)) {
      if (o.esBomba) vidas -= 1;
      else puntaje += 1;
      return false;
    }
    return o.y - RADIO_OBJETO < canvas.height;
  });

  if (vidas <= 0) estado = 'fin';
}

function texto(contenido, x, y, tamano, color = COLORES.tinta, alineacion = 'center') {
  ctx.font = `bold ${tamano}px monospace`;
  ctx.fillStyle = color;
  ctx.textAlign = alineacion;
  ctx.textBaseline = 'middle';
  ctx.fillText(contenido, x, y);
}

function dibujarCanasta() {
  const { x, y, ancho, alto } = canasta;
  ctx.font = 'bold 28px monospace';
  ctx.fillStyle = COLORES.tinta;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // el último argumento ajusta el dibujo al ancho real de la canasta
  ctx.fillText('\\_____/', x + ancho / 2, y + alto / 2, ancho);
}

function dibujarPantalla(titulo, detalle, etiquetaBoton) {
  ctx.fillStyle = COLORES.fondo;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  texto(titulo, canvas.width / 2, 240, 40);
  texto(detalle, canvas.width / 2, 310, 22);
  ctx.strokeStyle = COLORES.tinta;
  ctx.lineWidth = 2;
  ctx.strokeRect(boton.x, boton.y, boton.ancho, boton.alto);
  texto(`[ ${etiquetaBoton} ]`, canvas.width / 2, boton.y + boton.alto / 2, 22);
}

function dibujar() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  texto('='.repeat(40), canvas.width / 2, canvas.height - 12, 22);

  for (const o of objetos) {
    texto(o.icono, o.x, o.y, RADIO_OBJETO * 2);
  }
  dibujarCanasta();

  texto(`Puntos: ${puntaje}`, 14, 26, 22, COLORES.tinta, 'left');
  texto(`Vidas: ${'<3 '.repeat(Math.max(vidas, 0)).trim()}`, canvas.width - 14, 26, 22, COLORES.tinta, 'right');

  if (estado === 'inicio') dibujarPantalla('¿Listo?', 'Fruta o @ & Q: +1  Bomba *: -1', 'Jugar');
  if (estado === 'fin') dibujarPantalla('Fin del juego', `Puntaje: ${puntaje}`, 'Reiniciar');
}

function bucle(tiempo) {
  // El tope evita saltos grandes al volver de otra pestaña
  const dt = Math.min((tiempo - ultimoTiempo) / 1000, 0.05);
  ultimoTiempo = tiempo;
  if (estado === 'jugando') actualizar(dt);
  dibujar();
  requestAnimationFrame(bucle);
}

// Convierte la posición del puntero a coordenadas del canvas
function posicion(evento) {
  const marco = canvas.getBoundingClientRect();
  return {
    x: (evento.clientX - marco.left) * (canvas.width / marco.width),
    y: (evento.clientY - marco.top) * (canvas.height / marco.height),
  };
}

function moverConPuntero(evento) {
  if (estado !== 'jugando') return;
  canasta.x = posicion(evento).x - canasta.ancho / 2;
  limitarCanasta();
}

canvas.addEventListener('pointermove', moverConPuntero);

canvas.addEventListener('pointerdown', (evento) => {
  if (estado === 'jugando') {
    moverConPuntero(evento);
    return;
  }
  const p = posicion(evento);
  if (p.x >= boton.x && p.x <= boton.x + boton.ancho &&
      p.y >= boton.y && p.y <= boton.y + boton.alto) {
    empezar();
  }
});

function tecla(evento, presionada) {
  const nombre = evento.key.toLowerCase();
  if (nombre === 'arrowleft' || nombre === 'a') teclas.izquierda = presionada;
  else if (nombre === 'arrowright' || nombre === 'd') teclas.derecha = presionada;
  else return;
  evento.preventDefault();
}

window.addEventListener('keydown', (evento) => {
  if (estado !== 'jugando' && (evento.key === 'Enter' || evento.key === ' ')) {
    evento.preventDefault();
    empezar();
    return;
  }
  tecla(evento, true);
});
window.addEventListener('keyup', (evento) => tecla(evento, false));
window.addEventListener('blur', () => { teclas.izquierda = teclas.derecha = false; });

reiniciar();
requestAnimationFrame(bucle);
