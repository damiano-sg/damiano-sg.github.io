// All interactive behaviour of the site, loaded on every page. Each block only runs
// if its elements are on the page. No frameworks; everything works without it too
// (content stays readable), the script only adds conveniences.

const root = document.documentElement;
const onEsc = (fn: () => void) => document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fn(); });

// ---- emails: the HTML only has "name [at] example [dot] com"; rebuild the real, clickable address ----
document.querySelectorAll<HTMLAnchorElement>('[data-email]').forEach((a) => {
  const email = a.dataset.email!.replace(' [at] ', '@').replace(/ \[dot\] /g, '.');
  a.href = `mailto:${email}`;
  if (a.dataset.keepLabel === undefined) a.textContent = email;
  a.removeAttribute('title');
});

// ---- light/dark switch (choice remembered in localStorage) ----
document.querySelector('[data-theme-toggle]')?.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch { /* private mode */ }
});

// ---- header hides when scrolling down, returns when scrolling up; reading-progress line ----
{
  const header = document.querySelector<HTMLElement>('.nav');
  const bar = document.querySelector<HTMLElement>('.progress span');
  let last = scrollY;
  const tick = () => {
    const y = scrollY;
    header?.classList.toggle('hide', y > last && y > 140);
    last = y;
    const h = root.scrollHeight - innerHeight;
    if (bar) bar.style.width = `${h > 0 ? Math.min(100, (y / h) * 100) : 0}%`;
  };
  addEventListener('scroll', tick, { passive: true });
  tick();
}

// ---- full-screen menu (phones) ----
{
  const ov = document.getElementById('menu-overlay');
  const btn = document.querySelector<HTMLButtonElement>('.menu-btn');
  if (ov && btn) {
    const set = (open: boolean) => {
      ov.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) ov.querySelector<HTMLElement>('.ov-close')?.focus(); else btn.focus({ preventScroll: true });
    };
    btn.addEventListener('click', () => set(true));
    ov.querySelector('.ov-close')?.addEventListener('click', () => set(false));
    onEsc(() => { if (!ov.hidden) set(false); });
  }
}

// ---- "Show all" / "Read more" buttons: <button data-more="id"> toggles .open on #id ----
document.querySelectorAll<HTMLButtonElement>('[data-more]').forEach((btn) => {
  const box = document.getElementById(btn.dataset.more!);
  const label = btn.textContent;
  btn.setAttribute('aria-expanded', 'false');
  btn.addEventListener('click', () => {
    const open = !!box?.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Show less' : label;
  });
});

// ---- slides, loaded only when asked: <button data-slides="url" data-target="id"> ----
document.querySelectorAll<HTMLButtonElement>('[data-slides]').forEach((b) => {
  b.setAttribute('aria-expanded', 'false');
  b.addEventListener('click', () => {
    const box = document.getElementById(b.dataset.target!);
    if (!box) return;
    if (!box.firstElementChild) {
      const f = document.createElement('iframe');
      f.src = b.dataset.slides!;
      f.title = 'Presentation slides';
      f.allowFullscreen = true;
      box.append(f);
    }
    const open = !box.classList.toggle('hidden');
    b.setAttribute('aria-expanded', String(open));
    const s = b.querySelector('span');
    if (s) s.textContent = open ? 'Hide slides' : 'Slides';
  });
});

// ---- photo / figure viewer: any img.zoom inside [data-gallery] (uses data-full for the big version) ----
{
  const imgs = [...document.querySelectorAll<HTMLImageElement>('[data-gallery] img.zoom')];
  if (imgs.length) {
    const dlg = document.createElement('dialog');
    dlg.className = 'lb';
    dlg.setAttribute('aria-label', 'Image viewer');
    dlg.innerHTML = '<img alt=""><div class="bar"><button data-p>‹ Prev</button><span data-c></span><button data-x>Close ✕</button><button data-n>Next ›</button></div>';
    document.body.append(dlg);
    const big = dlg.querySelector('img')!;
    const count = dlg.querySelector<HTMLElement>('[data-c]')!;
    let i = 0;
    const show = (k: number) => {
      i = (k + imgs.length) % imgs.length;
      big.src = imgs[i].dataset.full || imgs[i].currentSrc || imgs[i].src;
      big.alt = imgs[i].alt;
      const cap = imgs[i].dataset.caption;
      count.textContent = `${i + 1} / ${imgs.length}${cap ? ` · ${cap}` : ''}`;
    };
    imgs.forEach((im, k) => {
      im.tabIndex = 0;
      const open = () => { show(k); dlg.showModal(); };
      im.addEventListener('click', open);
      im.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
    });
    const single = imgs.length < 2;
    dlg.querySelectorAll<HTMLElement>('[data-p],[data-n]').forEach((b) => (b.hidden = single));
    dlg.querySelector<HTMLElement>('[data-p]')!.onclick = () => show(i - 1);
    dlg.querySelector<HTMLElement>('[data-n]')!.onclick = () => show(i + 1);
    dlg.querySelector<HTMLElement>('[data-x]')!.onclick = () => dlg.close();
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(i - 1);
      if (e.key === 'ArrowRight') show(i + 1);
    });
  }
}

// ---- filters + search: [data-scope] with .chip[data-f] buttons, input[data-q], items [data-k] ----
document.querySelectorAll<HTMLElement>('[data-scope]').forEach((scope) => {
  const items = [...scope.querySelectorAll<HTMLElement>('[data-k]')];
  const chips = [...scope.querySelectorAll<HTMLButtonElement>('.chip[data-f]')];
  let f = '*', q = '';
  const apply = () => {
    items.forEach((el) => {
      const ok = (f === '*' || el.dataset.k!.split(' ').includes(f)) && (!q || el.textContent!.toLowerCase().includes(q));
      el.classList.toggle('hidden', !ok);
    });
    scope.querySelector('[data-empty]')?.classList.toggle('hidden', items.some((el) => !el.classList.contains('hidden')));
  };
  chips.forEach((c) => c.addEventListener('click', () => {
    f = c.dataset.f!;
    chips.forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
    apply();
  }));
  scope.querySelector<HTMLInputElement>('[data-q]')?.addEventListener('input', (e) => {
    q = (e.target as HTMLInputElement).value.trim().toLowerCase();
    apply();
  });
});

// ---- side menu that follows your position (Projects page) ----
{
  const spy = document.querySelector<HTMLElement>('[data-spy]');
  if (spy) {
    const links = [...spy.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')];
    const byId = new Map(links.map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
    const mark = (a: HTMLAnchorElement) => {
      links.forEach((x) => x.removeAttribute('aria-current'));
      a.setAttribute('aria-current', 'true');
      // on phones the menu is a sideways-scrolling row: keep the active name in view
      if (spy.scrollWidth > spy.clientWidth) spy.scrollTo({ left: a.offsetLeft - spy.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' });
    };
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { const a = byId.get(en.target.id); if (a) mark(a); } });
    }, { rootMargin: '-25% 0px -65% 0px' });
    byId.forEach((_, id) => { const el = document.getElementById(id); if (el) obs.observe(el); });
    if (links[0]) mark(links[0]);
  }
}
