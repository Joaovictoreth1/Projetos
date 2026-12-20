export function mountEffects() {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const host = document.querySelector('[data-scene]');
  if (!host || motion.matches || !('IntersectionObserver' in window)) return;

  const reveal = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('is-revealed');
      reveal.unobserve(target);
    }
  }, { threshold: 0.12 });

  for (const target of document.querySelectorAll('[data-reveal]')) reveal.observe(target);

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    const idle = window.requestIdleCallback ?? ((callback) => setTimeout(callback, 160));
    idle(async () => {
      if (motion.matches) return;
      try {
        const { createScene } = await import('./scene.js');
        if (!motion.matches) createScene(host.querySelector('.scene-box'));
      } catch {
        // The illustration remains available when dynamic loading fails.
      }
    }, { timeout: 1000 });
  }, { rootMargin: '40px' });

  observer.observe(host);
}
