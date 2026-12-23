(() => {
  const section = document.getElementById('gallery');
  if (!section) return;
  const root = new URL('.', document.currentScript.src);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const arrow = '<svg aria-hidden="true" viewBox="0 0 100 24" fill="none" stroke="currentColor" stroke-width="1.25"><path d="M1 12H98m-10-10 10 10-10 10"/></svg>';
  section.innerHTML = `
    <div class="cg-stage"></div>
    <div class="cg-nav">
      <button type="button" aria-label="Предыдущий кадр">${arrow}</button>
      <h2>В деталях</h2>
      <button type="button" aria-label="Следующий кадр">${arrow}</button>
    </div>
    <dialog class="cg-view" aria-label="Фотография крупным планом">
      <button type="button" aria-label="Закрыть фотографию">Закрыть <span aria-hidden="true">×</span></button>
      <img alt="">
    </dialog>`;
  const stage = section.querySelector('.cg-stage');
  const viewer = section.querySelector('.cg-view');
  const photos = [
    ['assets/portrait', 'Портрет CARENOVA', '', '86% 46%', 1.09, '65% 28%'],
    ['media/elf', 'ELF-PRO', 'elf'],
    ['media/silk', 'Свет и шёлк'],
    ['media/technology', 'ELF-PRO в деталях', 'elf'],
    ['media/touch', 'Прикосновение', '', '60% 65%', 1.55, '68% 68%'],
    ['media/els', 'Детали ELS-PRO', 'els', '50% 20%', 1.65, '55% 18%'],
    ['media/silk', 'Блики на волосах', '', '15% 50%', 3.1, '19% 46%'],
    ['media/mirror', 'У зеркала'],
    ['assets/portrait-mobile', 'Уход за кожей', '', '50% 55%', 1.42],
    ['media/els', 'ELS-PRO', 'els'],
    ['media/eye', 'Взгляд'],
  ];
  const cards = photos.map(([file, label, model, pos = 'center', zoom = 1, origin = 'center']) => {
    const node = document.createElement(model ? 'a' : 'button');
    node.className = 'cg-shot';
    if (model) node.href = '#' + model;
    else node.type = 'button';
    node.setAttribute('aria-label', model ? 'К модели ' + label : 'Открыть фото «' + label + '»');
    node.dataset.caption = model ? model.toUpperCase() + '-PRO ↗' : '';
    const img = new Image();
    img.loading = 'lazy';
    img.fetchPriority = 'low';
    img.src = new URL(file + '.webp', root).href;
    img.draggable = false;
    img.alt = label;
    img.style.objectPosition = pos;
    img.style.setProperty('--zoom', zoom);
    img.style.setProperty('--origin', origin);
    node.append(img);
    stage.append(node);
    if (!model) node.addEventListener('click', () => {
      const photo = viewer.querySelector('img');
      photo.src = img.src;
      photo.alt = label;
      viewer.showModal();
    });
    return node;
  });
  viewer.addEventListener('click', e => {
    if (!e.target.closest('img')) viewer.close();
  });

  const count = cards.length;
  const mod = n => (n % count + count) % count;
  let width, height, raf, last, entered = false, visible = true;
  let place = 0, destination = 0, drag, skipClick = false;

  // Every frame follows the tangent to the same circle. Measure the
  // gap at the inner (lower) corners, where two neighbouring frames are closest.
  let radius, angle, step, offsetY, extent, lens;
  let yaw = 0, startYaw = 0, targetYaw = 0, turnStart = 0;
  function measureArc() {
    const mobile = width / height <= 1.1 || (width <= 760 && height > 530);
    const ratio = mobile ? .65 : .75;
    const h = Math.min(height * (mobile ? .6 : .59), width * (mobile ? .64 : .273) / ratio);
    const w = h * ratio;
    const gap = w * .055;
    angle = mobile ? .115 : .148;
    radius = h / 2 + (w + gap) / (2 * Math.tan(angle / 2));
    step = radius * Math.sin(angle);
    offsetY = height * (height < 530 ? -.025 : -.051);
    extent = Math.hypot(w, h) / 2;
    lens = w * 4.25;
    stage.style.setProperty('--shot-width', w + 'px');
    stage.style.setProperty('--shot-height', h + 'px');
  }

  function render(time) {
    raf = 0;
    const dt = Math.min(60, time - last || 16);
    last = time;
    const smooth = reduce.matches || drag?.active ? 1 : 1 - Math.exp(-dt / (drag ? 27 : 102));
    place += (destination - place) * smooth;
    if (Math.abs(destination - place) < .0008) place = destination;

    // Keep the arc under the pointer. Only the 3D turn eases independently,
    // starting each reversal from the angle currently on screen.
    const target = reduce.matches ? 0 : (drag?.direction || 0) * 20;
    if (target !== targetYaw || reduce.matches) {
      startYaw = reduce.matches ? 0 : yaw;
      targetYaw = target;
      turnStart = time;
    }
    const t = Math.min(1, (time - turnStart) / (target ? 280 : 480));
    // Zero angular velocity at both ends, with a longer deceleration.
    yaw = target + (startYaw - target) * (1 + 5 * t) * (1 - t) ** 5;
    const current = mod(Math.round(place));
    cards.forEach((card, i) => {
      const distance = mod(i - place + count / 2) - count / 2;
      const theta = distance * angle;
      const x = radius * Math.sin(theta);
      card.tabIndex = i === current ? 0 : -1;
      card.hidden = Math.abs(x) > width / 2 + extent;
      if (card.hidden) return;
      const y = offsetY + radius * (1 - Math.cos(theta));
      let transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${theta}rad)`;
      if (yaw) {
        // Keep the vanishing point low and limit its horizontal offset so
        // neighbouring cards still clear each other at the ends of the arc.
        const pivot = -100 * Math.tanh(distance);
        transform += ` translate(${pivot}%,45%) perspective(${lens}px) translate(${-pivot}%,-45%) rotateY(${yaw}deg)`;
      }
      card.style.transform = transform;
    });
    if (place !== destination || yaw !== target) schedule();
  }

  function schedule() {
    if (visible && !raf) raf = requestAnimationFrame(render);
  }

  function shift(amount) {
    destination = Math.round(destination) + amount;
    schedule();
  }

  section.querySelectorAll('.cg-nav button').forEach((btn, i) => {
    btn.addEventListener('click', () => shift(i ? 1 : -1));
  });
  document.addEventListener('keydown', e => {
    if (!visible || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const rect = section.getBoundingClientRect();
    if (!section.contains(e.target) && (rect.top > innerHeight * .35 || rect.bottom < innerHeight * .65 || !e.target.matches('body,html'))) return;
    e.preventDefault();
    shift(e.key === 'ArrowRight' ? 1 : -1);
    if (e.target.closest('.cg-shot')) cards[mod(destination)].focus({preventScroll: true});
  });

  // Leave vertical scrolling to the page.
  let lastWheel = -Infinity;
  stage.addEventListener('wheel', e => {
    if (e.ctrlKey || drag || !visible) return;
    if (!e.shiftKey && Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    const delta = e.deltaX || e.deltaY;
    if (!delta) return;
    const now = performance.now();
    if (e.cancelable) e.preventDefault();
    if (now - lastWheel > 260) {
      shift(Math.sign(delta));
      lastWheel = now;
    }
  }, {passive: false});

  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || drag) return;
    skipClick = false;
    drag = {
      id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, turnX: e.clientX,
      time: e.timeStamp, v: 0, base: place, active: false
    };
  });
  stage.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const diff = e.clientX - drag.x;
    if (!drag.active) {
      if (Math.abs(diff) < 6 || Math.abs(diff) < Math.abs(e.clientY - drag.y)) return;
      drag.active = skipClick = true;
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('cg-drag');
    }
    // Ignore tiny reversals from hand jitter while holding a card.
    if (Math.abs(e.clientX - drag.turnX) >= 4) {
      drag.direction = Math.sign(e.clientX - drag.turnX);
      drag.turnX = e.clientX;
    }
    const dt = Math.max(8, e.timeStamp - drag.time);
    drag.v = .35 * drag.v + .65 * (drag.lastX - e.clientX) / dt / step;
    drag.time = e.timeStamp;
    drag.lastX = e.clientX;
    destination = drag.base - diff / step;
    schedule();
  });

  function end(e) {
    if (drag?.id !== e.pointerId) return;
    if (drag.active) {
      const speed = e.timeStamp - drag.time < 100 && e.type === 'pointerup' && !reduce.matches ? drag.v : 0;
      const coast = Math.max(-1, Math.min(1, speed * 110));
      destination = Math.round(destination + coast);
      stage.classList.remove('cg-drag');
      schedule();
    }
    drag = null;
  }

  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  // Touch starts with implicit capture on a card. Its transfer to the stage
  // also emits a bubbling lostpointercapture, while the swipe is still active.
  stage.addEventListener('lostpointercapture', e => {
    if (e.target === stage) end(e);
  });
  stage.addEventListener('pointerleave', e => {
    if (drag && !drag.active) end(e);
    schedule();
  });
  stage.addEventListener('dragstart', e => e.preventDefault());
  stage.addEventListener('click', e => {
    if (skipClick && e.detail) {
      e.preventDefault();
      e.stopPropagation();
      skipClick = false;
    }
  }, true);

  function resize() {
    width = section.clientWidth;
    height = section.clientHeight;
    measureArc();
    schedule();
  }

  resize();
  reduce.addEventListener('change', schedule);
  new ResizeObserver(resize).observe(section);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!entered && visible) {
      entered = true;
      if (!reduce.matches) {
        stage.classList.add('cg-enter');
        setTimeout(() => stage.classList.remove('cg-enter'), 1150);
      }
    }
    if (visible) schedule();
  }).observe(section);
})();
