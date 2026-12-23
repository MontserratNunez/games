const canvas = document.getElementById('juego');
const ctx = canvas.getContext('2d');
const marcador = document.getElementById('marcador');
const aviso = document.getElementById('aviso');

let estado = 'listo'; // 'listo' | 'jugando' | 'ganado'
let nivel = 1;
let mapa = [];      // mapa[fila][columna] es true si hay pared
let lado = 0;       // casillas por lado
let casilla = 0;    // tamaño de cada casilla en píxeles
let radioLuz = 0;
let cursor = null;  // posición del mouse o dedo, o null si está fuera
let inicioNivel = null; // momento en que arrancó el cronómetro
let tiempoFinal = 0;

// Laberinto por backtracking: las celdas quedan en posiciones impares y las paredes entre ellas
function generarLaberinto(celdas) {
  const n = celdas * 2 + 1;
  const m = Array.from({ length: n }, () => Array(n).fill(true));
  const pila = [[1, 1]];
  m[1][1] = false;

  while (pila.length > 0) {
    const [f, c] = pila[pila.length - 1];
    const vecinos = [[-2, 0], [2, 0], [0, -2], [0, 2]]
      .map(([df, dc]) => [f + df, c + dc])
      .filter(([nf, nc]) => nf > 0 && nf < n && nc > 0 && nc < n && m[nf][nc]);

    if (vecinos.length === 0) {
      pila.pop();
      continue;
    }
    const [nf, nc] = vecinos[Math.floor(Math.random() * vecinos.length)];
    m[(f + nf) / 2][(c + nc) / 2] = false;
    m[nf][nc] = false;
    pila.push([nf, nc]);
  }
  return m;
}

// Cada nivel tiene un laberinto más grande y una luz más pequeña, hasta un tope
function prepararNivel() {
  mapa = generarLaberinto(Math.min(4 + nivel, 12));
  lado = mapa.length;
  casilla = canvas.width / lado;
  radioLuz = Math.max(110 - (nivel - 1) * 8, 55);
  inicioNivel = null;
  estado = 'listo';
  aviso.textContent = 'Haz clic en S para empezar.';
}

function casillaEn(p) {
  return { f: Math.floor(p.y / casilla), c: Math.floor(p.x / casilla) };
}

function esPared(p) {
  const { f, c } = casillaEn(p);
  return f < 0 || c < 0 || f >= lado || c >= lado || mapa[f][c];
}

function enInicio(p) {
  const { f, c } = casillaEn(p);
  return f === 1 && c === 1;
}

function enSalida(p) {
  const { f, c } = casillaEn(p);
  return f === lado - 2 && c === lado - 2;
}

function volverAlInicio(motivo) {
  estado = 'listo';
  aviso.textContent = `${motivo} Vuelve a S y haz clic.`;
}

// Revisa todo el trayecto, para que un movimiento rápido no atraviese paredes
function mover(desde, hasta) {
  const pasos = Math.max(1, Math.ceil(Math.hypot(hasta.x - desde.x, hasta.y - desde.y) / 2));
  for (let i = 1; i <= pasos; i++) {
    const p = {
      x: desde.x + ((hasta.x - desde.x) * i) / pasos,
      y: desde.y + ((hasta.y - desde.y) * i) / pasos,
    };
    if (esPared(p)) {
      volverAlInicio('Tocaste una pared.');
      return;
    }
    if (enSalida(p)) {
      estado = 'ganado';
      tiempoFinal = segundos();
      aviso.textContent = `¡Nivel ${nivel} superado en ${tiempoFinal.toFixed(1)} s! Haz clic para seguir.`;
      return;
    }
  }
}

// El cronómetro sigue corriendo aunque toques una pared
function segundos() {
  if (estado === 'ganado') return tiempoFinal;
  return inicioNivel === null ? 0 : (performance.now() - inicioNivel) / 1000;
}

function posicion(evento) {
  const marco = canvas.getBoundingClientRect();
  // clientLeft/clientTop descuentan el borde del canvas
  return {
    x: (evento.clientX - marco.left - canvas.clientLeft) * (canvas.width / canvas.clientWidth),
    y: (evento.clientY - marco.top - canvas.clientTop) * (canvas.height / canvas.clientHeight),
  };
}

canvas.addEventListener('pointerdown', (evento) => {
  evento.preventDefault();
  cursor = posicion(evento);
  if (estado === 'ganado') {
    nivel += 1;
    prepararNivel();
  } else if (estado === 'listo' && enInicio(cursor)) {
    estado = 'jugando';
    if (inicioNivel === null) inicioNivel = performance.now();
    aviso.textContent = 'Busca la salida X.';
  }
});

canvas.addEventListener('pointermove', (evento) => {
  const nueva = posicion(evento);
  if (estado === 'jugando') mover(cursor, nueva);
  cursor = nueva;
});

// Salir del laberinto o levantar el dedo cuenta como perder el recorrido
function soltar() {
  if (estado === 'jugando') volverAlInicio('Saliste del recorrido.');
  cursor = null;
}
canvas.addEventListener('pointerleave', soltar);
canvas.addEventListener('pointercancel', soltar);

function texto(contenido, columna, fila, color) {
  ctx.font = `bold ${casilla}px monospace`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(contenido, (columna + 0.5) * casilla, (fila + 0.5) * casilla);
}

// La pared llena toda la casilla, para que se vea exactamente dónde se choca
function dibujarPared(columna, fila) {
  ctx.font = `bold ${casilla * 0.9}px monospace`;
  ctx.fillStyle = paleta().tinta;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const x = (columna + 0.5) * casilla;
  ctx.fillText("##", x, (fila + 0.28) * casilla, casilla);
  ctx.fillText("##", x, (fila + 0.75) * casilla, casilla);
}

// Mientras se juega, la luz es blanca en los dos temas; al ganar se sigue el tema
const LUZ = { fondo: '#fff', tinta: '#000' };
const paleta = () => (estado === 'ganado' ? COLORES : LUZ);

function dibujarLaberinto() {
  ctx.fillStyle = paleta().fondo;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let f = 0; f < lado; f++) {
    for (let c = 0; c < lado; c++) {
      if (mapa[f][c]) dibujarPared(c, f);
    }
  }
  texto('X', lado - 2, lado - 2, paleta().tinta);
}

// Capa negra con un círculo recortado alrededor del cursor
function dibujarOscuridad() {
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.rect(0, 0, canvas.width, canvas.height);
  if (cursor) ctx.arc(cursor.x, cursor.y, radioLuz, 0, Math.PI * 2);
  ctx.fill('evenodd');
}

function dibujar() {
  dibujarLaberinto();
  if (estado !== 'ganado') {
    dibujarOscuridad(); // al ganar se ve el laberinto completo
    // S se ve siempre, para saber dónde empezar
    ctx.fillStyle = '#fff';
    ctx.fillRect(casilla, casilla, casilla, casilla);
  }
  texto('S', 1, 1, paleta().tinta);

  if (cursor) {
    ctx.font = `bold ${Math.min(casilla, 28)}px monospace`;
    ctx.fillStyle = paleta().tinta;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('@', cursor.x, cursor.y);
  }
}

function bucle() {
  dibujar();
  marcador.textContent = `Nivel: ${nivel} | Tiempo: ${segundos().toFixed(1)} s`;
  requestAnimationFrame(bucle);
}

prepararNivel();
requestAnimationFrame(bucle);
