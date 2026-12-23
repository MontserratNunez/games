const canvas = document.getElementById('juego');
const ctx = canvas.getContext('2d');
const marcador = document.getElementById('marcador');
const aviso = document.getElementById('aviso');
const botonOleada = document.getElementById('oleada');
const botonMejorar = document.getElementById('mejorar');
const botonVender = document.getElementById('vender');

const CASILLA = 48;
const COLUMNAS = canvas.width / CASILLA;
const FILAS = canvas.height / CASILLA;

const DINERO_INICIAL = 100;
const VIDAS_INICIALES = 10;
const COSTO_TORRE = 50;
const COSTO_MEJORA = [40, 70]; // del nivel 1 al 2 y del 2 al 3
const BONO_OLEADA = 20;

// Vértices del camino, en casillas [columna, fila]
const CAMINO = [[0, 1], [9, 1], [9, 4], [2, 4], [2, 7], [11, 7]];

const centro = ([c, f]) => ({ x: (c + 0.5) * CASILLA, y: (f + 0.5) * CASILLA });
const PUNTOS = CAMINO.map(centro);

// Todas las casillas que pisa el camino, donde no se puede construir
const casillasCamino = new Set();
for (let i = 1; i < CAMINO.length; i++) {
  let [c, f] = CAMINO[i - 1];
  const [cFin, fFin] = CAMINO[i];
  casillasCamino.add(`${c},${f}`);
  while (c !== cFin || f !== fFin) {
    c += Math.sign(cFin - c);
    f += Math.sign(fFin - f);
    casillasCamino.add(`${c},${f}`);
  }
}

class Enemigo {
  constructor(vida, velocidad, premio) {
    this.x = PUNTOS[0].x;
    this.y = PUNTOS[0].y;
    this.vida = vida;
    this.vidaMaxima = vida;
    this.velocidad = velocidad;
    this.premio = premio;
    this.tramo = 1; // índice del punto al que se dirige
    this.llego = false;
  }

  mover(dt) {
    let paso = this.velocidad * dt;
    while (paso > 0 && !this.llego) {
      const meta = PUNTOS[this.tramo];
      const distancia = Math.hypot(meta.x - this.x, meta.y - this.y);
      if (distancia > paso) {
        this.x += ((meta.x - this.x) / distancia) * paso;
        this.y += ((meta.y - this.y) / distancia) * paso;
        return;
      }
      this.x = meta.x;
      this.y = meta.y;
      paso -= distancia;
      this.tramo += 1;
      this.llego = this.tramo >= PUNTOS.length;
    }
  }
}

class Torre {
  constructor(columna, fila) {
    this.columna = columna;
    this.fila = fila;
    Object.assign(this, centro([columna, fila]));
    this.nivel = 1;
    this.invertido = COSTO_TORRE;
    this.recarga = 0;
  }

  get alcance() { return 100 + this.nivel * 15; }
  get dano() { return [10, 18, 32][this.nivel - 1]; }
  get costoMejora() { return COSTO_MEJORA[this.nivel - 1]; } // undefined en el nivel máximo
  get valorVenta() { return Math.floor(this.invertido * 0.7); }

  mejorar() {
    this.invertido += this.costoMejora;
    this.nivel += 1;
  }

  // Dispara al enemigo más cercano dentro del alcance
  actualizar(dt, enemigos, proyectiles) {
    this.recarga -= dt;
    if (this.recarga > 0) return;

    let objetivo = null;
    let mejor = this.alcance;
    for (const e of enemigos) {
      const d = Math.hypot(e.x - this.x, e.y - this.y);
      if (d <= mejor) {
        mejor = d;
        objetivo = e;
      }
    }
    if (objetivo) {
      proyectiles.push(new Proyectil(this.x, this.y, objetivo, this.dano));
      this.recarga = 0.7;
    }
  }
}

class Proyectil {
  constructor(x, y, objetivo, dano) {
    Object.assign(this, { x, y, objetivo, dano, terminado: false });
  }

