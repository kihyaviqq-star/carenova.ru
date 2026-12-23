(() => {
  const section = document.querySelector('.book');
  const stage = section.querySelector('.book-stage');
  const page = stage.querySelector('.spread-page');
  const target = stage.querySelector('.book-target');
  const next = stage.querySelector('.turn-page');
  const nextLabel = next.querySelector('.turn-label');
  const poster = stage.querySelector('.book-poster');
  const preview = poster?.querySelector('img');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const texture = document.createElement('canvas');
  const paper = texture.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  const note = document.createElement('p');
  note.className = 'book-note';
  note.textContent = 'CARENOVA — российский бренд приборов для домашнего ухода за кожей лица.';
  stage.append(note);

  const lerp = (a, b, t) => a + (b - a) * t;
  const unit = v => Math.max(0, Math.min(1, v));
  const ease = v => unit(v) ** 2 * (3 - 2 * unit(v));

  let W = 0, H = 0, ratio = 1;
  let frame = 0, jump = 0, originTime;
  let focusX = 0, focusY = 0, aimX = 0, aimY = 0;
  let cached = '', lastState = '', lost = false;
  let portrait, base, backdrop, backdropKey;

  const media = {
    hero: 'media/intro.webp',
    mobile: 'assets/portrait-mobile.webp',
    tablet: 'assets/portrait-tablet.webp',
    inside: 'media/mirror.webp',
    care: 'assets/care.svg',
    nova: 'assets/nova.svg'
  };
  const images = {};
  const requested = new Set();

  // Load the cover independently of the spread and any other viewport sizes.
  function requestImage(key, retry = false) {
    if (requested.has(key) && !retry) return;
    requested.add(key);
    const img = new Image();
    img.fetchPriority = key === 'inside' ? 'low' : 'high';
    img.onload = () => {
      images[key] = img;
      cached = '';
      queue();
    };
    img.onerror = () => {
      if (!retry) setTimeout(() => requestImage(key, true), 900);
    };
    img.src = media[key] + (retry ? '?retry=1' : '');
  }

  // Choose by viewport once per resize. Only the crop changes as the book moves.
  function choosePortrait() {
    if (W < 650 && W / H <= .75) return 'mobile';
    return W / H <= 1.2 ? 'tablet' : 'hero';
  }

  // The sage backdrop follows the silhouette in each responsive composition.
  // Cache a single canvas for the active layout, including the studio light.
  const backdrops = {
    hero: [650,365, 'M-60 -60H710V318L638 307Q590 296 603 269Q640 201 583 126Q555 61 537 0L494 -40H380L330 0Q294 19 261 97Q208 147 207 218Q115 305 114 410H-60Z'],
    tablet: [648,648, 'M-60 -60H708V342L649 310Q624 152 571 111Q503 32 441 53Q365 78 314 184L241 300Q221 392 153 456Q75 556 61 708H-60Z M708 338L679 358Q614 396 621 442L708 465Z'],
    mobile: [365,648, 'M-60 -60H425V346L365 307Q343 171 260 147Q179 118 112 224Q56 302 40 395L-60 457Z']
  };

  function studio(key) {
    if (key === backdropKey) return backdrop;
    const img = images[key];
    const [vw, vh, outline] = backdrops[key];
    backdrop = document.createElement('canvas');
    backdrop.width = img.naturalWidth;
    backdrop.height = img.naturalHeight;
    const c = backdrop.getContext('2d');
    if (!c) return preview || img;
    c.drawImage(img, 0, 0);
    const scale = backdrop.width / vw;
    c.scale(scale, backdrop.height / vh);
    const sky = new Path2D(outline);

    function lightLayer(blend, paint, feather) {
      c.globalCompositeOperation = blend;
      if ('filter' in c) {
        c.filter = 'blur(' + feather * scale + 'px)';
        c.fillStyle = paint;
        c.fill(sky);
        return;
      }
      // Interpolate the edge on browsers without Canvas 2D filter support.
      const soft = document.createElement('canvas');
      soft.width = Math.ceil(vw / feather);
      soft.height = Math.ceil(vh / feather);
      const mask = soft.getContext('2d');
      mask.scale(soft.width / vw, soft.height / vh);
      mask.fillStyle = paint;
      mask.fill(sky);
      c.drawImage(soft, 0, 0, vw, vh);
    }

    lightLayer('color', '#677d70', 8);
    const glow = c.createRadialGradient(vw * .08, vh * .19, 0, vw * .08, vh * .19, vw * .65);
    glow.addColorStop(0, '#77917b');
    glow.addColorStop(.52, '#486856');
    glow.addColorStop(1, '#233c32');
    lightLayer('screen', glow, 17);
    backdropKey = key;
    return backdrop;
  }

  // Fit each photo around the model's face, preserving its natural aspect ratio.
  function cover(c, img, w, h, fx, fy, zoom = 1) {
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    const scale = Math.max(w / width, h / height) * zoom;
    const iw = width * scale, ih = height * scale;
    c.drawImage(img, (w - iw) * fx, (h - ih) * fy, iw, ih);
  }

  function drawCover(c, w, h, t, intro) {
    const narrow = portrait === 'mobile';
    const tablet = portrait === 'tablet';
    const landscape = portrait === 'hero';
    const wide = W / H >= 1.85;
    const drift = 1 - t;
    const zoom = 1 + (.043 * (1 - intro) + .013) * drift;
    const fx = lerp((narrow ? .78 : tablet ? .72 : .69) + focusX * .009, tablet ? .85 : .844, t);
    const fy = lerp((narrow ? .30 : tablet ? .27 : .16) + focusY * .012, narrow ? .52 : .32, t);
    c.save();
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    cover(c, base, w, h, fx, fy, zoom);

    // Keep the shadow behind the controls inside the tilted photo.
    if (t < .16) {
      c.globalAlpha = 1 - ease(t / .16);
      const veil = c.createLinearGradient(0, h * (narrow ? .63 : .72), 0, h);
      veil.addColorStop(0, 'rgba(9,18,14,0)');
      veil.addColorStop(.55, 'rgba(9,18,14,.14)');
      veil.addColorStop(1, 'rgba(9,18,14,.36)');
      c.fillStyle = veil;
      c.fillRect(0, 0, w, h);

      const prompt = c.createRadialGradient(w / 2, h * .94, 0, w / 2, h * .94, Math.max(w * .18, h * .26));
      prompt.addColorStop(0, 'rgba(14,11,8,.38)');
      prompt.addColorStop(1, 'rgba(14,11,8,0)');
      c.fillStyle = prompt;
      c.fillRect(0, 0, w, h);
    }
    c.restore();

    const careW = lerp(narrow ? .48 : tablet ? .40 : wide ? .36 : .383, landscape ? .615 : .69, t) * w;
    const novaW = lerp(narrow ? .71 : tablet ? .55 : wide ? .399 : .47, .78, t) * w;
    const careH = careW * 216 / 701, novaH = novaW * 252 / 900;
    const careX = lerp(narrow ? .045 : tablet ? .035 : .024, .055, t) * w;
    let careY = lerp(narrow ? .159 : tablet ? .175 : .144, landscape ? .045 : .056, t) * h;
    const novaX = lerp(wide ? .04 * w : w - novaW - (narrow ? .043 : .025) * w, w - novaW - .05 * w, t);
    const bottomSpace = W < 650 && W / H <= .8 ? Math.max(.187 * h, 138) : Math.max(.132 * h, H < 525 ? 54 : 88);
    const novaY = lerp(wide ? .46 * h : h - novaH - bottomSpace, h - novaH - .058 * h, t);
    if (wide && t < .96) careY = Math.min(careY, novaY - careH - .04 * h);

    c.save();
    c.globalAlpha = ease(intro * 1.65);
    const edge = Math.min(20, .017 * w) * drift;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(careX + careW + 2, 0);
    c.lineTo(careX + careW + 2, careY + careH - edge * 1.42);
    c.lineTo(careX + careW - edge, careY + careH + 1);
    c.lineTo(0, careY + careH + 1);
    c.closePath();
    c.clip();
    if (images.care) c.drawImage(images.care, careX - (1 - intro) * w * .04, careY, careW, careH);
    c.restore();

    c.save();
    c.globalAlpha = ease((intro - .1) * 1.3);
    if (images.nova) c.drawImage(images.nova, novaX, novaY + (1 - intro) * .07 * h, novaW, novaH);
    c.restore();

    if (t > 0) {
      const glint = c.createLinearGradient(0, 0, w, .17 * h);
      glint.addColorStop(0, '#0c231984');
      glint.addColorStop(.025, 'rgba(255,250,235,.18)');
      glint.addColorStop(.04, 'transparent');
      glint.addColorStop(.28, 'transparent');
      glint.addColorStop(.34, 'rgba(255,236,205,.13)');
      glint.addColorStop(.42, 'transparent');
      c.save();
      c.globalAlpha = t;
      c.fillStyle = glint;
      c.fillRect(0, 0, w, h);
      c.restore();
    }
  }

  // Both sides of the leaf share a single bend. Integrating local tangent
  // angles across the sheet keeps the paper length constant throughout the turn.
  function drawLeaf(w, h, t) {
    const angle = Math.PI * t, bend = Math.sin(angle);
    const inside = images.inside || base;
    const key = [Math.round(w * ratio), Math.round(h * ratio)].join('/');
    if (key !== cached) {
      texture.width = Math.ceil(w * ratio);
      texture.height = Math.ceil(h * ratio);
      paper.setTransform(texture.width / w, 0, 0, texture.height / h, 0, 0);
      drawCover(paper, w, h, 1, 1);
      cached = key;
    }

    if (t <= 0) {
      ctx.drawImage(texture, 0, 0, w, h);
      return;
    }
    if (t >= 1) {
      ctx.save();
      ctx.translate(-w, 0);
      cover(ctx, inside, w, h, .5, .5);
      const shade = ctx.createLinearGradient(.9 * w, 0, w, 0);
      shade.addColorStop(0, 'transparent');
      shade.addColorStop(.7, '#21030017');
      shade.addColorStop(1, '#1302006b');
      ctx.fillStyle = shade;
      ctx.fillRect(.9 * w, 0, .1 * w, h);
      ctx.restore();
      return;
    }

    const shade = ctx.createLinearGradient(0, 0, w * (1 - .55 * t), h * .08);
    shade.addColorStop(0, 'rgba(37,13,5,' + (.35 * bend) + ')');
    shade.addColorStop(.93, 'rgba(37,13,5,' + (.16 * bend) + ')');
    shade.addColorStop(1, 'transparent');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);

    const columns = Math.max(100, Math.ceil(w / 2.5));
    const dx = w / columns, perspective = w * 8.5;
    let x = 0, z = 0, prevX = 0, prevY = 0, prevH = h;
    for (let i = 0; i < columns; i++) {
      const u = (i + .5) / columns;
      const theta = angle + bend * (.72 - 1.42 * u);
      x += dx * Math.cos(theta);
      z += dx * Math.sin(theta);
      const k = perspective / (perspective - z);
      // Project toward the upper third to keep the curling edge below the menu.
      const left = x * k, y = h * (1 - k) * .32, height = h * k;
      const front = left > prevX;
      const source = front ? texture : inside;
      const sw = (source.naturalWidth || source.width) / columns;
      const sourceX = (front ? i : columns - i - 1) * sw;
      const colW = Math.abs(left - prevX) + .95 / ratio;
      const cx = Math.min(prevX, left) - .47 / ratio;
      const cy = (y + prevY) / 2, ch = (height + prevH) / 2;
      ctx.drawImage(source, sourceX, 0, sw, source.naturalHeight || source.height, cx, cy, colW, ch);

      const light = .25 * Math.pow(Math.max(0, Math.cos(theta - .95)), 24);
      const dark = .32 * (1 - Math.abs(Math.cos(theta))) + .22 * Math.exp(-15 * u);
      ctx.fillStyle = light > dark
        ? 'rgba(255,241,216,' + ((light - dark) * bend) + ')'
        : 'rgba(32,5,0,' + ((dark - light) * bend) + ')';
      ctx.fillRect(cx, cy, colW, ch);
      prevX = left;
      prevY = y;
      prevH = height;
    }
  }

  function setMode(mode) {
    if (lastState === mode) return;
    lastState = mode;
    stage.classList.toggle('cover-mode', mode === 'intro');
    target.setAttribute('aria-label', mode === 'spread' ? 'Закрыть журнал' : 'Открыть журнал');
    nextLabel.textContent = mode === 'spread' ? 'Листать дальше' : 'Открыть журнал';
    stage.dataset.state = mode;
  }

  function draw(now) {
    frame = 0;
    if (!W || !H || lost || !ctx || !paper) return;
    const top = -section.getBoundingClientRect().top;
    if (top > section.offsetHeight + 1 || top < -H) return;

    // The preview has the same crop and colour as the full portrait.
    if (images[portrait]) base = studio(portrait);
    else if (preview?.naturalWidth) base = preview;
    if (!base || (base === preview && !preview.naturalWidth)) return;

    if (originTime === undefined) originTime = now;
    const intro = reduce.matches ? 1 : 1 - Math.pow(1 - unit((now - originTime) / 1050), 3);
    const relative = unit(top / (section.offsetHeight - H));
    const raw = ease(relative / .315);
    const shrink = reduce.matches ? Number(raw >= .5) : raw;
    const open = ease((relative - .37) / .5);
    const turn = reduce.matches ? Number(open >= .5) : open;
    const mode = shrink < .34 ? 'intro' : turn < .9 ? 'closed' : 'spread';
    stage.classList.toggle('reframing', shrink > .08 && shrink < .80);
    focusX = lerp(focusX, aimX, .085);
    focusY = lerp(focusY, aimY, .085);

    const small = W / H < .81;
    const closedW = Math.min(W * .789, H * (H < 560 ? .512 : .56));
    const openW = Math.min(W * .451, H * (H < 560 ? .53 : .58));
    const size = lerp(closedW, openW, ease(turn * 1.6));
    const w = lerp(W, size, shrink);
    const h = lerp(H, size * 1.25, shrink);
    const x = W / 2 - (1 - ease(turn * 1.4)) * w / 2;
    const y = (H - h) / 2 + H * (small ? -.052 * turn : .018 * shrink * (1 - turn));
    const twist = shrink * (-.098 * (1 - turn) + (focusX * .025 + focusY * .008) * (1 - turn));

    setMode(mode);
    page.style.visibility = shrink >= 1 ? 'visible' : 'hidden';
    page.style.width = size + 'px';
    page.style.height = size * 1.25 + 'px';
    page.style.transform = 'translate(' + (x - W / 2) + 'px,' + (y - H / 2) + 'px) rotate(' + twist + 'rad)';
    target.style.setProperty('--hit', Math.min(W, w * (1 + turn)) + 'px');
    target.style.setProperty('--tall', h + 'px');
    target.style.top = (y + h / 2) + 'px';
    note.style.top = (y + h + H * .056) + 'px';
    note.style.opacity = mode === 'spread' ? '1' : '0';

    // Resizing clears the bitmap, so only do it immediately before painting.
    const width = Math.round(W * ratio), height = Math.round(H * ratio);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.translate(x, y + h / 2);
    ctx.rotate(twist);
    ctx.translate(0, -h / 2);
    if (turn > .53) {
      ctx.save();
      ctx.globalAlpha = ease((turn - .53) / .47);
      ctx.shadowColor = '#233b2e44';
      ctx.shadowBlur = w * .045;
      ctx.shadowOffsetY = h * .022;
      ctx.fillStyle = '#9da98e';
      ctx.fillRect(-w - 4, 2, w, h + 4);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#fcfff5';
      ctx.fillRect(-w - 2, 1, w, h + 2);
      ctx.restore();
    }
    if (shrink === 1) drawLeaf(w, h, turn);
    else drawCover(ctx, w, h, shrink, intro);
    if (poster) poster.hidden = shrink > 0;
    if (intro < 1 || Math.abs(focusX - aimX) > .002 || Math.abs(focusY - aimY) > .002) queue();
  }

  function queue() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function resize() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    if (!W || !H) return;
    ratio = Math.min(devicePixelRatio, 2, 2600 / W);
    portrait = choosePortrait();
    requestImage(portrait);
    cached = '';
    queue();
  }

  function openTo(value) {
    const start = scrollY, dest = value + section.offsetTop;
    cancelAnimationFrame(jump);
    if (reduce.matches) {
      window.scrollTo({top: dest, behavior: 'instant'});
      return;
    }

    const startTime = performance.now();
    const duration = start < .1 * H ? 1850 : 1100;
    function animate(now) {
      const t = unit((now - startTime) / duration);
      window.scrollTo({top: lerp(start, dest, ease(t)), behavior: 'instant'});
      if (t < 1) jump = requestAnimationFrame(animate);
    }
    jump = requestAnimationFrame(animate);
  }

  const reveal = () => openTo(section.querySelector('#about').offsetTop);
  const close = () => openTo((section.offsetHeight - H) * .34);
  target.addEventListener('click', () => lastState === 'spread' ? close() : reveal());
  next.addEventListener('click', () => lastState === 'spread' ? document.getElementById('skin').scrollIntoView() : reveal());
  document.querySelector('.live-header a[href="#about"]').addEventListener('click', event => {
    event.preventDefault();
    reveal();
  });
  for (const event of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
    addEventListener(event, () => cancelAnimationFrame(jump), {passive: true});
  }
  stage.addEventListener('pointermove', event => {
    if (!W || !H || event.pointerType !== 'mouse' || reduce.matches) return;
    aimX = (event.clientX / W - .5) * 2;
    aimY = (event.clientY / H - .5) * 2;
    queue();
  });

  // Set dimensions before any pointer events, independently of image loading.
  resize();
  for (const key of ['care', 'nova', 'inside']) requestImage(key);
  preview?.addEventListener('load', () => {
    cached = '';
    queue();
  });
  new ResizeObserver(resize).observe(stage);
  addEventListener('scroll', queue, {passive: true});
  addEventListener('pageshow', resize);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) resize();
  });
  reduce.addEventListener('change', queue);
  canvas.addEventListener('contextlost', () => {
    lost = true;
    if (poster) poster.hidden = false;
  });
  canvas.addEventListener('contextrestored', () => {
    lost = false;
    backdropKey = undefined;
    resize();
  });
})();
