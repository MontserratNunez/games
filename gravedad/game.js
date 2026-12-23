const canvas = document.getElementById('juego');
const ctx = canvas.getContext('2d');

const TECHO = 56;
const PISO = canvas.height - 28;
const GRAVEDAD = 2600;
const CELDA_ANCHO = 18;
const CELDA_ALTO = 26;
const VELOCIDAD_INICIAL = 240;
const VELOCIDAD_MAXIMA = 520;
const PIXELES_POR_METRO = 20;
const ESPERA_REINICIO = 0.6; // evita reiniciar sin querer justo al chocar

const jugador = { x: 90, y: 0, ancho: 18, alto: 28, vy: 0, sentido: 1 }; // sentido: 1 = abajo, -1 = arriba

// Tiempo que tarda en cruzar del piso al techo
const TIEMPO_CRUCE = Math.sqrt((2 * (PISO - TECHO - jugador.alto)) / GRAVEDAD);

let estado = 'inicio'; // 'inicio' | 'jugando' | 'fin'
let obstaculos = [];
let velocidad = VELOCIDAD_INICIAL;
let recorrido = 0;
let distanciaSiguiente = 0; // píxeles que faltan para el próximo obstáculo
let tiempoJugado = 0;
let tiempoFin = 0;
let ultimoTiempo = 0;

function reiniciar() {
  obstaculos = [];
  velocidad = VELOCIDAD_INICIAL;
  recorrido = 0;
  distanciaSiguiente = 0;
  tiempoJugado = 0;
  tiempoFin = 0;
  jugador.sentido = 1;
  jugador.vy = 0;
  jugador.y = PISO - jugador.alto;
}

function empezar() {
  reiniciar();
  estado = 'jugando';
}

function enSuperficie() {
  return jugador.sentido === 1
    ? jugador.y >= PISO - jugador.alto
    : jugador.y <= TECHO;
}

// Acción única del juego: Espacio, clic o toque
function accion() {
  if (estado === 'jugando') {
    if (enSuperficie()) jugador.sentido *= -1;
  } else if (estado === 'inicio' || tiempoFin >= ESPERA_REINICIO) {
    empezar();
  }
}

function crearObstaculo() {
  const columnas = 1 + Math.floor(Math.random() * 3);
  const filas = 1 + Math.floor(Math.random() * 3);
  const enTecho = Math.random() < 0.5;
  const alto = filas * CELDA_ALTO;
  const obstaculo = {
    x: canvas.width,
    y: enTecho ? TECHO : PISO - alto,
    ancho: columnas * CELDA_ANCHO,
    alto,
    columnas,
    filas,
  };
  obstaculos.push(obstaculo);

  // El hueco siempre alcanza para cruzar al otro lado, más un margen para reaccionar
  const huecoMinimo = velocidad * (TIEMPO_CRUCE + 0.2);
  distanciaSiguiente = obstaculo.ancho + huecoMinimo + Math.random() * 220;
}

function chocan(a, b) {
  return a.x < b.x + b.ancho && a.x + a.ancho > b.x &&
         a.y < b.y + b.alto && a.y + a.alto > b.y;
}

function actualizar(dt) {
  tiempoJugado += dt;
  velocidad = Math.min(VELOCIDAD_INICIAL + tiempoJugado * 4, VELOCIDAD_MAXIMA);
  const avance = velocidad * dt;
  recorrido += avance;

  jugador.vy += GRAVEDAD * jugador.sentido * dt;
  jugador.y += jugador.vy * dt;
  if (jugador.y >= PISO - jugador.alto) { jugador.y = PISO - jugador.alto; jugador.vy = 0; }
  if (jugador.y <= TECHO) { jugador.y = TECHO; jugador.vy = 0; }

  for (const o of obstaculos) o.x -= avance;
  obstaculos = obstaculos.filter((o) => o.x + o.ancho > 0);

  distanciaSiguiente -= avance;
  if (distanciaSiguiente <= 0) crearObstaculo();

  if (obstaculos.some((o) => chocan(jugador, o))) {
    estado = 'fin';
    tiempoFin = 0;
  }
}

function metros() {
  return Math.floor(recorrido / PIXELES_POR_METRO);
}

function texto(contenido, x, y, tamano, alineacion = 'center') {
  ctx.font = `bold ${tamano}px monospace`;
  ctx.fillStyle = COLORES.tinta;
  ctx.textAlign = alineacion;
  ctx.textBaseline = 'middle';
  ctx.fillText(contenido, x, y);
}

// Línea de "=" que se desplaza para dar sensación de avance
function dibujarSuperficie(y) {
  ctx.font = 'bold 18px monospace';
  const paso = ctx.measureText('=- ').width;
  const inicio = -(recorrido % paso);
  ctx.fillStyle = COLORES.tinta;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('=- '.repeat(Math.ceil(canvas.width / paso) + 2), inicio, y);
}

function dibujarJugador() {
  const cx = jugador.x + jugador.ancho / 2;
  const cy = jugador.y + jugador.alto / 2;
  ctx.save();
  ctx.translate(cx, cy);
  if (jugador.sentido === -1) ctx.scale(1, -1); // de cabeza en el techo
  texto('@', 0, 0, 30);
  ctx.restore();
}

function dibujarObstaculo(o) {
  for (let f = 0; f < o.filas; f++) {
    for (let c = 0; c < o.columnas; c++) {
      texto('#', o.x + (c + 0.5) * CELDA_ANCHO, o.y + (f + 0.5) * CELDA_ALTO, 28);
    }
  }
}

function dibujarPantalla(titulo, detalle, etiquetaBoton) {
  ctx.fillStyle = COLORES.fondo;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  texto(titulo, canvas.width / 2, 80, 52);
  texto(detalle, canvas.width / 2, 155, 27);
  texto(`[ ${etiquetaBoton} ]`, canvas.width / 2, 240, 32);
}

function dibujar() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  dibujarSuperficie(TECHO - 10);
  dibujarSuperficie(PISO + 10);
  obstaculos.forEach(dibujarObstaculo);
  dibujarJugador();
  texto(`Distancia: ${metros()} m`, 12, 22, 28, 'left');

  if (estado === 'inicio') dibujarPantalla('¿Listo?', 'Espacio, clic o toque: invertir gravedad', 'Jugar');
  if (estado === 'fin') dibujarPantalla('Fin del juego', `Distancia: ${metros()} m`, 'Reiniciar');
}

function bucle(tiempo) {
  // El tope evita saltos grandes al volver de otra pestaña
  const dt = Math.min((tiempo - ultimoTiempo) / 1000, 0.05);
  ultimoTiempo = tiempo;
  if (estado === 'jugando') actualizar(dt);
  else if (estado === 'fin') tiempoFin += dt;
  dibujar();
  requestAnimationFrame(bucle);
}

// Con el dedo vale tocar cualquier parte de la pantalla; con mouse, solo el juego
document.addEventListener('pointerdown', (evento) => {
  if (evento.target.closest('a, button')) return;
  if (evento.pointerType !== 'touch' && evento.target !== canvas) return;
  evento.preventDefault();
  accion();
});

window.addEventListener('keydown', (evento) => {
  if (evento.code !== 'Space') return;
  evento.preventDefault(); // Espacio no debe desplazar la página
  if (!evento.repeat) accion();
});

reiniciar();
requestAnimationFrame(bucle);
