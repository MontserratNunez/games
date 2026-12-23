# Plan del proyecto: Plataforma de juegos en el navegador

## Objetivo

Una colección de juegos simples hechos solo con **HTML, CSS y JavaScript puro** (sin Node, sin frameworks, sin paso de compilación), publicada en **GitHub Pages**.

La página raíz (`index.html`) funciona como menú para elegir entre los juegos. Cada juego vive en su propia carpeta y es independiente.

---

## Estructura de carpetas

```
/
├── index.html              ← menú principal
├── menu.css                ← estilos del menú
├── comun.css               ← estilos compartidos (modo oscuro y claro)
├── tema.js                 ← cambio de tema, oscuro por defecto
├── plan.md                 ← este documento
├── README.md               ← descripción breve del proyecto
├── .nojekyll               ← evita que GitHub Pages procese el sitio con Jekyll
│
├── atrapa/                 ← Atrapa lo que cae
│   ├── index.html
│   ├── style.css
│   └── game.js
│
├── gravedad/               ← Gravedad invertida
│   ├── index.html
│   ├── style.css
│   └── game.js
│
├── faro/                   ← Faro (laberinto oscuro)
│   ├── index.html
│   ├── style.css
│   └── game.js
│
├── sokoban/                ← Sokoban
│   ├── index.html
│   ├── style.css
│   ├── game.js
│   └── levels.js
│
└── tower-defense/          ← Tower defense
    ├── index.html
    ├── style.css
    └── game.js
```

### Convenciones

- **Diseño:** simple, en blanco y negro y, donde se pueda, dibujado con caracteres ASCII (sin emojis ni imágenes). Vale para el menú y todos los juegos.

- Nombres de carpetas y archivos en **minúsculas**, sin espacios ni acentos (GitHub Pages distingue mayúsculas de minúsculas).
- Cada juego tiene su propio `index.html`, así la URL queda limpia: `https://usuario.github.io/repo/sokoban/`.
- Todas las rutas son **relativas** (`./game.js`, `../index.html`), nunca absolutas (`/game.js`), porque el sitio vive dentro de una subcarpeta del dominio de GitHub Pages.
- Cada juego incluye un enlace **"← Volver al menú"** que apunta a `../index.html`.
- Usar `<script src="game.js" defer></script>` clásico, **no** módulos ES (`type="module"`), para que los juegos también funcionen abriendo el archivo directamente con doble clic (`file://`).
- Si un juego guarda datos (récords, nivel alcanzado), usar `localStorage` con prefijo por juego: `atrapa.record`, `sokoban.nivel`, etc., para que no choquen entre sí.

---

## Fases

### Fase 0 — Esqueleto
- [ ] Crear el repositorio y la estructura de carpetas.
- [x] `index.html` raíz con una lista de enlaces a cada juego, **solo HTML, sin CSS**.
- [x] Un `index.html` mínimo en cada carpeta con el título del juego y el enlace de regreso.
- [x] Agregar `.nojekyll`.
- [ ] Activar GitHub Pages (Settings → Pages → Deploy from branch → `main` / raíz).
- [ ] Verificar que la navegación menú ↔ juegos funciona en la URL publicada.

### Fase 1 — Juegos (en orden de dificultad)
1. Atrapa lo que cae
2. Gravedad invertida
3. Faro
4. Sokoban
5. Tower defense

Cada juego se considera terminado cuando cumple su "versión mínima" (ver abajo). Las mejoras se dejan para después.

### Fase 2 — Diseño
- [x] Agregar CSS al menú principal (tarjetas por juego, título, descripción corta).
- [x] Unificar tipografía entre juegos con `comun.css`, en blanco y negro.
- [x] Adaptar a pantallas de celular donde tenga sentido (controles táctiles).
- [x] Modo oscuro por defecto, con botón para cambiar a claro (`tema.js`, se guarda en `comun.tema`).

### Fase 3 — Pulido
- [ ] Récords guardados en `localStorage`.
- [ ] Sonidos simples (Web Audio API o archivos `.mp3`/`.ogg` pequeños).
- [ ] Pantalla de pausa y de "fin del juego" en todos.
- [ ] Probar en Chrome, Firefox y un celular.

---

## Detalle de cada juego

### 1. Atrapa lo que cae — `atrapa/`
**Idea:** mueves una canasta en la parte inferior para recoger frutas y evitar bombas.

- **Tecnología:** `<canvas>` + `requestAnimationFrame`.
- **Controles:** flechas ← → o A/D; mouse/dedo para mover la canasta.
- **Versión mínima:**
  - Objetos que caen desde posiciones aleatorias.
  - Fruta = +1 punto; bomba = pierdes una vida (3 vidas).
  - La velocidad aumenta con el puntaje.
  - Pantalla de fin con puntaje y botón de reiniciar.
- **Mejoras posibles:** frutas doradas que valen más, power-ups (canasta ancha, cámara lenta), récord.

### 2. Gravedad invertida — `gravedad/`
**Idea:** un corredor infinito; en vez de saltar, el personaje cambia entre el piso y el techo para esquivar obstáculos.

- **Tecnología:** `<canvas>` + bucle de juego.
- **Controles:** Espacio, clic o toque para invertir la gravedad.
- **Versión mínima:**
  - El personaje se desplaza solo; el escenario avanza.
  - Obstáculos en el piso y en el techo, generados al azar.
  - Solo se puede invertir cuando se está tocando una superficie.
  - Puntaje = distancia recorrida; la velocidad sube con el tiempo.
