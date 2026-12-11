/* Yandis' Ulwazi Foundation · interactions */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------- Fallback: libraries missing (offline) → show everything ----------
  if (!window.gsap || !window.ScrollTrigger) {
    document.documentElement.classList.remove('js');
    $('.preloader')?.remove();
    buildStatic();
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  // mobile browsers resize the viewport when the address bar hides; don't re-layout pins for that
  ScrollTrigger.config({ ignoreMobileResize: true });
  addEventListener('orientationchange', () => setTimeout(() => ScrollTrigger.refresh(), 350));

  // ---------- Smooth scroll ----------
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  const scrollTo = (target) => lenis ? lenis.scrollTo(target, { offset: 0, duration: 1.6 }) : $(target)?.scrollIntoView({ behavior: 'smooth' });
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2 || !$(id)) return;
    e.preventDefault(); closeMenu(); scrollTo(id === '#top' ? 0 : id);
  }));

  // ---------- Build dynamic DOM (board, mosaic, plots) ----------
  function buildStatic() {
    const board = $('#board');
    if (board && !board.querySelector('.sq')) {
      const frag = document.createDocumentFragment();
      for (let i = 0; i < 64; i++) {
        const row = Math.floor(i / 8), file = i % 8, rank = 8 - row;
        const d = document.createElement('div');
        d.className = 'sq ' + ((rank + file) % 2 === 0 ? 'd' : 'l');
        d.dataset.rank = rank; d.dataset.file = file;
        frag.appendChild(d);
      }
      board.prepend(frag);
    }
    const mosaic = $('#mosaic');
    if (mosaic && !mosaic.children.length) {
      for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) {
        const t = document.createElement('div'); t.className = 'tile';
        t.innerHTML = `<div class="tile__f ${(r + c) % 2 ? 'd' : 'l'}"></div><div class="tile__b" style="background-position:${(c / 7) * 100}% ${(r / 5) * 100}%"></div>`;
        mosaic.appendChild(t);
      }
    }
    const plots = $('#plots');
    if (plots && !plots.children.length) {
      for (let i = 0; i < 20; i++) {
        const p = document.createElement('div');
        p.className = 'plot' + (i < 2 ? ' pilot grown' : '');
        p.innerHTML = (i < 2 ? '<span class="plot__tag">Pilot</span>' : '') +
          `<svg viewBox="0 0 60 60"><line class="soilLine" x1="8" y1="54" x2="52" y2="54"/><path class="stem" d="M30 54 C30 44 30 36 30 24"/><path class="leafL" d="M30 34 C22 34 14 28 13 18 C22 18 29 24 30 34Z"/><path class="leafR" d="M30 28 C31 18 38 11 48 10 C48 20 40 27 30 28Z"/></svg>`;
        plots.appendChild(p);
      }
    }
  }
  buildStatic();

  // ---------- Text splitting ----------
  function splitWords(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(w => `<span class="w">${w}</span>`).join(' ');
    return $$('.w', el);
  }
  function splitLines(el) {
    // walk text + <em> keeping markup, wrap each word, then group by line
    const tokens = [];
    el.childNodes.forEach(n => {
      if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach(t => t && tokens.push({ t, em: false }));
      else n.textContent.split(/(\s+)/).forEach(t => t && tokens.push({ t, em: true }));
    });
    // merge adjacent non-space tokens (e.g. "<em>positivity</em>" + ",") into one word
    const wordsHtml = []; let cur = null;
    tokens.forEach(k => {
      if (/^\s+$/.test(k.t)) { cur = null; return; }
      const h = k.em ? `<em>${k.t}</em>` : k.t;
      if (cur === null) { wordsHtml.push(h); cur = wordsHtml.length - 1; } else wordsHtml[cur] += h;
    });
    el.innerHTML = wordsHtml.map(h => `<span class="wd">${h}</span>`).join(' ');
    const lines = []; let top = null;
    $$('.wd', el).forEach(w => {
      if (w.offsetTop !== top) { lines.push([]); top = w.offsetTop; }
      lines[lines.length - 1].push(w.innerHTML);
    });
    el.innerHTML = lines.map(l => `<span class="sl"><span>${l.join(' ')}</span></span>`).join('');
    return $$('.sl > span', el);
  }

  // ---------- Preloader → intro ----------
  const pre = $('.preloader');
  const words = ['Ulwazi', 'Knowledge', 'Light', 'Growth'];
  const intro = () => {
    gsap.from('.hero .line__in', { yPercent: 110, rotate: 3, duration: 1.3, stagger: .12, ease: 'expo.out' });
    gsap.from('.hero__top > *, .hero__lede, .hero__actions > *, .hero__hint', { y: 24, opacity: 0, duration: 1, stagger: .08, delay: .45, ease: 'power3.out' });
    gsap.from('.nav', { yPercent: -160, duration: 1.1, delay: .2, ease: 'expo.out', clearProps: 'transform', onComplete: () => $('.nav').style.transform = '' });
    gsap.fromTo(heroState, { r: 0 }, { r: baseR(), duration: 1.6, delay: .2, ease: 'expo.out' });
    lenis?.start();
  };
  if (reduce) { pre.remove(); lenis?.start(); }
  else {
    const st = { v: 0 }; let wi = 0;
    const wordTimer = setInterval(() => { wi = (wi + 1) % words.length; $('.preloader__word').textContent = words[wi]; }, 420);
    gsap.timeline()
      .to(st, { v: 100, duration: 2, ease: 'power2.inOut', onUpdate: () => {
        $('.preloader__count').textContent = Math.round(st.v);
        $('.preloader__fill').style.clipPath = `inset(${100 - st.v}% 0 0 0)`;
      } })
      .to('.preloader__bulb', { scale: 1.25, duration: .4, ease: 'power2.in' })
      .add(() => clearInterval(wordTimer))
      .to(pre, { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut' }, '+=.05')
      .add(intro, '-=.55')
      .add(() => pre.remove());
    pre.style.clipPath = 'inset(0 0 0% 0)';
  }

  // ---------- Hero torch ----------
  const hero = $('.hero');
  const baseR = () => Math.max(160, Math.min(innerWidth, innerHeight) * .28);
  const heroState = { x: innerWidth * .62, y: innerHeight * .42, tx: innerWidth * .62, ty: innerHeight * .42, r: reduce ? 9999 : 0, boost: 0 };
  let userMoved = false, touchTimer;
  if (!fine) $('.hero__hint').lastChild.textContent = 'Tap the picture to shine your light';
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const b = hero.getBoundingClientRect();
    heroState.tx = e.clientX - b.left; heroState.ty = e.clientY - b.top; userMoved = true;
  });
  // touch: a tap moves the light there for a few seconds, then it wanders again
  hero.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    const b = hero.getBoundingClientRect();
    heroState.tx = e.clientX - b.left; heroState.ty = e.clientY - b.top; userMoved = true;
    clearTimeout(touchTimer); touchTimer = setTimeout(() => { userMoved = false; }, 3500);
  });
  hero.addEventListener('pointerdown', () => gsap.to(heroState, { boost: 1, duration: .6, ease: 'expo.out' }));
  addEventListener('pointerup', () => gsap.to(heroState, { boost: 0, duration: 1, ease: 'expo.out' }));
  ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom top', scrub: true,
    onUpdate: s => heroState.scroll = s.progress });
  gsap.ticker.add(t => {
    if (!userMoved) { // ambient wander for touch / idle
      const w = hero.clientWidth, h = hero.clientHeight;
      heroState.tx = w * (.55 + Math.sin(t * .35) * .28); heroState.ty = h * (.45 + Math.sin(t * .55) * .18);
    }
    heroState.x = lerp(heroState.x, heroState.tx, .09); heroState.y = lerp(heroState.y, heroState.ty, .09);
    const r = heroState.r * (1 + heroState.boost * .8) + (heroState.scroll || 0) * innerWidth * 1.2;
    hero.style.setProperty('--x', heroState.x + 'px'); hero.style.setProperty('--y', heroState.y + 'px');
    hero.style.setProperty('--r', r + 'px');
  });
  gsap.to('.hero__title', { yPercent: -18, opacity: .2, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });

  // ---------- Marquee (velocity reactive) ----------
  const track = $('.marquee__track');
  const mq = gsap.to(track, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
  let dir = 1;
  ScrollTrigger.create({ onUpdate: s => {
    const v = s.getVelocity();
    if (s.direction !== dir) { dir = s.direction; }
    gsap.to(mq, { timeScale: dir * (1 + Math.min(Math.abs(v) / 400, 5)), duration: .3, overwrite: true });
    gsap.to(mq, { timeScale: dir, duration: 1.2, delay: .3, overwrite: false });
  } });

  // ---------- Generic reveals ----------
  document.fonts.ready.then(() => {
    $$('.split-lines').forEach(el => {
      const lines = splitLines(el);
      gsap.from(lines, { yPercent: 105, duration: 1.2, stagger: .09, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
    });
    const ws = splitWords($('[data-words]'));
    gsap.to(ws, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '[data-words]', start: 'top 80%', end: 'bottom 45%', scrub: true } });
    ScrollTrigger.refresh();
  });

  ScrollTrigger.batch('.reveal', { start: 'top 90%', onEnter: b => gsap.to(b, { opacity: 1, y: 0, duration: 1.1, stagger: .08, ease: 'expo.out' }) });
  $$('.reveal-img').forEach(el => gsap.to(el, { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%' } }));
  $$('[data-parallax]').forEach(img => gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  gsap.to('.vm__ghost', { rotate: 30, yPercent: -30, ease: 'none', scrollTrigger: { trigger: '.vm', start: 'top bottom', end: 'bottom top', scrub: true } });

  // counters
  $$('[data-count]').forEach(el => {
    const to = +el.dataset.count, o = { v: 0 };
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () =>
      gsap.to(o, { v: to, duration: 2, ease: 'power3.out', onUpdate: () => el.textContent = Math.round(o.v) }) });
  });

  // ---------- Pillars accordion ----------
  const pillars = $$('.pillar');
  const openPillar = p => { pillars.forEach(x => x.classList.toggle('is-open', x === p)); };
  pillars.forEach(p => { p.addEventListener('mouseenter', () => fine && openPillar(p)); p.addEventListener('click', () => openPillar(p)); });

  // ---------- Pawn's journey ----------
  const squares = $$('#board .sq'), piece = $('#piece'), vals = $$('#values li'), rankNum = $('#rankNum');
  let lastRank = 0;
  function setRank(rank, queen) {
    if (rank === lastRank && piece.classList.contains('is-queen') === queen) return;
    lastRank = rank;
    piece.style.setProperty('--rank', rank);
    piece.classList.toggle('is-queen', queen);
    rankNum.textContent = rank;
    squares.forEach(s => {
      const r = +s.dataset.rank;
      s.classList.toggle('lit', r < rank);
      s.classList.toggle('row-now', r === rank);
      s.classList.toggle('trail', r < rank && +s.dataset.file === 4);
    });
    vals.forEach(v => { const r = +v.dataset.rank; v.classList.toggle('is-now', r === rank); v.classList.toggle('is-past', r < rank); });
  }
  setRank(1, false);
  const jt = gsap.timeline({ scrollTrigger: { trigger: '.journey', start: 'top top', end: () => '+=' + innerHeight * 4.2, pin: '.journey__pin', scrub: .6,
    onUpdate: s => {
      const p = s.progress;
      setRank(clamp(Math.floor(p * 8.4) + 1, 1, 8), p > .93);
      $('.journey__pin').style.setProperty('--p', p);
    } } });
  jt.fromTo('#board', { rotateX: 58, rotateZ: -14 }, { rotateX: 46, rotateZ: 10, ease: 'none' });

  // ---------- Chess → garden mosaic ----------
  const tiles = $$('#mosaic .tile');
  gsap.timeline({ scrollTrigger: { trigger: '.mosaic', start: 'top top', end: () => '+=' + innerHeight * 1.8, pin: '.mosaic__pin', scrub: .8 } })
    .from('.mosaic__text > *', { y: 40, opacity: 0, stagger: .1, duration: .3 })
    .to(tiles, { rotateY: 180, ease: 'power2.inOut', duration: 1, stagger: { grid: [6, 8], from: 'start', amount: 1.2 } }, '<.1')
    .to('#mosaic', { borderRadius: 28, gap: 0, duration: .3 });

  // ---------- 20 gardens ----------
  const plots = $$('#plots .plot'), plotCount = $('#plotCount');
  ScrollTrigger.create({ trigger: '#plots', start: 'top 75%', end: 'bottom 35%', scrub: true, onUpdate: s => {
    const n = 2 + Math.round(s.progress * 18);
    plots.forEach((p, i) => i >= 2 && p.classList.toggle('grown', i < n));
    plotCount.textContent = n;
  } });

  // ---------- Moments horizontal ----------
  const mtrack = $('#track');
  const dist = () => mtrack.scrollWidth - innerWidth;
  const htween = gsap.to(mtrack, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.moments', start: 'top top', end: () => '+=' + dist(), pin: '.moments__pin', scrub: .8, invalidateOnRefresh: true } });
  gsap.to('.moments__bgword', { xPercent: -30, ease: 'none', scrollTrigger: { trigger: '.moments', start: 'top top', end: () => '+=' + dist(), scrub: true } });
  $$('.m-card').forEach(c => {
    gsap.fromTo($('img', c), { xPercent: 6 }, { xPercent: -6, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: htween, start: 'left right', end: 'right left', scrub: true } });
    gsap.from(c, { y: 80, rotate: 3, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: c, containerAnimation: htween, start: 'left 95%' } });
  });

  // ---------- Priorities bars ----------
  $$('.bar').forEach(b => ScrollTrigger.create({ trigger: b, start: 'top 85%', once: true, onEnter: () => b.classList.add('in') }));
  gsap.from('.prio__item', { opacity: 0, x: -40, stagger: .08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.prio', start: 'top 80%' } });
  gsap.from('.orbit', { scale: .6, opacity: 0, rotate: -40, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.orbit', start: 'top 80%' } });

  // ---------- Involve cards: spotlight + tilt ----------
  $$('.card').forEach(c => {
    c.addEventListener('pointermove', e => {
      const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
      if (fine) c.style.transform = `perspective(800px) rotateX(${(.5 - y) * 8}deg) rotateY(${(x - .5) * 10}deg)`;
    });
    c.addEventListener('pointerleave', () => c.style.transform = '');
    c.addEventListener('click', () => {
      const chip = $$('.chip').find(ch => ch.textContent.trim() === c.dataset.topic.replace('&amp;', '&'));
      chip && chip.classList.add('on');
    });
  });
  gsap.from('.card', { y: 60, opacity: 0, stagger: .07, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.cards', start: 'top 85%' } });

  // ---------- Form → mailto ----------
  $$('.chip').forEach(ch => ch.addEventListener('click', () => ch.classList.toggle('on')));
  $('#form').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#f-name'); const f = name.closest('.field');
    if (!name.value.trim()) { f.classList.add('err'); gsap.fromTo(f, { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1,.3)' }); name.focus(); return; }
    f.classList.remove('err');
    const topics = $$('.chip.on').map(c => c.textContent.trim());
    const body = `Hello Yandis' Ulwazi Foundation,\n\n${$('#f-msg').value.trim() || 'I would like to get involved.'}\n\nAreas of interest: ${topics.join(', ') || 'Open to discuss'}\n\n${name.value.trim()}${$('#f-org').value.trim() ? '\n' + $('#f-org').value.trim() : ''}`;
    location.href = `mailto:yandisulwaziel@gmail.com?subject=${encodeURIComponent('Partnership enquiry from ' + name.value.trim())}&body=${encodeURIComponent(body)}`;
  });

  // ---------- Footer word ----------
  gsap.from('.footer__word span', { yPercent: 100, opacity: 0, stagger: .12, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.footer__word', start: 'top 95%', onEnter: () => setTimeout(() => $('.footer__word').classList.add('fill'), 900) } });
  $('#yr').textContent = new Date().getFullYear();

  // ---------- Nav: hide/show, theme, active link ----------
  const nav = $('[data-nav]');
  let lastY = 0;
  ScrollTrigger.create({ onUpdate: s => {
    const y = s.scroll();
    nav.classList.toggle('is-hidden', y > lastY && y > 400 && !document.body.classList.contains('menu-open'));
    lastY = y;
    gsap.set('.progress', { scaleX: s.progress });
  } });
  $$('[data-theme]').forEach(sec => ScrollTrigger.create({ trigger: sec, start: 'top 48px', end: 'bottom 48px',
    onToggle: s => s.isActive && nav.classList.toggle('on-light', sec.dataset.theme === 'light') }));
  $$('.nav__links a').forEach(a => {
    const sec = $(a.getAttribute('href'));
    sec && ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: s => a.classList.toggle('is-active', s.isActive) });
  });

  // ---------- Mobile menu ----------
  const burger = $('.nav__burger');
  function closeMenu() { document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); $('.menu').setAttribute('aria-hidden', 'true'); lenis?.start(); }
  burger.addEventListener('click', () => {
    const open = !document.body.classList.contains('menu-open');
    if (!open) return closeMenu();
    document.body.classList.add('menu-open'); burger.setAttribute('aria-expanded', 'true'); $('.menu').setAttribute('aria-hidden', 'false'); lenis?.stop();
    gsap.from('.menu a', { y: 60, opacity: 0, stagger: .05, duration: .9, delay: .2, ease: 'expo.out' });
  });

  // ---------- Cursor + magnetic ----------
  if (fine && !reduce) {
    const cur = $('.cursor'), dot = $('.cursor-dot'), label = $('.cursor__label');
    const p = { x: innerWidth / 2, y: innerHeight / 2 }, c = { ...p };
    addEventListener('pointermove', e => { p.x = e.clientX; p.y = e.clientY; gsap.set(dot, { x: p.x, y: p.y }); });
    gsap.ticker.add(() => { c.x = lerp(c.x, p.x, .18); c.y = lerp(c.y, p.y, .18); gsap.set(cur, { x: c.x, y: c.y }); });
    $$('a, button, .pillar, .chip').forEach(el => {
      el.addEventListener('mouseenter', () => cur.classList.add('is-hover'));
      el.addEventListener('mouseleave', () => cur.classList.remove('is-hover'));
    });
    const labelled = [['.m-card', 'Scroll'], ['.board-wrap', 'Scroll'], ['.orbit', 'Pause']];
    labelled.forEach(([sel, txt]) => $$(sel).forEach(el => {
      el.addEventListener('mouseenter', () => { label.textContent = txt; cur.classList.add('is-label'); });
      el.addEventListener('mouseleave', () => cur.classList.remove('is-label'));
    }));
    $$('.magnetic').forEach(m => {
      m.addEventListener('pointermove', e => {
        const b = m.getBoundingClientRect();
        gsap.to(m, { x: (e.clientX - b.left - b.width / 2) * .3, y: (e.clientY - b.top - b.height / 2) * .4, duration: .5, ease: 'power3.out' });
      });
      m.addEventListener('pointerleave', () => gsap.to(m, { x: 0, y: 0, duration: .8, ease: 'elastic.out(1,.4)' }));
    });
  }

  addEventListener('load', () => ScrollTrigger.refresh());
})();
