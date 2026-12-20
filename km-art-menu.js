/* A single accessible menu controller for the entire KM.dev site. */
(() => {
  const panel = document.getElementById('menuOverlay');
  const toggle = document.getElementById('hamburgerBtn');
  if (!panel || !toggle || !panel.classList.contains('km-art-menu')) return;
  const nav = panel.querySelector('.kam-nav');
  const art = panel.querySelector('.kam-art');
  const links = Array.from(nav.querySelectorAll('a'));
  const root = document.body;
  let previousOverflow = '';
  let previousFocus = null;
  let open = false;
  const label = () => document.documentElement.lang === 'nl' ? (open ? 'Menu sluiten' : 'Menu openen') : (open ? 'Close menu' : 'Open menu');
  const reflect = () => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', label());
    panel.setAttribute('aria-hidden', String(!open));
    panel.inert = !open;
  };
  function setOpen(value, restoreFocus = true) {
    if (open === value) return;
    open = value;
    if (open) {
      previousOverflow = root.style.overflow;
      previousFocus = document.activeElement;
      root.style.overflow = 'hidden';
      panel.scrollTop = 0;
      root.classList.add('km-art-open');
    } else {
      root.classList.remove('km-art-open');
      root.style.overflow = previousOverflow;
      delete art.dataset.art;
    }
    panel.classList.toggle('open', open);
    toggle.classList.toggle('open', open);
    reflect();
    if (!open && restoreFocus && previousFocus instanceof HTMLElement) previousFocus.focus({preventScroll:true});
  }
  toggle.setAttribute('aria-controls',panel.id);
  reflect();
  toggle.addEventListener('click', () => setOpen(!open));
  // Capture before the existing calendar listener so its scroll lock wins.
  panel.addEventListener('click', e => {
    const link = e.target.closest('a');
    if (link) setOpen(false, false);
  }, true);
  links.forEach((link,i) => {
    const select = () => { art.dataset.art = String(i); };
    link.addEventListener('mouseenter', select);
    link.addEventListener('focus', select);
  });
  nav.addEventListener('mouseleave', () => delete art.dataset.art);
  document.addEventListener('km:langchange', reflect);
  document.addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
    if (e.key === 'Tab') {
      const items = [...document.querySelectorAll('.pill-nav a,.pill-nav button'),...panel.querySelectorAll('a,button')].filter(el=>!el.disabled && el.getClientRects().length);
      const idx=items.indexOf(document.activeElement);
      if(e.shiftKey && idx<=0){e.preventDefault();items.at(-1)?.focus();}
      else if(!e.shiftKey && (idx===items.length-1||idx<0)){e.preventDefault();items[0]?.focus();}
    }
  });
  window.addEventListener('pageshow', () => { if(open) setOpen(false,false); });
})();
