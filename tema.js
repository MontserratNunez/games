// Tema oscuro (predeterminado) o claro. Se carga en <head>, sin defer,
// para que la página no parpadee con el tema equivocado.

// Colores para dibujar en los canvas
const COLORES = { fondo: '#000', tinta: '#fff' };

function temaGuardado() {
  try {
    return localStorage.getItem('comun.tema') === 'claro' ? 'claro' : 'oscuro';
  } catch {
    return 'oscuro'; // navegadores que bloquean localStorage
  }
}

function aplicarTema(tema) {
  document.documentElement.dataset.tema = tema;
  COLORES.fondo = tema === 'claro' ? '#fff' : '#000';
  COLORES.tinta = tema === 'claro' ? '#000' : '#fff';

  const boton = document.getElementById('boton-tema');
  if (boton) {
    boton.textContent = tema === 'claro' ? 'Oscuro' : 'Claro';
    boton.setAttribute('aria-label', `Cambiar a modo ${boton.textContent.toLowerCase()}`);
  }
}

aplicarTema(temaGuardado());

document.addEventListener('DOMContentLoaded', () => {
  const boton = document.createElement('button');
  boton.id = 'boton-tema';
  boton.type = 'button';
  boton.addEventListener('click', () => {
    const nuevo = document.documentElement.dataset.tema === 'claro' ? 'oscuro' : 'claro';
    try { localStorage.setItem('comun.tema', nuevo); } catch { /* solo no se recuerda */ }
    aplicarTema(nuevo);
    boton.blur(); // para que Espacio y Enter sigan siendo del juego
  });
  document.body.appendChild(boton);
  aplicarTema(temaGuardado());
});

// Al volver con el botón "atrás" se toma el tema elegido en la otra página
window.addEventListener('pageshow', () => aplicarTema(temaGuardado()));
