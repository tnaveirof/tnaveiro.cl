(() => {
  const control = document.querySelector('.motion-control');
  const diagram = document.getElementById('red-oficina');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function setPlaying(playing) {
    diagram.dataset.playing = String(playing);
    control.dataset.playing = String(playing);
    control.setAttribute('aria-label', playing
      ? 'Pausar animación del diagrama'
      : 'Activar animación del diagrama');
  }

  control.addEventListener('click', () => setPlaying(diagram.dataset.playing !== 'true'));
  reducedMotion.addEventListener('change', event => setPlaying(!event.matches));
  setPlaying(!reducedMotion.matches);
  control.hidden = false;
})();
