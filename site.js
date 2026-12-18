// Route 31 Interactive: the live touches. The page reads and works the same without this file,
// and everything that moves stays still for people who ask their system for less motion.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rand = (a, b) => a + Math.random() * (b - a);
  const later = (fn, ms) => setTimeout(fn, ms);

  // Runs fn while the element is on screen and the tab is visible; stops it otherwise.
  function whileVisible(el, start, stop) {
    let on = false, seen = false;
    const sync = () => {
      const want = seen && !document.hidden;
      if (want && !on) { on = true; start(); } else if (!want && on) { on = false; stop(); }
    };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }).observe(el);
    document.addEventListener('visibilitychange', sync);
  }

  // ---------------------------------------------------------------- header, nav, copy buttons
  const top = $('.top');
  if (top) {
    const set = () => {
      top.classList.toggle('scrolled', window.scrollY > 24);
      const max = document.documentElement.scrollHeight - innerHeight;
      top.style.setProperty('--read', max > 0 ? (window.scrollY / max).toFixed(4) : '0');
    };
    set();
    addEventListener('scroll', set, { passive: true });
  }

  const links = $$('.nav a[href^="#"]');
  const targets = links.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  if (targets.length) {
    const current = new Map();
    const spy = new IntersectionObserver(entries => {
      for (const e of entries) current.set(e.target.id, e.isIntersecting);
      // The last section (in page order) whose top part is on screen.
      const id = targets.map(t => t.id).filter(i => current.get(i)).pop();
      for (const a of links) {
        if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      }
    }, { rootMargin: '-45% 0px -50% 0px' });
    targets.forEach(t => spy.observe(t));
  }

  if (navigator.clipboard) {
    for (const b of $$('button[data-copy]')) {
      b.hidden = false;
      b.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; }
        catch { b.textContent = 'Select and copy'; }
        later(() => { b.textContent = 'Copy'; }, 1800);
      });
    }
  }

  // ---------------------------------------------------------------- reveal on scroll
  // Only things still below the fold wait to slide in; what's on screen at load stays put.
  if (!still && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) {
        e.target.classList.add('reveal-in');
        e.target.classList.remove('reveal-wait');
        io.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    for (const el of $$('[data-reveal]')) {
      if (el.getBoundingClientRect().top > innerHeight * 0.92) { el.classList.add('reveal-wait'); io.observe(el); }
    }
  }

  if (still) return;

  // ---------------------------------------------------------------- hero: stars that twinkle
  const tw = $('.twinkles');
  if (tw) {
    for (let i = 0; i < 16; i++) {
      const s = document.createElement('span');
      s.className = 'tw';
      s.style.cssText = `left:${rand(2, 98)}%;top:${rand(2, 92) ** 1.25 / 92 ** 0.25}%;--d:${rand(3, 8).toFixed(1)}s;--delay:${rand(0, 6).toFixed(1)}s`;
      tw.appendChild(s);
    }
  }

  // ---------------------------------------------------------------- driving the hero
  // The pines and the sign lag behind the scroll. A hard scroll makes the lane markings rush,
  // then they settle back to a cruise. The flashlight (--lx/--ly) only follows a fine pointer.
  const hero = $('.hero');
  if (hero) {
    const stars = $('.stars', hero), far = $('.pines-far', hero), near = $('.pines-near', hero);
    const inner = $('.hero-inner', hero), lane = $('.lane', hero);
    let limit = hero.offsetHeight, ticking = false, lastY = scrollY, rushing = false, fastUntil = 0;
    const paint = () => {
      ticking = false;
      const y = scrollY;
      if (y < 2) {
        if (stars) stars.style.transform = '';
        if (far) far.style.transform = '';
        if (near) near.style.transform = '';
        if (inner) { inner.style.transform = ''; inner.style.opacity = ''; }
      } else if (y < limit + 48) {
        if (stars) stars.style.transform = `translate3d(0,${(y * 0.16).toFixed(1)}px,0)`;
        if (far) far.style.transform = `translate3d(0,${(y * 0.07).toFixed(1)}px,0)`;
        if (near) near.style.transform = `translate3d(0,${(y * 0.025).toFixed(1)}px,0)`;
        if (inner) {
          inner.style.transform = `translate3d(0,${(y * 0.14).toFixed(1)}px,0)`;
          const along = y / limit;
          const fade = along < 0.4 ? 0 : (along - 0.4) / 0.6;
          inner.style.opacity = String(Math.max(0.3, 1 - fade * 0.7));
        }
      }
      const nowRush = performance.now() < fastUntil;
      if (lane && nowRush !== rushing) {
        rushing = nowRush;
        lane.style.animationDuration = rushing ? '0.4s' : '';
      }
      if (nowRush && !ticking) { ticking = true; requestAnimationFrame(paint); }
    };
    addEventListener('scroll', () => {
      if (Math.abs(scrollY - lastY) > 14) fastUntil = performance.now() + 320;
      lastY = scrollY;
      if (!ticking) { ticking = true; requestAnimationFrame(paint); }
    }, { passive: true });
    addEventListener('resize', () => { limit = hero.offsetHeight; }, { passive: true });
    if (fine) {
      const mark = $('h1', hero);
      hero.addEventListener('pointermove', e => {
        const b = hero.getBoundingClientRect();
        const px = (e.clientX - b.left) / b.width - 0.5, py = (e.clientY - b.top) / b.height - 0.5;
        hero.style.setProperty('--lx', ((px + 0.5) * 100).toFixed(1) + '%');
        hero.style.setProperty('--ly', ((py + 0.5) * 100).toFixed(1) + '%');
        hero.classList.add('lit', 'tilting');
        hero.classList.toggle('cruise', py > 0.08);
        if (mark) mark.style.transform = `perspective(900px) rotateY(${(px * 8).toFixed(2)}deg) rotateX(${(-py * 5).toFixed(2)}deg)`;
      });
      hero.addEventListener('pointerleave', () => {
        hero.classList.remove('lit', 'tilting', 'cruise');
        if (mark) mark.style.transform = '';
      });
    }
  }

  // ---------------------------------------------------------------- neon that misbehaves
  // At most two flickers a second (safe for people sensitive to flashing light).
  const loTitle = $('#lo-title');
  if (loTitle) {
    let timer = 0;
    const blip = () => {
      loTitle.classList.remove('blip'); void loTitle.offsetWidth; loTitle.classList.add('blip');
      timer = later(blip, rand(9000, 20000));
    };
    whileVisible(loTitle, () => { timer = later(blip, rand(4000, 9000)); }, () => clearTimeout(timer));
  }

  // The NO in NO VACANCY: dark glass most of the time, then it sputters on, holds, and dies.
  for (const no of $$('.sign-vac .no, .tile-sign .no, .switch .r12')) {
    let timer = 0;
    const steps = () => {
      const seq = [[true, 130], [false, 260], [true, 90], [false, 420], [true, rand(1400, 3200)], [false, 0]];
      let i = 0;
      const next = () => {
        if (i >= seq.length) { timer = later(steps, rand(3500, 9000)); return; }
        const [on, ms] = seq[i++];
        no.classList.toggle('lit', on);
        timer = later(next, ms);
      };
      next();
    };
    whileVisible(no, () => { timer = later(steps, rand(800, 2500)); }, () => { clearTimeout(timer); no.classList.remove('lit'); });
  }

  // ---------------------------------------------------------------- the launcher screenshot leans to the pointer
  const shot = $('.shot');
  if (shot && fine) {
    const pic = $('picture', shot);
    shot.addEventListener('pointermove', e => {
      const b = shot.getBoundingClientRect();
      const px = (e.clientX - b.left) / b.width - 0.5, py = (e.clientY - b.top) / b.height - 0.5;
      shot.classList.add('tilting');
      pic.style.transform = `rotateY(${px * 7}deg) rotateX(${-py * 6}deg) translateZ(0)`;
    });
    shot.addEventListener('pointerleave', () => { shot.classList.remove('tilting'); pic.style.transform = ''; });
  }

  // The Northstar sign turns toward the pointer, the same way the launcher shot does.
  const sign = $('.sign');
  if (sign && fine) {
    sign.addEventListener('pointermove', e => {
      const b = sign.getBoundingClientRect();
      const px = (e.clientX - b.left) / b.width - 0.5, py = (e.clientY - b.top) / b.height - 0.5;
      sign.classList.add('tilting');
      sign.style.transform = `rotateY(${(px * 12).toFixed(2)}deg) rotateX(${(-py * 8).toFixed(2)}deg)`;
    });
    sign.addEventListener('pointerleave', () => { sign.classList.remove('tilting'); sign.style.transform = ''; });
  }

  // ---------------------------------------------------------------- snow at the Northstar
  // Three depths of flakes on a wind that gusts. Every so often the wind stops dead and the snow
  // hangs in the air for a couple of seconds, which in Vacancy means something is about to happen.
  const vac = $('.vac'), canvas = vac && $('.snow', vac);
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, flakes = [], raf = 0, last = 0, clock = 0, hushed = false;
    let calmAt = rand(14, 24), calm = 0;                 // seconds; calm: 0 = wind, 1 = dead still
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(260, Math.round(w * h / 7000));
      flakes = Array.from({ length: n }, () => {
        const z = Math.random();                         // 0 far .. 1 near
        return { x: rand(0, w), y: rand(0, h), z, r: 0.5 + z * z * 2.6, vy: 18 + z * 62, sway: rand(0, 6.28), a: 0.2 + z * 0.45 };
      });
    };
    const frame = now => {
      const dt = Math.min((now - last) / 1000 || 0, 0.05); last = now; clock += dt;
      // The wind stops: ease into stillness, hold, ease out.
      if (clock > calmAt) {
        const t = clock - calmAt;
        calm = t < 0.9 ? t / 0.9 : t < 3.1 ? 1 : t < 4.2 ? 1 - (t - 3.1) / 1.1 : 0;
        if (t >= 4.2) { calm = 0; calmAt = clock + rand(16, 30); }
      }
      const hush = calm > 0.72;
      if (hush !== hushed) { hushed = hush; vac.classList.toggle('hush', hush); }
      const live = 1 - calm * 0.94;
      const wind = (28 + 22 * Math.sin(clock * 0.37) + 14 * Math.sin(clock * 1.3 + 1)) * live;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.sway += dt * (0.8 + f.z);
        f.y += f.vy * dt * live;
        f.x += (wind * (0.4 + f.z) + Math.sin(f.sway) * 12 * f.z) * dt;
        if (f.y > h + 4) { f.y = -4; f.x = rand(-40, w); }
        if (f.x > w + 8) f.x = -8; else if (f.x < -8) f.x = w + 8;
        ctx.globalAlpha = f.a;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fillStyle = '#eef5ff'; ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    size();
    addEventListener('resize', () => { if (Math.abs(canvas.clientWidth - w) > 40 || Math.abs(canvas.clientHeight - h) > 120) size(); });
    whileVisible(vac, () => { last = performance.now(); raf = requestAnimationFrame(frame); }, () => cancelAnimationFrame(raf));
  }
})();
