(() => {
  const control = document.querySelector('.motion-control');
  const diagram = document.getElementById('red-oficina');
  const wiring = document.getElementById('cableado');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function setPlaying(playing) {
    for (const element of [diagram, wiring, control]) element.dataset.playing = String(playing);
    control.setAttribute('aria-label', playing
      ? 'Pausar animación de la red'
      : 'Activar animación de la red');
  }

  control.addEventListener('click', () => setPlaying(diagram.dataset.playing !== 'true'));
  reducedMotion.addEventListener('change', event => setPlaying(!event.matches));
  setPlaying(!reducedMotion.matches);
  control.hidden = false;
})();