- **Mejoras posibles:** huecos en el piso/techo, monedas, animación de rotación al invertir.

### 3. Faro — `faro/`
**Idea:** un laberinto completamente oscuro; solo se ve un círculo de luz alrededor del cursor (o del personaje). Hay que llegar a la salida.

- **Tecnología:** `<canvas>`; la oscuridad se dibuja como una capa negra con un círculo "recortado" (`globalCompositeOperation` o un gradiente radial).
- **Controles:** opción A: mover el mouse por el laberinto sin tocar paredes. Opción B: personaje con flechas y la luz lo sigue. (Decidir al implementar; la A es más sencilla.)
- **Versión mínima:**
  - Laberinto generado aleatoriamente (algoritmo de *backtracking* recursivo sobre una cuadrícula).
  - Círculo de luz alrededor del cursor.
  - Tocar una pared = volver al inicio.
  - Llegar a la salida = siguiente nivel (laberinto más grande o luz más pequeña).
  - Cronómetro.
- **Mejoras posibles:** la luz se va apagando con el tiempo y hay pilas que recoger, llaves y puertas.

### 4. Sokoban — `sokoban/`
**Idea:** empujar cajas hasta sus lugares marcados en una cuadrícula.

- **Tecnología:** puede hacerse con `<canvas>` o con una cuadrícula de `<div>` (CSS Grid). La cuadrícula de `div` es más fácil de depurar.
- **Controles:** flechas o WASD; botones táctiles en pantalla para celular.
- **Niveles:** definidos como texto en `levels.js` con el formato estándar de Sokoban:
  ```
  #  pared        @  jugador       $  caja
  .  objetivo     *  caja en objetivo
  +  jugador en objetivo            (espacio) piso
  ```
- **Versión mínima:**
  - 5–10 niveles cortos.
  - Mover al jugador; empujar una caja (nunca dos a la vez, nunca jalar).
  - Detectar victoria cuando todas las cajas están en objetivos.
  - Botón **Reiniciar nivel** (tecla R) y **Deshacer** (tecla Z, guardando un historial de estados).
  - Contador de movimientos.
- **Mejoras posibles:** guardar el nivel alcanzado, selector de niveles, mejor marca de movimientos por nivel.

### 5. Tower defense — `tower-defense/`
**Idea:** los enemigos recorren un camino fijo; colocas torres a los lados para destruirlos antes de que lleguen al final.

- **Tecnología:** `<canvas>` + bucle de juego. Es el más complejo; conviene organizar el código en "clases" (`Enemigo`, `Torre`, `Proyectil`, `Oleada`).
- **Controles:** clic en una casilla libre para colocar una torre; clic sobre una torre para mejorarla o venderla.
- **Versión mínima:**
  - Un mapa con un camino predefinido (lista de puntos).
  - Un tipo de enemigo que sigue el camino.
  - Un tipo de torre que dispara al enemigo más cercano dentro de su alcance.
  - Dinero: matar enemigos da monedas; las torres cuestan monedas.
  - Vidas: cada enemigo que llega al final resta una.
  - Oleadas numeradas, cada una más difícil; botón **Iniciar oleada**.
- **Mejoras posibles:** más tipos de torre (lenta, de área, de largo alcance), enemigos rápidos o con escudo, varios mapas, botón de velocidad x2.

---

## Plantilla base de cada juego

```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Nombre del juego</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <a href="../index.html">← Volver al menú</a>
  <h1>Nombre del juego</h1>

  <canvas id="juego" width="480" height="640"></canvas>

  <script src="game.js" defer></script>
</body>
</html>
```

## Estructura sugerida de `game.js` (juegos con canvas)

```js
const canvas = document.getElementById('juego');
const ctx = canvas.getContext('2d');

let estado = 'inicio'; // 'inicio' | 'jugando' | 'pausa' | 'fin'
let ultimoTiempo = 0;

function actualizar(dt) { /* mover cosas, detectar colisiones */ }
function dibujar()      { /* limpiar y pintar el canvas */ }

function bucle(tiempo) {
  const dt = (tiempo - ultimoTiempo) / 1000; // segundos desde el último cuadro
  ultimoTiempo = tiempo;
  if (estado === 'jugando') actualizar(dt);
  dibujar();
  requestAnimationFrame(bucle);
}

requestAnimationFrame(bucle);
```

Usar `dt` (tiempo entre cuadros) para que el juego vaya a la misma velocidad en pantallas de 60 Hz y de 120 Hz.

---

## Publicación en GitHub Pages

1. Subir el proyecto a un repositorio en GitHub.
2. Ir a **Settings → Pages**.
3. En *Source*, elegir **Deploy from a branch**, rama `main`, carpeta `/ (root)`.
4. Esperar uno o dos minutos; el sitio queda en `https://<usuario>.github.io/<repositorio>/`.
5. Cada `git push` a `main` actualiza el sitio automáticamente.

**Para probar en local** basta con abrir `index.html` en el navegador. Si algún día se usan módulos ES o `fetch()` para cargar archivos, hará falta un servidor local (por ejemplo, la extensión *Live Server* de VS Code o `python -m http.server`).
