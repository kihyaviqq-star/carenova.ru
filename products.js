(() => {
  'use strict';
  const products = document.getElementById('collection');
  if (!products) return;
  const T = window.THREE;
  const motionOff = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2;
  const catalog = [
    {
      id: 'elf', name: 'ELF-PRO',
      copy: '7 режимов, включая микротоки, фонофорез и охлаждение. Работает от аккумулятора.',
      market: 'mikrotokovyy-massazher-dlya-litsa-rf-lifting-fonoforez-ems-krio',
      versions: [
        {title: 'ELF-PRO IP', label: 'Итальянская слива', color: '#651125', wb: '241195586', market: '4506534917',
          box: '32 80 400 1065', path: 'M225 141C271 69 397 108 410 207C416 261 390 315 343 325L334 912Q391 928 392 945L402 1069C399 1120 75 1153 48 1065L59 929Q61 919 123 911L130 320Q131 202 142 184Q158 149 225 141Z'},
        {title: 'ELF-PRO II', label: 'Чёрный', color: '#110e10', wb: '266877232', market: '103092662586',
          box: '30 75 400 1065', path: 'M191 151C221 79 286 89 320 100C418 133 449 270 371 320Q350 331 330 332L332 945Q392 961 392 974L402 1074C398 1108 258 1125 208 1124Q55 1117 46 1070L55 954Q57 938 116 932L116 301Q110 204 146 169Q166 152 191 151Z'}
      ]
    },
    {
      id: 'els', name: 'ELS-PRO',
      copy: '3 режима и 5 уровней интенсивности для ухода за лицом, шеей и зоной декольте. Работает от сети.',
      market: 'mikrotokovyy-massazher-dlya-litsa-shei-i-zony-dekolte-dlya-vsekh-tipov-kozhi',
      versions: [
        {title: 'ELS-PRO B', label: 'Чёрный', color: '#110f10', wb: '692868864', market: '5137658374',
          box: '40 48 400 1100', path: 'M84 190Q104 161 124 108C148 50 326 68 381 138Q423 183 404 234Q411 267 385 291C328 480 376 584 370 806C367 1041 300 1131 231 1129C143 1121 98 996 98 769C99 568 116 536 73 386Q61 328 72 227Z'},
        {title: 'ELS-PRO B', label: 'Белый глянец', color: '#fffaf4', wb: '692904426', market: '5137658374',
          note: 'На Яндекс Маркете представлен чёрный вариант.',
          box: '25 40 400 1110', path: 'M76 190Q112 156 131 103C164 33 355 56 396 143Q413 175 399 200Q399 239 377 274C306 467 349 588 345 816C342 1048 285 1136 219 1136C123 1137 72 1005 72 788C73 594 102 569 55 371Q45 301 60 246Z'}
      ]
    }
  ];
  function photo(item, area) {
    const id = 'cn-' + area + item.wb;
    return `<svg class="cn-original" viewBox="${item.box}" role="img" aria-label="${item.title}, ${item.label}">
      <clipPath id="${id}"><path d="${item.path}"/></clipPath>
      <image width="900" height="1200" href="assets/products/${item.wb}.webp" clip-path="url(#${id})"/>
    </svg>`;
  }

  function build(product) {
    const {id, name, versions} = product;
    const card = document.createElement('article');
    card.className = 'cn-product';
    card.id = id;
    card.setAttribute('aria-label', name);
    card.innerHTML = `
      <h2 class="cn-name" aria-label="${name}">
        <svg viewBox="0 0 1600 330" aria-hidden="true">
          <text x="-11" y="286" textLength="658" lengthAdjust="spacingAndGlyphs">${name.slice(0,3)}</text>
          <text x="636" y="286" textLength="184" lengthAdjust="spacingAndGlyphs">-</text>
          <text x="884" y="286" textLength="728" lengthAdjust="spacingAndGlyphs">PRO</text>
        </svg>
      </h2>
      <div class="cn-preview"></div>
      <div class="cn-tools">
        <div class="cn-select" role="group" aria-label="Цвет и характеристики ${name}">
          ${versions.map(v => `<button type="button" class="cn-swatch" style="--finish:${v.color}" aria-label="${v.label}" title="${v.label}"></button>`).join('')}
          <button type="button" class="cn-details" aria-expanded="false" aria-controls="${id}-specs">Характеристики</button>
        </div>
        <button type="button" class="cn-spin" aria-label="Повернуть ${name} на 360 градусов" title="Повернуть на 360°">
          <svg aria-hidden="true" viewBox="0 0 40 30" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M33 10C50 26 1 32 1 17C1 11 13 6 27 7M21 2L28 7L20 12" />
          </svg>360°
        </button>
        <div class="cn-stores">
          <a class="cn-link cn-wb" rel="noopener noreferrer" target="_blank">Wildberries</a>
          <a class="cn-link cn-market" rel="noopener noreferrer" target="_blank">Яндекс Маркет</a>
        </div>
        <small class="cn-note" aria-live="polite"></small>
      </div>
      <div hidden class="cn-facts" id="${id}-specs">
        <div><h3></h3><p>${product.copy}</p><small></small></div>
        <button type="button" class="cn-close" aria-label="Закрыть характеристики">×</button>
      </div>`;
    products.appendChild(card);
    const find = q => card.querySelector(q);
    const swatches = card.querySelectorAll('.cn-swatch');
    const details = find('.cn-details');
    const facts = find('.cn-facts');
    const spin = find('.cn-spin');
    const preview = find('.cn-preview');
    let version = 0;
    let viewer;
    const fallback = () => {
      preview.innerHTML = photo(versions[version], 'stage');
      spin.hidden = true;
      viewer = null;
    };
    function update(index) {
      version = index;
      const item = versions[index];
      find('.cn-wb').href = 'https://www.wildberries.ru/catalog/' + item.wb + '/detail.aspx';
      find('.cn-market').href = 'https://market.yandex.ru/card/' + product.market + '/' + item.market;
      find('.cn-note').textContent = item.note || '';
      find('.cn-facts h3').textContent = item.title;
      find('.cn-facts small').textContent = item.label;
      find('.cn-facts .cn-original')?.remove();
      facts.insertAdjacentHTML('beforeend', photo(item, 'detail'));
      swatches.forEach((s, i) => s.setAttribute('aria-pressed', String(i === version)));
      if (viewer) viewer.finish(version);
      else fallback();
    }
    function toggle(open) {
      facts.hidden = !open;
      details.setAttribute('aria-expanded', String(open));
      if (open) find('.cn-close').focus({preventScroll:true});
    }
    swatches.forEach((s, i) => s.addEventListener('click', () => update(i)));
    details.addEventListener('click', () => toggle(facts.hidden));
    find('.cn-close').addEventListener('click', () => {
      toggle(false);
      details.focus({preventScroll:true});
    });
    document.addEventListener('keydown', e => {
      if (!facts.hidden && e.key === 'Escape') {
        toggle(false);
        details.focus({preventScroll:true});
      }
    });
    document.addEventListener('pointerdown', e => {
      if (!facts.hidden && !card.contains(e.target.closest('.cn-facts, .cn-select'))) toggle(false);
    });
    spin.addEventListener('click', () => viewer?.turn());
    update(0);

    if (!T) return;
    let attempted = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !attempted) {
        attempted = true;
        try {
          viewer = stage(preview, product, version, fallback);
          spin.hidden = false;
        } catch (error) {
          fallback();
          observer.disconnect();
          return;
        }
      }
      viewer?.visible(entry.isIntersecting);
    }, {rootMargin:'15% 0px'});
    observer.observe(card);
  }

  // Studio strips in view space keep reflections fixed as the object turns.
  // Compute values in display space so no HDR probe or external files are needed.
  const vertex = `
    varying vec3 vNormal, vPosition;
    void main() {
      vNormal = normalMatrix * normal;
      vec4 vertex = vec4(position,1.);
      #ifdef USE_INSTANCING
        vertex = instanceMatrix * vertex;
      #endif
      vec4 v = modelViewMatrix * vertex;
      vPosition = v.xyz;
      gl_Position = projectionMatrix * v;
    }`;
  const fragment = `
    varying vec3 vNormal, vPosition;
    uniform vec3 tint;
    uniform float polish, metal, glow;
    float strip(float x, float halfWidth, float softness) {
      return 1. - smoothstep(halfWidth, halfWidth+softness, abs(x));
    }
    void main() {
      vec3 n = normalize(vNormal);
      vec3 v = normalize(-vPosition);
      if (dot(n,v)<0.) n=-n;
      vec3 r = reflect(-v,n);
      float az = atan(r.x,r.z);
      float diffuse = max(0.,dot(n,normalize(vec3(-.72,.65,.46))));
      float rim = pow(1.-clamp(dot(n,v),0.,1.),3.);
      float gradient = .48 + diffuse*.44 + .09*n.y + .10*n.z;
      float left = strip(az+1.23-.13*r.y,.045,.052)*strip(r.y-.3,.38,.43);
      float key = strip(az+.98-.17*r.y,.25,.25)*strip(r.y-.56,.26,.7);
      float right = strip(az-1.62-.15*r.y,.09,.04)*strip(r.y-.06,.28,.65);
      float rimLight = strip(az+2.5,.15,.11)*strip(r.y,.54,.35)
                     + strip(az-2.42,.09,.10)*strip(r.y+.04,.44,.47);
      float ceiling = .48*smoothstep(.57,.98,r.y) + .36*strip(r.y+.76,.04,.16);
      float glint = pow(max(0., dot(r,normalize(vec3(.11,.76,.53)))), 50.);
      float soft = pow(max(0., dot(r,normalize(vec3(.61,.43,.84)))), 10.);
      float satin = strip(az-.8+.08*r.y, .09,.60)*.28 + .24*rim;
      float bounce = strip(az-.32+r.y*.12,.02,.35) * strip(r.y+.19,.03,.44);
      float sweep = .10*strip(vPosition.y - .48*vPosition.x - .3,.42,2.4);
      vec3 color = tint*gradient + metal*tint*(satin + .33*key + .08*ceiling + .3*bounce);
      vec3 light = vec3(.99,.88,.79)*(left*.67+rimLight*.62+glint*1.2) +
                   vec3(.91,.94,1.)*(right*.65+key*.31+.31*ceiling+.22*soft+sweep);
      color += light*polish*mix(vec3(1.),.4+tint*.62,metal);
      color += vec3(.38,.31,.29)*rim*polish;
      // Soft highlight roll-off on the polished metals and white ceramic.
      vec3 shoulder=max(color-.80,0.);
      color=min(color,vec3(.8))+.225*(1.-exp(-shoulder*4.4));
      color = mix(color,tint,glow);
      gl_FragColor=vec4(color,1.);
    }`;

  function paint(hex, polish=1, metal=.15, glow=0) {
    return new T.ShaderMaterial({
      vertexShader:vertex, fragmentShader:fragment,
      uniforms: {
        tint: {value:new T.Color(hex).convertLinearToSRGB()},
        polish:{value:polish}, metal:{value:metal}, glow:{value:glow}
      },
      side:T.DoubleSide
    });
  }
  function part(parent, geo, mat, x=0, y=0, z=0) {
    const mesh = new T.Mesh(geo, mat);
    parent.add(mesh);
    mesh.position.set(x,y,z);
    return mesh;
  }
  // Loft a parametric shell between rows along its local Y axis.
  function shell(parent, material, rows, position, segments=80) {
    const vertices=[], indices=[];
    for (let i=0; i<=rows; ++i) {
      for (let j=0; j<segments; ++j) {
        vertices.push(...position(i, j / segments * tau));
        if (i===rows) continue;
        const a=i*segments+j, b=i*segments+(j+1)%segments;
        indices.push(a,b,b+segments, a,b+segments,a+segments);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.computeVertexNormals();
    return part(parent,geo,material);
  }
  function disk(parent, mat, x, y, z, radius, depth, bevel=.015) {
    const b=Math.min(bevel,depth*.45,radius*.35), r=radius;
    const rings=[[0,0],[r-b,0],[r-.25*b,b*.3],[r,b],[r,depth-b],
      [r-.25*b,depth-.3*b],[r-b,depth],[r-1.2*b,depth],[0,depth]];
    const mesh=shell(parent,mat,rings.length-1, (i,t) =>
      [rings[i][0]*Math.sin(t),rings[i][1],rings[i][0]*Math.cos(t)], r>.3?72:24);
    mesh.rotation.x=Math.PI/2;
    mesh.position.set(x,y,z);
    return mesh;
  }
  function plate(parent,mat,x,y,z,w,h,r,depth=.03,bevel=.012) {
    const a=w/2,b=h/2;
    const path = new T.Shape();
    path.moveTo(-a+r,-b);
    path.lineTo(a-r,-b); path.quadraticCurveTo(a,-b,a,-b+r);
    path.lineTo(a,b-r); path.quadraticCurveTo(a,b,a-r,b);
    path.lineTo(-a+r,b); path.quadraticCurveTo(-a,b,-a,b-r);
    path.lineTo(-a,-b+r); path.quadraticCurveTo(-a,-b,-a+r,-b);
    return part(parent, new T.ExtrudeGeometry(path,{depth,bevelThickness:bevel,bevelSize:bevel,
      bevelSegments:3,curveSegments:7}), mat,x,y,z);
  }
  function label(parent,text,x,y,z,width,height,outline=false) {
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    canvas.width=384;
    canvas.height=384;
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillStyle=outline?'#e4be7a':'#77370a';
    ctx.font=outline?'54px Arial':'208px Arial';
    if (outline) {
      ctx.strokeStyle=ctx.fillStyle;
      ctx.lineWidth=7;
      ctx.strokeRect(45,30,294,324);
      ctx.clearRect(0,200,384,100);
    }
    ctx.fillText(text,192,outline?256:200,370);
    const tex=new T.CanvasTexture(canvas);
    tex.colorSpace=T.SRGBColorSpace;
    const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});
    return part(parent,new T.PlaneGeometry(width,height),mat,x,y,z);
  }
  const sq = (t,p) => Math.sign(t)*Math.pow(Math.abs(t),p);
  function elfModel(body, palette) {
    const {coat,glass,carbon,gold,steel,pearl}=palette;
    // The lower grip has a shallow faceted relief. The top curves into a round neck.
    const bottom=[[-4.1,.01],[-4.1,.85],[-4.09,.92],[-4.06,.975],[-4.0,1],[-3.89,1]];
    const top=[[-.88,1],[1.9,1],[2.85,1],[3.1,.98],[3.37,.93],[3.60,.79],
      [3.77,.57],[3.87,.36],[3.92,.17],[3.93,.01]];
    const grip=Array.from({length:67},(_,i)=>[-3.88+2.98*i/66,1]);
    const sections=[...bottom,...grip,...top];
    shell(body,coat,sections.length-1,(i,t)=>{
      const [y,scale]=sections[i];
      let z=.82*sq(Math.cos(t),.51);
      const x=.94*sq(Math.sin(t),.51);
      if(y<-.9 && y>-3.88 && z>0) {
        const a=x*22, b=(y+3.88)*6.32;
        const edge=Math.min(1,(.84-Math.abs(x))*8,(y+3.88)*9,(-.9-y)*10);
        z-=.038*Math.max(0,edge)*(1-Math.cos(b)*Math.cos(a));
      }
      return [x*scale,y,z*scale];
    },160);

    const light=paint('#ffa414',.38,0,.7);
    for(const dir of [-1,1]) {
      const strip=new T.Group();
      body.add(strip);
      strip.rotation.y=dir*Math.PI/2;
      strip.position.set(dir*.938,-1.23,0);
      plate(strip,gold,0,0,0,.164,5.1,.08,.028);
      plate(strip,light,0,0,.03,.127,5.06,.058,.021);
      // The side emitters share one mesh.
      const segments=new T.InstancedMesh(new T.SphereGeometry(.02,6,6),gold,192);
      const matrix = new T.Matrix4();
      for(let i=0;i<192;i++) segments.setMatrixAt(i,matrix.makeTranslation((i%3-1)*.042,-2.46+Math.floor(i/3)*.078,.055));
      strip.add(segments);
    }
    plate(body,carbon,0,.38,.704,1.34,2.11,.105,.117);
    plate(body,steel,0,.38,.82,1.30,2.06,.095,.013,.008);
    plate(body,glass,0,.38,.839,1.286,2.04,.086,.016,.006);
    ['⏻','Ⅲ','◎'].forEach((symbol,i)=>{
      const y=-1.42-.76*i;
      disk(body,carbon,0,y,.766,.264,.075).scale.x=.57;
      disk(body,gold,0,y,.837,.24,.046).scale.x=.55;
      label(body,symbol,0,y,.891,.26,.29);
    });

    const head = new T.Group();
    body.add(head);
    head.position.set(0,3.015,.42);
    disk(head,coat,0,0,0,.884,.58,.08);
    disk(head,carbon,0,0,.565,.934,.135,.043);
    disk(head,coat,0,0,.67,1.047,.36,.065);
    disk(head,carbon,0,0,1.021,1.017,.041,.016);
    disk(head,coat,0,0,1.046,1.018,.075,.039);
    disk(head,steel,0,0,1.12,.484,.033);
    disk(head,pearl,0,0,1.139,.461,.046);
    for(let i=0;i<12;i++){
      const x=.759*Math.cos(i*tau/12),y=.759*Math.sin(i*tau/12);
      disk(head,carbon,x,y,1.112,.106,.022);
      disk(head,steel,x,y,1.127,.086,.044,.019);
      if(i%2) disk(head,pearl,x,y,1.17,.063,.013);
    }
    const back = new T.Group();
    back.rotation.y=Math.PI;
    body.add(back);
    label(back,'CARENOVA',0,-2.58,.824,.89,.92,true);
    plate(back,carbon,0,-3.69,.815,.31,.095,.046,.017,.007);
    plate(back,steel,0,-3.69,.838,.21,.019,.009,.005,.002);
  }

  function elsModel(body,palette) {
    const {coat,glass,carbon,gold,steel,pearl}=palette;
    const profile=[[-4.12,.001],[-4.074,.25],[-3.97,.46],[-3.81,.65],[-3.58,.81],
      [-3.34,.919],[-3.08,.987],[-2.64,1.05],[-2.08,1.077],[-1.42,1.059],
      [-.68,1.025],[.04,1],[.39,1.026],[.72,1.082],[1,1.145],[1.37,1.229],
      [1.71,1.30],[2.12,1.355],[2.55,1.345],[2.86,1.32]];
    const last=profile.length-1;
    const angle=.39;
    shell(body,coat,last,(i,t)=>{
      const [y,rad]=profile[i];
      const blend=Math.max(0,Math.min(1,(y-1.42)/1.44));
      const z=rad*Math.cos(t);
      return [rad*Math.sin(t),y-blend*Math.sin(angle)*z,z*(.88+blend*(Math.cos(angle)-.88))];
    });

    // Curved screen and its bevel follow the shoulders of the black lacquer shell.
    function panel(w,h,r,start,mat,lift) {
      const col=32, row=42;
      const geo=new T.PlaneGeometry(1,1,col,row);
      const positions=geo.getAttribute('position');
      for(let j=0;j<=row;j++) {
        const y=start+h*(1-j/row);
        const delta=Math.max(0,Math.abs(y-start-h/2)-h/2+r);
        const halfWidth=w*.5-r+Math.sqrt(Math.max(0,r*r-delta*delta));
        const hi=profile.findIndex(p=>p[0]>=y);
        const [y0,r0]=profile[hi-1], [y1,r1]=profile[hi];
        const radius=r0+(y-y0)/(y1-y0)*(r1-r0);
        for(let i=0;i<=col;i++) {
          const x=halfWidth*(2*i/col-1);
          positions.setXYZ(j*(col+1)+i,x,y,Math.sqrt(radius*radius-x*x)*.885+lift);
        }
      }
      geo.computeVertexNormals();
      part(body,geo,mat);
    }
    panel(1.59,1.37,.19,.762,carbon,.049);
    panel(1.55,1.327,.17,.784,glass,.068);
    const group=new T.Group();
    group.position.set(0,2.822,0);
    group.rotation.x=angle-Math.PI/2;
    body.add(group);
    disk(group,carbon,0,0,-.045,1.333,.12);
    disk(group,gold,0,0,.014,1.36,.274,.035);
    disk(group,steel,0,0,.264,1.318,.038);
    disk(group,gold,0,0,.285,1.306,.306,.075);
    disk(group,steel,0,0,.586,.681,.052);
    disk(group,pearl,0,0,.608,.647,.077,.035);
    disk(group,steel,0,0,.681,.105,.017);
    disk(group,pearl,0,0,.697,.082,.011);
    for(let i=0;i<4;i++) {
      const arc=new T.Group();
      arc.rotation.z=i*Math.PI/2;
      group.add(arc);
      const length=i%2?.55:.819;
      const geometry=new T.TorusGeometry(.975,.127,24,52,2*length);
      const pad=part(arc,geometry,i%2?carbon:steel,0,0,.592);
      pad.rotation.z=-length;
      pad.scale.z=i%2?.24:.73;
      for(const sign of [-1,1]) {
        const end=part(arc,new T.SphereGeometry(.127,24,16),pad.material,.975*Math.cos(length),sign*.975*Math.sin(length),.592);
        end.scale.z=pad.scale.z;
      }
    }
    disk(body,carbon,0,.232,.814,.39,.118);
    disk(body,gold,0,.232,.89,.356,.072);
    label(body,'L',0,.232,.967,.44,.49);
    for (let i=0; i<2; ++i) {
      const y=i?-1.28:-.615;
      const z=i?.924:.902;
      const scale=i?.71:1;
      const shape = new T.Shape();
      shape.moveTo(-.266,.295);
      shape.quadraticCurveTo(0,.202,.266,.295);
      shape.quadraticCurveTo(.312,.295,.306,.241);
      shape.lineTo(.255,-.16); shape.quadraticCurveTo(.24,-.323,0,-.323);
      shape.quadraticCurveTo(-.24,-.323,-.255,-.16);
      shape.lineTo(-.306,.241); shape.quadraticCurveTo(-.312,.295,-.266,.295);
      const geo=new T.ExtrudeGeometry(shape,{depth:.087,bevelSize:.02,bevelThickness:.018,bevelSegments:3});
      part(body,geo,carbon,0,y,z-.063).scale.set(scale*1.11,scale*1.13,1);
      part(body,geo,gold,0,y,z-.024).scale.set(scale,scale,1);
      label(body,i?'⏻':'M',0,y-.025,z+.087,.43*scale,.53*scale);
    }
    const brand=label(body,'CARENOVA',0,-2.61,0,1.01,1.04,true);
    const surface = new T.PlaneGeometry(1.01,1.04,24,24);
    const pos = surface.attributes.position;
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i), y=pos.getY(i);
      const r=1.066+.063*y-.1*y*y;
      pos.setZ(i,.88*Math.sqrt(r*r-x*x)+.011);
    }
    brand.geometry.dispose();
    brand.geometry=surface;
  }

  function stage(preview, product, version, fallback) {
    const isElf=product.id==='elf';
    const surface=document.createElement('canvas');
    const settings={alpha:true,antialias:true,powerPreference:'low-power'};
    const context=surface.getContext('webgl2',settings) || surface.getContext('webgl',settings);
    if(!context) throw new Error('WebGL unavailable');
    const renderer=new T.WebGLRenderer({...settings,canvas:surface,context});
    const scene=new T.Scene();
    const angleGroup=new T.Group(), body=new T.Group();
    scene.add(angleGroup);
    angleGroup.add(body);
    angleGroup.rotation.z=isElf?-.227:.28;
    const palette={
      coat:paint('#8c162a',.75,.54),
      carbon:paint('#0b0607',.32,.19),glass:paint('#100d10',.45,.1),
      gold:paint('#ffcc6c',.91,.87),steel:paint('#b6aba0',1.12,.96),
      pearl:paint('#fffaf5',.35,.03,.59)
    };
    (isElf?elfModel:elsModel)(body,palette);
    const camera=new T.PerspectiveCamera(23,1,.1,80);
    camera.position.z=22.3;
    const canvas=renderer.domElement;
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label','Объёмная модель '+product.name+'. Потяните в сторону, чтобы повернуть.');
    preview.replaceChildren(canvas);
    let frame=0, active=false, pointer=null, lastX, lastTime, velocity=0;
    let angle=isElf?.35:-.225, rotation=null, started=false;
    const clock=()=>performance.now();
    const resting=angle;
    let lost=false;
    function frameNeeded() {
      if(!lost && active && !frame) frame=requestAnimationFrame(draw);
    }
    function draw(now) {
      frame=0;
      if(!active) return;
      const t=now*.001;
      if(rotation) {
        const progress=Math.min(1,Math.max(0,(now-rotation.start)/rotation.ms));
        const ease=progress*progress*(3-2*progress);
        angle=rotation.from+rotation.amount*ease;
        if(progress===1) rotation=null;
      }
      const float=!motionOff.matches && pointer===null;
      body.rotation.y=angle+(float?Math.sin(t*.51)*.066:0);
      angleGroup.rotation.x=isElf?.058:.215;
      angleGroup.position.y=float?Math.sin(t*1.2)*.049:0;
      renderer.render(scene,camera);
      if(rotation || float) frameNeeded();
    }
    function size() {
      const w=preview.clientWidth,h=preview.clientHeight;
      if(!w||!h) return;
      camera.aspect=w/h;
      camera.position.z=22.3*Math.max(1,.572/camera.aspect);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1,1.35), 2, 1500/h));
      renderer.setSize(w,h,false);
      frameNeeded();
    }
    const resize=new ResizeObserver(size);
    resize.observe(preview);
    canvas.addEventListener('webglcontextlost',()=>{
      lost=true;
      active=false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      renderer.dispose();
      fallback();
    });
    function tween(amount,ms) {
      rotation={start:clock(),ms,from:angle,amount};
      frameNeeded();
    }
    function turn() {
      if(motionOff.matches) {
        angle+=Math.PI/2;
        frameNeeded();
      } else {
        const gap=resting-angle;
        tween(tau+Math.atan2(Math.sin(gap),Math.cos(gap)),1780);
      }
    }
    canvas.addEventListener('pointerdown', e=>{
      if(!e.isPrimary || e.button!==0) return;
      canvas.setPointerCapture(e.pointerId);
      pointer=e.pointerId;
      lastX=e.clientX;
      lastTime=e.timeStamp;
      velocity=0;
      rotation=null;
    });
    canvas.addEventListener('pointermove',e=>{
      if(e.pointerId!==pointer) return;
      const dist=(e.clientX-lastX)*tau/Math.max(245,canvas.clientWidth*.87);
      angle+=dist;
      velocity=dist/Math.max(8,e.timeStamp-lastTime);
      lastX=e.clientX;
      lastTime=e.timeStamp;
      frameNeeded();
    });
    function release(e) {
      if(e.pointerId!==pointer) return;
      pointer=null;
      if(e.type==='pointerup' && !motionOff.matches && e.timeStamp-lastTime<90)
        tween(Math.max(-1.6,Math.min(1.6,velocity*92)),410);
      frameNeeded();
    }
    ['pointerup','pointercancel','lostpointercapture'].forEach(event=>canvas.addEventListener(event,release));
    function finish(index) {
      const coat=isElf?['#751429','#171315']:['#161518','#fffaf6'];
      palette.coat.uniforms.tint.value.set(coat[index]).convertLinearToSRGB();
      palette.gold.uniforms.tint.value.set(!isElf && index?'#efab94':'#ffc658').convertLinearToSRGB();
      if(started && !motionOff.matches) {
        angle-=.26;
        tween(.26,560);
      }
      frameNeeded();
    }
    finish(version);
    size();
    motionOff.addEventListener('change',frameNeeded);
    return {
      turn,finish,
      visible(value) {
        active=value;
        if(active) {
          if(!started&&!motionOff.matches) {
            angle-=.83;
            tween(.83,1140);
          }
          started=true;
          frameNeeded();
        }
      }
    };
  }
  catalog.forEach(build);
})();
