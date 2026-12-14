// Route 31 Interactive: small touches only. The site works the same without this file.
(() => {
  // A solid header once the page scrolls past the top.
  const top = document.querySelector('.top');
  if (top) {
    const set = () => top.classList.toggle('scrolled', window.scrollY > 24);
    set();
    window.addEventListener('scroll', set, { passive: true });
  }

  // "Copy" buttons (hidden until this runs, and only where copying works).
  if (navigator.clipboard) {
    for (const b of document.querySelectorAll('button[data-copy]')) {
      b.hidden = false;
      b.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(b.dataset.copy);
          b.textContent = 'Copied';
        } catch {
          b.textContent = 'Select and copy';
        }
        setTimeout(() => { b.textContent = 'Copy'; }, 1800);
      });
    }
  }
})();
