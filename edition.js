(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stores = '<a href="https://www.wildberries.ru/seller/1389050" target="_blank" rel="noopener noreferrer">Wildberries</a><a href="https://market.yandex.ru/business--carenova/132596070" target="_blank" rel="noopener noreferrer">Яндекс Маркет</a>';
  const about = 'CARENOVA — российский бренд приборов для домашнего ухода за кожей лица.';
  const nav = '<a href="#collection">Коллекция</a><a href="#about">О бренде</a><a href="#gallery">Галерея</a>';
  const header = document.querySelector('.live-header');
  header.innerHTML = `
    <a class="signature" href="#home" aria-label="CARENOVA, в начало">CARENOVA</a>
    <nav aria-label="Навигация">${nav}</nav>
    <button data-shops aria-haspopup="dialog">Где купить</button>
    <button class="nav-trigger" data-panel="menu" aria-label="Меню" aria-haspopup="dialog"></button>`;

  const book = document.querySelector('.book');
  const poster = book.querySelector('.book-poster');
  book.insertAdjacentHTML('beforeend', `
    <div id="about" aria-hidden="true"></div>
    <div class="book-stage cover-mode">
      <div class="spread-page">
        <span>CARENOVA</span>
        <h2>Красота<br>в собственном<br><i>ритме.</i></h2>
        <img src="media/still.webp" alt="Бордовый ELF-PRO на шёлке">
        <small>02</small>
      </div>
      <canvas aria-hidden="true"></canvas>
      <button class="book-target" aria-label="Открыть журнал"></button>
      <div class="book-bottom">
        <div class="intro-caption">Приборы для ухода<br>за кожей лица</div>
        <button class="read-more" data-panel="about">О бренде</button>
        <button class="turn-page">
          <span class="turn-label">Открыть журнал</span>
          <svg class="scroll-mouse" width="24" height="24" viewBox="0 0 24 24" fill="none"
               stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M6 7a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v10a4 4 0 0 1 -4 4h-4a4 4 0 0 1 -4 -4l0 -10"/>
            <path class="scroll-wheel" d="M12 7l0 4"/>
          </svg>
        </button>
        <a class="explore" href="#collection">
          <span>Смотреть коллекцию</span>
          <svg class="collection-eyes" width="48" height="24" viewBox="0 0 48 24" fill="none" aria-hidden="true">
            <g class="eyelids">
              <path d="M1.5 12Q12 -1 22.5 12Q12 25 1.5 12Z M25.5 12Q36 -1 46.5 12Q36 25 25.5 12Z"
                    stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
              <g class="pupils" fill="currentColor">
                <circle cx="12" cy="12" r="3.6"/>
                <circle cx="36" cy="12" r="3.6"/>
              </g>
            </g>
          </svg>
        </a>
      </div>
    </div>`);
  if (poster) book.querySelector('.book-stage').prepend(poster);
  const chapters = [
    ['skin','Кожа','eye','silk','touch','Прикосновение'],
    ['touch','Прикосновение','touch','mirror','technology','Технология'],
    ['technology','Технология','technology','still','gallery','В деталях']
  ];
  document.querySelector('.chapters').innerHTML = chapters.map(([id,name,photo,detail,to,label],i)=>`
    <section id="${id}" class="chapter" aria-label="${name}">
      <div class="chapter-image"><img src="media/${photo}.webp" alt="" loading="lazy"></div>
      <div class="chapter-type">
        <span>0${i+1} / 03</span>
        <h2>${name}</h2>
        <a class="chapter-next" href="#${to}" aria-label="Далее. ${label}"><img src="media/${detail}.webp" alt="" loading="lazy"></a>
      </div>
    </section>`).join('');
  const footer = document.querySelector('.end');
  footer.innerHTML = `
    <div class="foot-nav">
      <nav aria-label="Разделы">${nav}</nav>
      <nav aria-label="Магазины">${stores}</nav>
      <a class="top" href="#home">Наверх</a>
    </div>
    <a class="end-type" href="#home" aria-label="CARENOVA, в начало">
      <img src="assets/care.svg" alt=""><img src="assets/nova.svg" alt="">
    </a>
    <div class="end-base"><span>© CARENOVA</span><span>carenova.ru</span></div>`;
  document.body.insertAdjacentHTML('beforeend',`
    <dialog id="drawer" aria-labelledby="drawer-title">
      <div class="drawer-head"><span class="signature">CARENOVA</span><button aria-label="Закрыть" autofocus>×</button></div>
      <h2 id="drawer-title"></h2>
      <article data-kind="menu"><div class="links">${nav}</div></article>
      <article data-kind="shops"><div class="links">${stores}<a href="#elf">ELF-PRO</a><a href="#els">ELS-PRO</a></div></article>
      <article data-kind="about"><p>${about}</p><p>Беспроводной ELF-PRO удобно брать в поездки. Для ухода дома у ELS-PRO есть пять уровней интенсивности.</p><div class="links"><a href="#collection">Смотреть коллекцию</a></div></article>
    </dialog>`);
  const drawer = document.getElementById('drawer');
  const titles = {about:'О бренде',shops:'Где купить',menu:'Меню'};
  document.addEventListener('click', event => {
    const opener = event.target.closest('[data-shops],[data-panel]');
    if (opener) {
      const kind = opener.dataset.panel || 'shops';
      drawer.querySelector('h2').textContent=titles[kind];
      drawer.querySelectorAll('article').forEach(item=>item.hidden = item.dataset.kind !== kind);
      if(!drawer.open) drawer.showModal();
      drawer.querySelector('button').focus({preventScroll:true});
    } else if (drawer.open && (event.target===drawer || event.target.closest('#drawer .drawer-head button,#drawer a'))) {
      drawer.close();
    }
  });

  // One passive scroll listener for the visible photographic scenes.
  const stage = book.querySelector('.book-stage');
  const scenes = document.querySelectorAll('.chapter');
  let pending = false;
  function paint() {
    pending = false;
    // A small gap between thresholds keeps the masthead steady on scroll reversal.
    const threshold = header.classList.contains('over-cover') ? .05 : .02;
    header.classList.toggle('over-cover', -book.getBoundingClientRect().top < stage.clientHeight * threshold);

    for (const scene of scenes) {
      const r=scene.getBoundingClientRect();
      if(r.bottom<0 || r.top>innerHeight) continue;
      const t = reduced.matches ? 0 : (r.top+r.height/2-innerHeight/2)/innerHeight;
      scene.style.setProperty('--shift',(-t*9)+'%');
      if(r.top<innerHeight*.92)scene.classList.add('present');
    }
  }
  function queue() { if (!pending) {pending=true; requestAnimationFrame(paint)} }
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',queue);reduced.addEventListener('change',queue);
  paint();
})();
