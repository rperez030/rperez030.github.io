// Modo de presentación. Sin JavaScript, o fuera de este modo, la página se lee como un documento.
// En el modo de presentación solo existe la diapositiva en curso: las demás se ocultan, también para
// los lectores de pantalla, de modo que la pantalla siempre muestra lo que se está leyendo.
// Av Pág o el botón «Siguiente» avanzan; Re Pág o el botón «Anterior» retroceden. Si la diapositiva
// no cabe en la pantalla, primero se recorre su contenido. En la repetición de la sesión, avanzar
// revela el paso siguiente. Las flechas no se capturan. Escape finaliza la presentación.
(() => {
  const diapositivas = [...document.querySelectorAll('section.diapositiva')];
  const presentar = document.getElementById('presentar');
  const anterior = document.getElementById('anterior');
  const siguiente = document.getElementById('siguiente');
  const contador = document.getElementById('contador');
  const pasos = [...document.querySelectorAll('.pasos > li')];
  const controles = document.querySelector('.controles');
  const principal = document.querySelector('main');
  const BLOQUES = 'p, li, pre, figure, blockquote, dt, dd, summary';
  const suave = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches ? 'smooth' : 'auto';
  let presentando = false;
  let indice = 0;
  let borrado;
  const aviso = document.getElementById('aviso');

  const encabezado = s => s.querySelector('h1, h2');
  const masCercana = () => {
    let mejor = 0, distancia = Infinity;
    diapositivas.forEach((s, i) => {
      const d = Math.abs(s.getBoundingClientRect().top);
      if (d < distancia) { distancia = d; mejor = i; }
    });
    return mejor;
  };

  function mostrar(i) {
    indice = Math.max(0, Math.min(diapositivas.length - 1, i));
    diapositivas.forEach((s, k) => { s.hidden = k !== indice; });
    window.scrollTo(0, 0);
    encabezado(diapositivas[indice]).focus({ preventScroll: true });
    contador.textContent = `Diapositiva ${indice + 1} de ${diapositivas.length}`;
    anterior.disabled = indice === 0;
    history.replaceState(null, '', '#' + diapositivas[indice].id);
    // Si la diapositiva no cabe en la pantalla, se avisa una vez; la región se vacía después.
    clearTimeout(borrado);
    aviso.textContent = '';
    if (finContenido(diapositivas[indice]) > window.innerHeight + 4) {
      setTimeout(() => { aviso.textContent = 'Hay más contenido.'; }, 100);
      borrado = setTimeout(() => { aviso.textContent = ''; }, 1600);
    }
  }

  function revelarPaso() {
    const p = pasos.find(x => x.hidden);
    if (!p) return false;
    p.hidden = false;
    p.focus({ preventScroll: true });
    p.scrollIntoView({ behavior: suave(), block: 'nearest' });
    return true;
  }

  // Cuando la diapositiva no cabe en la pantalla, el foco pasa al primer bloque que se hace visible,
  // para que el lector de pantalla lea la misma línea que aparece arriba en la pantalla.
  // Bloques sin otros bloques dentro, para que el foco caiga en la línea que aparece y no en su contenedor.
  const visibles = s => [...s.querySelectorAll(BLOQUES)].filter(e => e.getClientRects().length && !e.closest('[hidden]') && !e.querySelector(BLOQUES)
    && !(e.tagName !== 'SUMMARY' && e.closest('details:not([open])')));
  const finContenido = s => Math.max(0, ...visibles(s).map(e => e.getBoundingClientRect().bottom));
  function enfocarBloque(e) {
    if (!e.matches('a, button, summary, [tabindex]')) { e.setAttribute('tabindex', '-1'); e.classList.add('foco-lectura'); }
    e.focus({ preventScroll: true });
  }

  function avanzar() {
    const s = diapositivas[indice], alto = window.innerHeight;
    if (s.contains(pasos[0]) && revelarPaso()) return;
    const bloques = visibles(s);
    if (finContenido(s) > alto + 4) {
      const destino = bloques.find(e => { const r = e.getBoundingClientRect(); return r.bottom > alto && r.top >= alto * 0.5; })
        || bloques.find(e => e.getBoundingClientRect().top >= alto - 4);
      if (destino && destino !== document.activeElement) {
        window.scrollTo({ top: window.scrollY + destino.getBoundingClientRect().top - 40, behavior: 'auto' });
        enfocarBloque(destino);
        return;
      }
      const antes = window.scrollY;
      window.scrollBy({ top: alto * 0.85, behavior: 'auto' });
      if (window.scrollY !== antes) return;   // si ya no se puede bajar más, se pasa a la siguiente
    }
    if (indice < diapositivas.length - 1) mostrar(indice + 1);
  }

  function retroceder() {
    if (window.scrollY > 4) {
      window.scrollBy({ top: -window.innerHeight * 0.85, behavior: 'auto' });
      if (window.scrollY <= 4) { encabezado(diapositivas[indice]).focus({ preventScroll: true }); return; }
      const destino = visibles(diapositivas[indice]).find(e => e.getBoundingClientRect().top >= 0);
      if (destino) enfocarBloque(destino);
      return;
    }
    if (indice > 0) mostrar(indice - 1);
  }

  function empezar() {
    presentando = true;
    document.body.classList.add('presentacion');
    presentar.textContent = 'Finalizar la presentación';
    anterior.hidden = siguiente.hidden = false;
    principal.after(controles);   // al final del orden de lectura, como en la pantalla
    pasos.forEach(p => { p.hidden = true; });
    mostrar(masCercana());
  }

  function terminar() {
    presentando = false;
    document.body.classList.remove('presentacion');
    presentar.textContent = 'Iniciar la presentación';
    anterior.hidden = siguiente.hidden = true;
    principal.before(controles);
    contador.textContent = '';
    diapositivas.forEach(s => { s.hidden = false; });
    pasos.forEach(p => { p.hidden = false; });
    diapositivas[indice].scrollIntoView({ block: 'start' });
    presentar.focus();
  }

  diapositivas.forEach(s => encabezado(s).setAttribute('tabindex', '-1'));
  pasos.forEach(p => p.setAttribute('tabindex', '-1'));
  presentar.hidden = false;
  presentar.addEventListener('click', () => (presentando ? terminar() : empezar()));
  anterior.addEventListener('click', retroceder);
  siguiente.addEventListener('click', avanzar);

  document.addEventListener('keydown', e => {
    if (!presentando || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'PageDown') { e.preventDefault(); avanzar(); }
    else if (e.key === 'PageUp') { e.preventDefault(); retroceder(); }
    else if (e.key === 'Escape' && !e.target.closest('details[open]')) { e.preventDefault(); terminar(); }
  });

  // Un enlace del índice lleva a la diapositiva y pone el foco en su encabezado.
  document.querySelectorAll('.indice a').forEach(a => a.addEventListener('click', e => {
    const i = diapositivas.findIndex(s => '#' + s.id === a.getAttribute('href'));
    if (i < 0) return;
    e.preventDefault();
    a.closest('details').open = false;
    if (presentando) { mostrar(i); return; }
    indice = i;
    diapositivas[i].scrollIntoView({ block: 'start' });
    encabezado(diapositivas[i]).focus({ preventScroll: true });
    history.replaceState(null, '', '#' + diapositivas[i].id);
  }));

  if (new URLSearchParams(location.search).has('presentacion')) empezar();
})();
