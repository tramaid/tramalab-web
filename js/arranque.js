/* Va en el <head>: prepara la página para la entrada y, si algo falla, la muestra completa. */
(() => {
  const raiz = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate || !window.IntersectionObserver) return;
  raiz.classList.add('mov');
  setTimeout(() => { if (!window.movimientoListo) raiz.classList.remove('mov'); }, 4000);
})();
