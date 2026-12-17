(() => {
  // 1. Mobile Menu
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.getElementById('mobile-menu');
  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!expanded));
      menu.hidden = expanded;
    });
    menu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        toggle.setAttribute('aria-expanded', 'false');
        menu.hidden = true;
      });
    });
  }

  // 2. DentalPro Light/Dark Mode Toggle
  const themeBtn = document.querySelector('[data-theme-toggle]');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const isDark = document.body.classList.toggle('theme-dark');
      themeBtn.setAttribute('aria-pressed', String(isDark));
      themeBtn.textContent = isDark ? '☀ Modo Claro' : '☾ Modo Escuro';
    });
  }

  // 3. DentalPro Accordion + Live Image Preview (explicit scrollHeight)
  const dpItems = Array.from(document.querySelectorAll('[data-dp-acc]'));
  const dpPreview = document.getElementById('dp-preview-img');
  const closeDp = (item) => {
    const p = item.querySelector('.dp-acc-panel');
    const b = item.querySelector('.dp-acc-trigger');
    if (!p || !item.classList.contains('is-active')) return;
    p.style.height = `${p.scrollHeight}px`;
    void p.offsetHeight;
    item.classList.remove('is-active');
    if (b) b.setAttribute('aria-expanded', 'false');
    p.style.height = '0px';
  };
  const openDp = (item) => {
    const p = item.querySelector('.dp-acc-panel');
    const b = item.querySelector('.dp-acc-trigger');
    if (!p) return;
    item.classList.add('is-active');
    if (b) b.setAttribute('aria-expanded', 'true');
    p.style.height = `${p.scrollHeight}px`;
    const imgSrc = item.getAttribute('data-img');
    if (dpPreview && imgSrc) dpPreview.src = imgSrc;
  };
  dpItems.forEach((item) => {
    const b = item.querySelector('.dp-acc-trigger');
    const p = item.querySelector('.dp-acc-panel');
    if (!b || !p) return;
    p.style.height = item.classList.contains('is-active') ? 'auto' : '0px';
    p.addEventListener('transitionend', (e) => {
      if (e.propertyName === 'height' && item.classList.contains('is-active')) p.style.height = 'auto';
    });
    b.addEventListener('click', () => {
      const active = item.classList.contains('is-active');
      dpItems.forEach((o) => { if (o !== item) closeDp(o); });
      if (active) closeDp(item); else openDp(item);
    });
  });

  // 4. Filterable Grids (DENTRAL & Happy Dental)
  document.querySelectorAll('[data-filter-group]').forEach((group) => {
    const btns = Array.from(group.querySelectorAll('[data-filter]'));
    const cards = Array.from(group.querySelectorAll('[data-category]'));
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-filter');
        btns.forEach((b) => b.classList.toggle('is-active', b === btn));
        cards.forEach((c) => {
          const match = cat === 'todos' || c.getAttribute('data-category') === cat;
          c.classList.toggle('is-hidden', !match);
        });
      });
    });
  });

  // 5. Tabs (Dently, Free Dental Care, Patient Portal)
  document.querySelectorAll('[data-tabs]').forEach((shell) => {
    const tabs = Array.from(shell.querySelectorAll('[data-tab-target]'));
    const panels = Array.from(shell.querySelectorAll('[role="tabpanel"]'));
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const id = tab.getAttribute('data-tab-target');
        tabs.forEach((t) => {
          const on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', String(on));
        });
        panels.forEach((p) => {
          p.hidden = p.id !== id;
        });
      });
    });
  });

  // 6. Stepper / Carousel (Dental Landing Page)
  const carousel = document.querySelector('[data-carousel]');
  if (carousel) {
    const slides = Array.from(carousel.querySelectorAll('[data-slide]'));
    const dots = Array.from(carousel.querySelectorAll('[data-slide-to]'));
    const prev = carousel.querySelector('[data-prev]');
    const next = carousel.querySelector('[data-next]');
    let idx = 0;
    const show = (n) => {
      idx = (n + slides.length) % slides.length;
      slides.forEach((s, i) => { s.hidden = i !== idx; });
      dots.forEach((d, i) => {
        d.classList.toggle('is-active', i === idx);
        d.setAttribute('aria-current', i === idx ? 'true' : 'false');
      });
    };
    if (prev) prev.addEventListener('click', () => show(idx - 1));
    if (next) next.addEventListener('click', () => show(idx + 1));
    dots.forEach((d, i) => d.addEventListener('click', () => show(i)));
  }

  // 7. FAQ Accordion (explicit scrollHeight)
  document.querySelectorAll('[data-faq]').forEach((item) => {
    const btn = item.querySelector('.faq-trigger');
    const panel = item.querySelector('.faq-panel');
    if (!btn || !panel) return;
    btn.addEventListener('click', () => {
      const open = item.classList.contains('is-open');
      if (open) {
        panel.style.height = `${panel.scrollHeight}px`;
        void panel.offsetHeight;
        item.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
        panel.style.height = '0px';
      } else {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
        panel.style.height = `${panel.scrollHeight}px`;
      }
    });
    panel.addEventListener('transitionend', (e) => {
      if (e.propertyName === 'height' && item.classList.contains('is-open')) panel.style.height = 'auto';
    });
  });

  // 8. Scroll Progress Bar
  const bar = document.querySelector('.scroll-progress');
  if (bar) {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = `scaleX(${pct})`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // 9. GSAP + ScrollTrigger choreography (Emil Kowalski / site-motion-3d compliant)
  if (window.gsap) {
    if (window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);
    const mm = window.gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const heroEls = document.querySelectorAll('[data-hero-anim]');
      if (heroEls.length) {
        window.gsap.fromTo(
          heroEls,
          { opacity: 0, y: 18, scale: 0.97 },
          { opacity: 1, y: 0, scale: 1, duration: 0.58, stagger: 0.08, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      }
      document.querySelectorAll('[data-reveal]').forEach((el) => {
        window.gsap.fromTo(
          el,
          { opacity: 0, y: 20, scale: 0.98 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.55,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: window.ScrollTrigger ? { trigger: el, start: 'top 90%', once: true } : undefined,
          }
        );
      });
    });
  }
})();
