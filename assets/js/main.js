/* Sublime Odontologia — Interações, Parallax, Galeria Arrastável e Lightbox */
(() => {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Mobile Drawer
  const menuToggle = document.querySelector('.menu-toggle');
  const drawer = document.getElementById('mobile-drawer');
  if (menuToggle && drawer) {
    const closeDrawer = () => {
      drawer.hidden = true;
      menuToggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    };
    menuToggle.addEventListener('click', () => {
      const open = drawer.hidden;
      drawer.hidden = !open;
      menuToggle.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });
    drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', closeDrawer));
    window.addEventListener('keydown', e => { if (e.key === 'Escape' && !drawer.hidden) closeDrawer(); });
  }

  // 2. Scroll progress bar
  const progressBar = document.querySelector('.scroll-progress');
  if (progressBar) {
    const updateProgress = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, window.scrollY / max))})`;
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
  }

  // 3. GSAP + ScrollTrigger choreography & Parallax
  if (window.gsap && window.ScrollTrigger && !prefersReduced) {
    gsap.registerPlugin(ScrollTrigger);

    gsap.from('[data-hero-anim]', {
      y: 34,
      opacity: 0,
      duration: 0.9,
      stagger: 0.14,
      ease: 'power3.out',
      clearProps: 'transform,opacity'
    });

    gsap.utils.toArray('[data-reveal]').forEach(el => {
      gsap.from(el, {
        y: 36,
        opacity: 0,
        duration: 0.85,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: el, start: 'top 84%', once: true }
      });
    });

    // Horizontal parallax watermark in Gallery
    const pWord = document.querySelector('[data-parallax-x]');
    if (pWord) {
      gsap.to(pWord, {
        xPercent: -18,
        ease: 'none',
        scrollTrigger: {
          trigger: '#galeria',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.8
        }
      });
    }

    // Vertical parallax photo in Craft section
    const pImg = document.querySelector('[data-parallax-y]');
    if (pImg) {
      gsap.to(pImg, {
        yPercent: 14,
        ease: 'none',
        scrollTrigger: {
          trigger: pImg.closest('.parallax-frame'),
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.6
        }
      });
    }
  }

  // 4. Interactive Specialties -> sync with 3D Dental Arch (#2)
  const specButtons = [...document.querySelectorAll('[data-arch-mode]')];
  const archLabel = document.getElementById('arch-label');
  const modeLabels = {
    reabilitacao: 'Foco 01 · Reabilitação Integrada',
    diagnostico: 'Foco 02 · Análise Diagnóstica',
    estetica: 'Foco 03 · Estética Anterior',
    manutencao: 'Foco 04 · Proteção e Longevidade'
  };
  specButtons.forEach(btn => {
    const activate = () => {
      const mode = btn.dataset.archMode;
      specButtons.forEach(b => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      if (archLabel && modeLabels[mode]) {
        archLabel.innerHTML = `<span class="glass-pill__dot" aria-hidden="true"></span>${modeLabels[mode]}`;
      }
      window.dispatchEvent(new CustomEvent('sublime:arch-mode', { detail: { mode } }));
    };
    btn.addEventListener('click', activate);
    btn.addEventListener('mouseenter', () => {
      if (window.matchMedia('(hover: hover)').matches) activate();
    });
  });

  // Oryzo-style floating section HUD sync
  const hudDots = [...document.querySelectorAll('[data-hud]')];
  const mainSections = [...document.querySelectorAll('main > section[id]')];
  if (hudDots.length && mainSections.length) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          hudDots.forEach(d => d.classList.toggle('is-active', d.dataset.hud === id));
        }
      });
    }, { threshold: 0.45 });
    mainSections.forEach(s => io.observe(s));
  }

  // 5. Interactive Draggable Gallery + Lightbox
  const track = document.getElementById('gallery-track');
  const cards = [...document.querySelectorAll('.gallery-card')];
  const prevBtn = document.getElementById('gal-prev');
  const nextBtn = document.getElementById('gal-next');
  const countEl = document.getElementById('gallery-count');
  const barEl = document.getElementById('gallery-bar');

  if (track && cards.length) {
    const updateGalleryUI = () => {
      const maxScroll = Math.max(1, track.scrollWidth - track.clientWidth);
      const ratio = Math.min(1, Math.max(0, track.scrollLeft / maxScroll));
      const idx = Math.min(cards.length, Math.max(1, Math.round(ratio * (cards.length - 1)) + 1));
      if (countEl) countEl.textContent = `${String(idx).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
      if (barEl) barEl.style.width = `${Math.max(20, ratio * 100)}%`;
    };
    track.addEventListener('scroll', updateGalleryUI, { passive: true });
    updateGalleryUI();

    const stepSize = () => (cards[0]?.offsetWidth || 380) + 24;
    prevBtn?.addEventListener('click', () => track.scrollBy({ left: -stepSize(), behavior: 'smooth' }));
    nextBtn?.addEventListener('click', () => track.scrollBy({ left: stepSize(), behavior: 'smooth' }));

    // Mouse drag to scroll
    let isDown = false, startX = 0, scrollStart = 0, dragged = false;
    track.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      isDown = true;
      dragged = false;
      startX = e.pageX;
      scrollStart = track.scrollLeft;
      track.classList.add('is-dragging');
    });
    window.addEventListener('pointermove', e => {
      if (!isDown) return;
      const dx = e.pageX - startX;
      if (Math.abs(dx) > 6) dragged = true;
      track.scrollLeft = scrollStart - dx * 1.15;
    });
    window.addEventListener('pointerup', () => {
      isDown = false;
      track.classList.remove('is-dragging');
      setTimeout(() => { dragged = false; }, 60);
    });

    // Lightbox
    const lightbox = document.getElementById('lightbox');
    const lbImg = document.getElementById('lb-img');
    const lbTitle = document.getElementById('lb-title');
    const lbDesc = document.getElementById('lb-desc');
    const lbCounter = document.getElementById('lb-counter');
    let currentLb = 0;

    const items = cards.map(c => ({
      src: c.querySelector('img')?.getAttribute('src') || '',
      alt: c.querySelector('img')?.getAttribute('alt') || '',
      title: c.querySelector('h3')?.textContent || '',
      desc: c.querySelector('p')?.textContent || ''
    }));

    const renderLb = idx => {
      currentLb = (idx + items.length) % items.length;
      const item = items[currentLb];
      lbImg.src = item.src;
      lbImg.alt = item.alt;
      lbTitle.textContent = item.title;
      lbDesc.textContent = item.desc;
      lbCounter.textContent = `${String(currentLb + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
    };

    const openLb = idx => {
      renderLb(idx);
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
    };
    const closeLb = () => {
      lightbox.hidden = true;
      document.body.style.overflow = '';
    };

    cards.forEach((card, i) => {
      card.addEventListener('click', () => {
        if (!dragged) openLb(i);
      });
    });
    document.getElementById('lb-close')?.addEventListener('click', closeLb);
    document.getElementById('lb-prev')?.addEventListener('click', () => renderLb(currentLb - 1));
    document.getElementById('lb-next')?.addEventListener('click', () => renderLb(currentLb + 1));
    lightbox?.addEventListener('click', e => { if (e.target === lightbox) closeLb(); });
    window.addEventListener('keydown', e => {
      if (!lightbox || lightbox.hidden) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') renderLb(currentLb - 1);
      if (e.key === 'ArrowRight') renderLb(currentLb + 1);
    });
  }

  // 6. Compact FAQ accordion
  document.querySelectorAll('.faq-item').forEach(item => {
    const trigger = item.querySelector('.faq-trigger');
    trigger?.addEventListener('click', () => {
      const open = item.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', String(open));
    });
  });

  // 7. Ambient motion reel control + reduced-motion & viewport optimization
  const reelVideo = document.getElementById('sublime-reel');
  const reelToggle = document.getElementById('reel-toggle');
  const reelToggleText = document.getElementById('reel-toggle-text');
  if (reelVideo && reelToggle && reelToggleText) {
    let userPaused = false;
    const syncReelUI = () => {
      const paused = reelVideo.paused;
      reelToggle.setAttribute('aria-pressed', String(paused));
      reelToggle.setAttribute('aria-label', paused ? 'Reproduzir vídeo de ambiente' : 'Pausar vídeo de ambiente');
      reelToggleText.textContent = paused ? 'Reproduzir' : 'Pausar';
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      userPaused = true;
      reelVideo.pause();
      syncReelUI();
    }

    reelToggle.addEventListener('click', () => {
      if (reelVideo.paused) {
        userPaused = false;
        reelVideo.play().catch(() => {});
      } else {
        userPaused = true;
        reelVideo.pause();
      }
      syncReelUI();
    });

    reelVideo.addEventListener('play', syncReelUI);
    reelVideo.addEventListener('pause', syncReelUI);

    if ('IntersectionObserver' in window) {
      const reelObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (userPaused) return;
          if (entry.isIntersecting) {
            reelVideo.play().catch(() => {});
          } else {
            reelVideo.pause();
          }
        });
      }, { threshold: 0.15 });
      reelObserver.observe(reelVideo);
    }
  }
})();