  mover(dt) {
    // Si el enemigo ya murió o llegó al final, el disparo se pierde
    if (this.objetivo.vida <= 0 || this.objetivo.llego) {
      this.terminado = true;
      return;
    }
    const dx = this.objetivo.x - this.x;
    const dy = this.objetivo.y - this.y;
    const distancia = Math.hypot(dx, dy);
    const paso = 420 * dt;
    if (distancia <= paso + 8) {
      this.objetivo.vida -= this.dano;
      this.terminado = true;
    } else {
      this.x += (dx / distancia) * paso;
      this.y += (dy / distancia) * paso;
    }
  }
}

// Cada oleada trae más enemigos, más resistentes y algo más rápidos
class Oleada {
  constructor(numero) {
    this.porSalir = 6 + numero * 2;
    this.vida = Math.round(30 * 1.25 ** (numero - 1));
    this.velocidad = Math.min(55 + numero * 3, 110);
    this.premio = 5 + Math.floor(numero / 4);
    this.intervalo = Math.max(1 - numero * 0.04, 0.45);
    this.espera = 0;
  }

  actualizar(dt, enemigos) {
    this.espera -= dt;
    if (this.porSalir > 0 && this.espera <= 0) {
      enemigos.push(new Enemigo(this.vida, this.velocidad, this.premio));
      this.porSalir -= 1;
      this.espera = this.intervalo;
    }
  }
}

let dinero, vidas, numeroOleada, oleada, enemigos, torres, proyectiles, seleccion, terminado, mensaje;
let ultimoTiempo = 0;

function reiniciar() {
  dinero = DINERO_INICIAL;
  vidas = VIDAS_INICIALES;
  numeroOleada = 0;
  oleada = null; // null entre oleadas
  enemigos = [];
  torres = [];
  proyectiles = [];
  seleccion = null;
  terminado = false;
  mensaje = 'Pon torres y pulsa Iniciar oleada.';
}

function iniciarOleada() {
  if (oleada || terminado) return;
  numeroOleada += 1;
  oleada = new Oleada(numeroOleada);
  mensaje = `Oleada ${numeroOleada} en camino.`;
}

function torreEn(columna, fila) {
  return torres.find((t) => t.columna === columna && t.fila === fila);
}

function tocarCasilla(columna, fila) {
  if (terminado) return;
  const torre = torreEn(columna, fila);
  if (torre) {
    seleccion = torre;
    mensaje = `Torre de nivel ${torre.nivel}.`;
    return;
  }
  seleccion = null;
  if (casillasCamino.has(`${columna},${fila}`)) {
    mensaje = 'No se puede construir en el camino.';
  } else if (dinero < COSTO_TORRE) {
    mensaje = `Una torre cuesta $${COSTO_TORRE}.`;
  } else {
    dinero -= COSTO_TORRE;
    torres.push(new Torre(columna, fila));
    mensaje = 'Torre colocada.';
  }
}

function mejorar() {
  const t = seleccion;
  if (terminado || !t || t.costoMejora === undefined || dinero < t.costoMejora) return;
  dinero -= t.costoMejora;
  t.mejorar();
  mensaje = `Torre mejorada a nivel ${t.nivel}.`;
}

function vender() {
  if (terminado || !seleccion) return;
  dinero += seleccion.valorVenta;
  torres = torres.filter((t) => t !== seleccion);
  seleccion = null;
  mensaje = 'Torre vendida.';
}

function actualizar(dt) {
  if (terminado || !oleada) return;
  oleada.actualizar(dt, enemigos);
  for (const e of enemigos) e.mover(dt);
  for (const t of torres) t.actualizar(dt, enemigos, proyectiles);
  for (const p of proyectiles) p.mover(dt);
  proyectiles = proyectiles.filter((p) => !p.terminado);

  enemigos = enemigos.filter((e) => {
    if (e.vida <= 0) {
      dinero += e.premio;
      return false;
    }
    if (e.llego) {
      vidas -= 1;
      return false;
    }
    return true;
  });

  if (vidas <= 0) {
    vidas = 0;
    terminado = true;
    seleccion = null;
    mensaje = `Fin del juego en la oleada ${numeroOleada}. Pulsa Reiniciar.`;
  } else if (oleada.porSalir === 0 && enemigos.length === 0) {
    oleada = null;
    proyectiles = [];
    dinero += BONO_OLEADA;
    mensaje = `Oleada ${numeroOleada} superada: +$${BONO_OLEADA}.`;
  }
}

