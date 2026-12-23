const tablero = document.getElementById('tablero');
const marcador = document.getElementById('marcador');
const aviso = document.getElementById('aviso');
const botonSiguiente = document.getElementById('siguiente');

const DIRECCIONES = {
  arriba: [-1, 0],
  abajo: [1, 0],
  izquierda: [0, -1],
  derecha: [0, 1],
};
const TECLAS = {
  arrowup: 'arriba', w: 'arriba',
  arrowdown: 'abajo', s: 'abajo',
  arrowleft: 'izquierda', a: 'izquierda',
  arrowright: 'derecha', d: 'derecha',
};

let nivel = 0;
let paredes = new Set();   // posiciones como texto "fila,columna"
let objetivos = new Set();
let cajas = new Set();
let jugador = [0, 0];
let movimientos = 0;
let historial = [];
let resuelto = false;

const clave = (f, c) => `${f},${c}`;

function cargarNivel(numero) {
  nivel = numero;
  paredes = new Set();
  objetivos = new Set();
  cajas = new Set();
  movimientos = 0;
  historial = [];
  resuelto = false;

  NIVELES[nivel].forEach((linea, f) => {
    [...linea].forEach((simbolo, c) => {
      if (simbolo === '#') paredes.add(clave(f, c));
      if ('.*+'.includes(simbolo)) objetivos.add(clave(f, c));
      if ('$*'.includes(simbolo)) cajas.add(clave(f, c));
      if ('@+'.includes(simbolo)) jugador = [f, c];
    });
  });
  dibujar();
}

function mover(direccion) {
  if (resuelto) return;
  const [df, dc] = DIRECCIONES[direccion];
  const f = jugador[0] + df;
  const c = jugador[1] + dc;
  const destino = clave(f, c);
  if (paredes.has(destino)) return;

  const empuja = cajas.has(destino);
  const detras = clave(f + df, c + dc);
  // Solo se empuja una caja a la vez
  if (empuja && (paredes.has(detras) || cajas.has(detras))) return;

  historial.push({ jugador, cajas: new Set(cajas) });
  if (empuja) {
    cajas.delete(destino);
    cajas.add(detras);
  }
  jugador = [f, c];
  movimientos += 1;
  resuelto = [...cajas].every((caja) => objetivos.has(caja));
  dibujar();
}

function deshacer() {
  if (historial.length === 0) return;
  const anterior = historial.pop();
  jugador = anterior.jugador;
  cajas = anterior.cajas;
  movimientos -= 1;
  resuelto = false;
  dibujar();
}

function esUltimo() {
  return nivel === NIVELES.length - 1;
}

function siguiente() {
  if (resuelto) cargarNivel(esUltimo() ? 0 : nivel + 1);
}

function simbolo(f, c) {
  const k = clave(f, c);
  if (paredes.has(k)) return '#';
  if (jugador[0] === f && jugador[1] === c) return objetivos.has(k) ? '+' : '@';
  if (cajas.has(k)) return objetivos.has(k) ? '*' : '$';
  return objetivos.has(k) ? '.' : ' ';
}

function dibujar() {
  const filas = NIVELES[nivel];
  const ancho = Math.max(...filas.map((linea) => linea.length));
  tablero.textContent = filas
    .map((_, f) => Array.from({ length: ancho }, (__, c) => simbolo(f, c)).join(''))
    .join('\n');

  marcador.textContent = `Nivel: ${nivel + 1}/${NIVELES.length} | Movimientos: ${movimientos}`;

  botonSiguiente.hidden = !resuelto;
  botonSiguiente.textContent = esUltimo() ? 'Volver al nivel 1 (Enter)' : 'Siguiente nivel (Enter)';
  if (!resuelto) aviso.textContent = '';
  else aviso.textContent = esUltimo() ? '¡Completaste todos los niveles!' : '¡Nivel superado!';
}

window.addEventListener('keydown', (evento) => {
  if (evento.ctrlKey || evento.metaKey || evento.altKey) return;
  const nombre = evento.key.toLowerCase();
  if (TECLAS[nombre]) {
    evento.preventDefault(); // las flechas no deben desplazar la página
    mover(TECLAS[nombre]);
  } else if (nombre === 'z') {
    deshacer();
  } else if (nombre === 'r') {
    cargarNivel(nivel);
  } else if (nombre === 'enter' && resuelto) {
    evento.preventDefault();
    siguiente();
  }
});

for (const boton of document.querySelectorAll('[data-mover]')) {
  boton.addEventListener('click', () => mover(boton.dataset.mover));
}
document.getElementById('deshacer').addEventListener('click', deshacer);
document.getElementById('reiniciar').addEventListener('click', () => cargarNivel(nivel));
botonSiguiente.addEventListener('click', siguiente);

cargarNivel(0);