function texto(contenido, x, y, tamano) {
  ctx.font = `bold ${tamano}px monospace`;
  ctx.fillStyle = COLORES.tinta;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(contenido, x, y);
}

function dibujar() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // "+" en las esquinas marca la cuadrícula; "." marca el camino
  for (let f = 1; f < FILAS; f++) {
    for (let c = 1; c < COLUMNAS; c++) texto('+', c * CASILLA, f * CASILLA, 10);
  }
  for (const k of casillasCamino) {
    const { x, y } = centro(k.split(',').map(Number));
    for (const dx of [-12, 12]) {
      for (const dy of [-12, 12]) texto('.', x + dx, y + dy - 4, 16);
    }
  }
  texto('>', PUNTOS[0].x, PUNTOS[0].y, 30);
  texto('X', PUNTOS[PUNTOS.length - 1].x, PUNTOS[PUNTOS.length - 1].y, 30);

  for (const t of torres) texto(`T${t.nivel}`, t.x, t.y, 26);

  if (seleccion) {
    ctx.strokeStyle = COLORES.tinta;
    ctx.lineWidth = 2;
    ctx.strokeRect(seleccion.x - 22, seleccion.y - 22, 44, 44);
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(seleccion.x, seleccion.y, seleccion.alcance, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  for (const e of enemigos) {
    texto('&', e.x, e.y, 28);
    // barra de vida
    ctx.strokeStyle = COLORES.tinta;
    ctx.lineWidth = 1;
    ctx.strokeRect(e.x - 14, e.y - 22, 28, 5);
    ctx.fillRect(e.x - 14, e.y - 22, 28 * Math.max(e.vida / e.vidaMaxima, 0), 5);
  }
  for (const p of proyectiles) texto('*', p.x, p.y, 18);

  if (terminado) {
    ctx.fillStyle = COLORES.fondo;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    texto('Fin del juego', canvas.width / 2, 200, 40);
    texto(`Llegaste a la oleada ${numeroOleada}`, canvas.width / 2, 270, 22);
  }
}

// Solo escribe cuando cambia, para no alterar un botón mientras se pulsa
function escribir(elemento, contenido) {
  if (elemento.textContent !== contenido) elemento.textContent = contenido;
}

function actualizarPanel() {
  escribir(marcador, `Dinero: $${dinero} | Vidas: ${vidas} | Oleada: ${numeroOleada}`);
  escribir(aviso, mensaje);

  botonOleada.disabled = terminado || oleada !== null;
  const costo = seleccion?.costoMejora;
  botonMejorar.disabled = costo === undefined || dinero < costo;
  escribir(botonMejorar, seleccion && costo === undefined ? 'Nivel máximo' : costo ? `Mejorar $${costo}` : 'Mejorar');
  botonVender.disabled = !seleccion;
  escribir(botonVender, seleccion ? `Vender +$${seleccion.valorVenta}` : 'Vender');
}

function bucle(tiempo) {
  // El tope evita saltos grandes al volver de otra pestaña
  const dt = Math.min((tiempo - ultimoTiempo) / 1000, 0.05);
  ultimoTiempo = tiempo;
  actualizar(dt);
  dibujar();
  actualizarPanel();
  requestAnimationFrame(bucle);
}

canvas.addEventListener('pointerdown', (evento) => {
  const marco = canvas.getBoundingClientRect();
  const x = evento.clientX - marco.left - canvas.clientLeft;
  const y = evento.clientY - marco.top - canvas.clientTop;
  const columna = Math.floor((x / canvas.clientWidth) * COLUMNAS);
  const fila = Math.floor((y / canvas.clientHeight) * FILAS);
  if (columna >= 0 && columna < COLUMNAS && fila >= 0 && fila < FILAS) tocarCasilla(columna, fila);
});

botonOleada.addEventListener('click', iniciarOleada);
botonMejorar.addEventListener('click', mejorar);
botonVender.addEventListener('click', vender);
document.getElementById('reiniciar').addEventListener('click', reiniciar);

reiniciar();
requestAnimationFrame(bucle);
