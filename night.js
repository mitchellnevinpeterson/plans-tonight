/* A little illustrated view over the Peninsula. All coordinates are local to the sky. */
(() => {
  'use strict';
  const frame = document.getElementById('night');
  if (!frame) return;
  if (!frame.style.position) frame.style.position = 'fixed';
  frame.style.inset = '0';
  frame.style.pointerEvents = 'none';
  frame.style.overflow = 'hidden';

  const motion = `
    #night svg {position:absolute; inset:0; display:block; width:100%; height:100%; overflow:hidden;}
    #night .nt-wink {animation:nt-wink 3.9s ease-in-out infinite alternate;}
    #night .nt-drift {animation:nt-drift 55s ease-in-out infinite alternate;}
    #night .nt-meteor {animation:nt-meteor 19s linear infinite; opacity:0;}
    #night .nt-fire {animation:nt-fire 6s ease-in-out infinite alternate;}
    #night .nt-train {animation:nt-train 31s linear infinite;}
    #night .nt-train > g {animation:nt-arrive 31s linear infinite;}
    @keyframes nt-wink {0%,15% {opacity:.18} 53% {opacity:.99} 100% {opacity:.52}}
    @keyframes nt-drift {from {transform:translateX(-1.6%)} to {transform:translateX(1.6%)}}
    @keyframes nt-meteor {
      0% {opacity:0; transform:translate(0,0)}
      1.7% {opacity:1}
      5% {opacity:0; transform:translate(-190px,76px)}
      100% {opacity:0; transform:translate(-190px,76px)}
    }
    @keyframes nt-fire {
      0% {opacity:0; transform:translate(0,0)}
      28% {opacity:.92; transform:translate(12px,-15px)}
      65% {opacity:.38; transform:translate(-4px,-28px)}
      85% {opacity:.93}
      100% {opacity:.1; transform:translate(8px,-43px)}
    }
    @keyframes nt-train {0% {transform:translateX(-22%)} 85%,100% {transform:translateX(105%)}}
    @keyframes nt-arrive {0% {transform:translateX(-265px)} 85%,100% {transform:translateX(0)}}
    body.paused #night * {animation-play-state: paused !important}
    @media (prefers-reduced-motion: reduce) {#night * {animation:none !important;}}
  `;

  // Use a tiny, single static grain tile instead of recalculating an SVG
  // turbulence filter across the whole display with every animation frame.
  function paper() {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 140;
    const ctx = tile.getContext('2d');
    if (!ctx) return;
    const pix = ctx.createImageData(140,140);
    for (let p = 0; p < pix.data.length; p += 4) {
      const value = Math.random() < .5 ? 255 : 0;
      pix.data[p] = pix.data[p+1] = pix.data[p+2] = value;
      pix.data[p+3] = Math.random() * 12;
    }
    ctx.putImageData(pix,0,0);
    return tile.toDataURL();
  }
  const grain = paper();
  const f = n => Math.round(n*10)/10;
  const group = (transform,body,attrs='') => `<g transform="${transform}" ${attrs}>${body}</g>`;
  const at = (x,y,s,body,attrs='') => group(`translate(${f(x)} ${f(y)}) scale(${s})`,body,attrs);
  const path = (d,color,attrs='') => `<path fill="${color}" d="${d}" ${attrs}/>`;
  const rect = (x,y,w,h,color) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${color}"/>`;
  const dot = (x,y,r,color,attrs='') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${color}" ${attrs}/>`;
  const light = (x,y,r) => dot(x,y,r,'url(#nt-lamp)');
  const ease = (name,duration,delay) => `class="nt-${name}" style="animation-duration:${f(duration)}s;animation-delay:-${f(delay)}s"`;
  const spark = (x,y,r,props='') => at(x,y,f(r/10),
    path('M0-15 Q1.6-1.5 10 0 Q1.5 1.3 0 15 Q-1.5 1.3-10 0 Q-1.6-1.5 0-15','#ffefc2'),props);
  const gradient = (name,stops,radial=false) => {
    const type = radial ? 'radialGradient' : 'linearGradient';
    return `<${type} id="nt-${name}" ${radial ? '' : 'x2="0" y2="1"'}>` +
      stops.map(([pct,c,a=1]) => `<stop offset="${pct}%" stop-color="${c}" stop-opacity="${a}"/>`).join('') + `</${type}>`;
  };
  const colors = [
    gradient('sky', [[0,'#0e1234'],[21,'#202254'],[42,'#3f3976'],[54,'#694a82'],[62,'#aa5e89'],[68,'#ed8381'],[74,'#ffbb78'],[86,'#f99679'],[100,'#3b245c']]),
    gradient('dawn',[[0,'#ffe99a',.96],[23,'#ffbe7d',.78],[50,'#ff8e76',.45],[100,'#fa7582',0]],true),
    gradient('halo',[[0,'#ffecbb',.28],[25,'#ffe3a3',.13],[58,'#ffae99',.06],[100,'#ff998e',0]],true),
    gradient('lamp',[[0,'#fff4ac',.9],[12,'#ffcc6e',.66],[41,'#ff9145',.25],[100,'#ff663a',0]],true),
    gradient('bank',[[0,'#50416d'],[70,'#342e58'],[100,'#231e46']]),
    gradient('front',[[0,'#191939'],[100,'#090f28']]),
    gradient('wall',[[0,'#86516d'],[100,'#443357']])
  ].join('');

  let width = 0;
  function paint() {
    const w = Math.round((frame.clientWidth || window.innerWidth) * 1000 / (frame.clientHeight || window.innerHeight));
    if (w === width || !Number.isFinite(w) || w < 1) return;
    width = w;
    const narrow = w < 840;
    let seed = 91015;
    function rnd(lo=0,hi=1) {
      seed = Math.imul(seed,1664525) + 1013904223 >>> 0;
      return lo + (hi-lo) * seed / 4294967296;
    }
    const pick = a => a[Math.floor(rnd(0,a.length))];
    const fill = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
    const xMoon = w*.785;
    const yMoon = narrow ? 158 : 177;
    const radius = Math.min(46,w*.066);
    let sky = rect(0,0,w,1000,'url(#nt-sky)') +
      `<ellipse cx="${w*.49}" cy="745" rx="${w*.58}" ry="225" fill="url(#nt-dawn)"/>`;
    sky += fill(Math.min(660,w*.22), () => {
      const x = rnd(0,w), y = rnd(0,648);
      if (Math.hypot(x-xMoon,y-yMoon) < radius*1.3) return '';
      const mid = y>170 && y<600 && x>w*.22 && x<w*.78;
      const big = !mid && rnd()>.9;
      const color = pick(['#fff3df','#ffddb9','#b4c4ff','#ffeed4']);
      return dot(x,y,mid ? rnd(.4,1) : rnd(.6,1.8),color,
        big ? ease('wink',rnd(1.5,4),rnd(0,6)) : `opacity="${f(rnd(.2,mid ? .45 : .9))}"`);
    });
    // Little light catches on the edge of the crescent.
    sky += dot(xMoon,yMoon,radius*4.5,'url(#nt-halo)') + dot(xMoon,yMoon,radius*2.3,'url(#nt-halo)') +
      at(xMoon,yMoon,radius/45,
        path('M6-44 A45 45 0 1 0 43 13 A40 40 0 0 1 6-44','#ffe7af') +
        path('M-33-30 A45 45 0 0 0 43 13 A46 46 0 0 1-33-30','#fff8d2')) +
      spark(xMoon+radius*.66,yMoon-radius*.54,5,ease('wink',2,1)) +
      spark(xMoon+radius*1.42,yMoon-radius*.08,3);
    [[.09,276,4],[.175,166,6],[.34,74,3],[.61,142,3],[.91,310,6],[.844,427,3],[.123,456,5],[.262,568,3],[.666,61,3],[.052,118,3]].forEach(([x,y,r]) => {
      sky += spark(w*x,y,r,ease('wink',rnd(2,4),rnd(0,4)));
    });
    sky += at(w*.33,106,1,
      '<g class="nt-meteor">' + path('M0 0L94-38 4 1Z','#ffe6cb','opacity=".6"') + dot(0,0,2,'#fff6dc') + '</g>');

    // Hand-shaped strips of high cloud catch the last light from below.
    let haze = '';
    function ribbon(x,y,size,flip,c,alpha) {
      return at(x,y,`${flip*size} ${size}`,
        path('M-70-32 Q1-36 20-24 C67-26 91-18 104-13 C164-14 169-3 235 1 Q165 2 129-1 Q157 3 134 3 L-70 7Z',c) +
        path('M15 8 Q47 3 104 5 L46 9Z M117 9 Q188 3 224 5 L171 9Z M240 9 L296 11 244 12Z','#ffbea0','opacity=".38"'),
        `opacity="${alpha}"`);
    }
    [-1,1].forEach((dir,i) => {
      const x = dir===1 ? 0 : w;
      const zoom = Math.min(w/1200,1.55);
      haze += ribbon(x,506+i*38,zoom*1.08,dir,'#b875a1',.21) +
        ribbon(x,593-i*15,zoom*1.34,dir,'#ed91a5',.33) +
        ribbon(x,643+i*14,zoom*1.66,dir,'#e28399',.69) +
        ribbon(x+dir*w*.22,678,zoom*.54,dir,'#ffada0',.55);
    });
    sky += '<g class="nt-drift">' + haze + '</g>';
    sky += fill(36,()=>{
      const x = rnd(-.05,1.05)*w;
      const y = rnd(617,733);
      const a = rnd(12,114);
      return at(x,y,1,path(`M0 0 Q${a*.38} ${rnd(-4,0)} ${a} 0 L${a*.46} ${rnd(1,4)}Z`,'#ffcfaa','opacity=".28"'));
    });
    let city = '';
    // The low profiles of the Santa Cruz Mountains and the lights on the valley floor.
    const ridge = (d,c) => group(`scale(${w/1600} 1)`,path(d+'V1000H0Z',c));
    city += ridge('M0 601 Q76 616 95 621 Q183 647 245 635 Q344 615 415 662 L484 677 Q513 687 554 676 Q610 658 670 696 L761 707 Q800 694 841 699 Q868 702 972 676 Q1020 669 1070 664 Q1124 644 1158 645 L1199 636 Q1260 614 1322 626 L1390 637 Q1498 583 1600 599','#bf6685') +
      ridge('M0 624 Q158 622 285 662 Q324 668 344 680 L394 682 Q467 692 557 710 Q627 703 650 710 L753 726 Q817 731 901 715 Q946 702 1003 702 Q1041 692 1063 694 Q1138 656 1197 657 Q1236 639 1313 636 L1425 653 L1490 623 L1600 581','#98567c') +
      ridge('M0 614 Q75 664 187 673 Q281 693 343 697 Q376 692 426 707 Q485 735 556 727 Q591 722 647 745 Q774 757 802 752 Q869 733 908 734 L987 714 Q1069 698 1149 702 Q1223 690 1338 674 L1441 642 Q1536 639 1600 599','#784d78') +
      ridge('M0 644 Q207 686 332 737 Q406 758 542 752 Q728 766 816 758 Q1033 702 1234 712 Q1326 700 1438 671 L1600 640','url(#nt-bank)');
    let windows = '', blocks = '';
    for(let x=0;x<w;x+=rnd(7,19)) {
      const h = 742 + Math.sin(x/w*4.6-1.2)*14 + rnd(-6,9);
      const size = rnd(6,25);
      blocks += rect(x,h,size,54,pick(['#59456c','#6a4c71','#735172','#5c4568']));
      windows += fill(3,()=>rect(x+rnd(0,size),h+rnd(3,23),rnd(1,3),rnd(.8,2.6),pick(['#e5a084','#ffeeae','#b6828b'])));
    }
    city += blocks + windows;
    city += fill(Math.min(w/3,780),()=>{
      const x=rnd(0,w);
      const y= 748+Math.sin(x/w*4.6-1.2)*14+rnd(0,44);
      const r=rnd(.4,1.9);
      return (r>1.55 ? light(x,y,8):'') + dot(x,y,r,pick(['#ffde90','#fff1c1','#ffaf71','#ed817a']));
    });

    // Bell tower, tile roofs and a row of small Monterey cypresses.
    function tower(x,y,s) {
      let arches = '';
      for (let i=0;i<4;i++) {
        arches+=at(-13+i*7,19,1,path('M0 15V2Q2.5-3 5 2V15Z',i===0?'#ffd98c':'#ffbc70'));
      }
      return at(x,y,s,
        path('M-15 14H14L16 130H-18Z','#604164') +
        path('M-15 14H-6V130H-18Z','#a66273') +
        path('M-18 15H18V11H-18Z M-17 36H17V39H-17Z M-16 42H16V44H-16Z','#52395c') +
        path('M-15 11 Q-15 2-5-3 L-3-7H3L5-3Q15 2 15 11Z M-1-7V-16H1V-7','#703f63') +
        path('M-15 11Q-14 1-5-3Q-11 4-10 11Z','#ffa072') +
        path('M-15 15V17H14V15 M-15 39V40H14V39','#f9a178') +
        arches + light(-4,27,31) +
        fill(7,i=>rect(-1,49+i*10,2.5,3.8,i%3?'#ffbb72':'#3a3054')));
    }
    city += tower(w*(narrow ? .715 : .693),narrow ? 667 : 640,narrow ? .75 : .97);
    function cypress(x,y,h,color) {
      return at(x,y,h/100,path('M-1 0V-17Q-13-19-10-42 Q-12-57-6-70 Q-4-99 0-100 Q6-87 7-72 Q14-48 10-37 Q12-21 2-17V0Z',color));
    }
    for(let i=0;i<38;i++) {
      const x=rnd()*w;
      city += cypress(x,793,rnd(24,78),'#40345e');
    }
    city += ridge('M0 737 Q253 783 606 786 Q869 799 1088 770 Q1347 752 1600 695','#3d325a');
    function house(x,y,s) {
      const warm = pick(['#e17866','#bb5e6b','#a05470','#d97267']);
      const flip = rnd()>.5 ? 1 : -1;
      const adobe = Math.floor(x*.054)%3 === 1;
      let body = rect(0,-38,88,38,'url(#nt-wall)') +
        rect(19,-60,7,28,'#44315a') + rect(18,-61,9,2,'#a4586d') +
        (adobe ?
        path('M-4-35L10-54H75L92-35Z',warm) +
        path('M-4-35L10-51H75L92-35Z','#583152') +
        path('M-4-35H92V-33H-4Z M5-39H85V-38H5Z M12-45H79V-44H12Z','#352649') +
        path('M33-8V-27Q43-39 53-27V-8Z','#342944') + rect(37,-26,12,7,'#ffb875') :
        path('M-5-35L11-58H78L92-35Z',warm) +
        path('M-5-35L11-55H78L92-35Z','#4a325b') +
        path('M44 0V-35L65-56 86-35V0Z','#774465') +
        path('M36-33L65-60 94-33H87L65-53 43-33Z','#322851') +
        path('M36-33L65-60 94-33 65-57Z','#e58873'));
      const panes = adobe ? [[8,-27],[21,-27],[60,-27],[73,-27],[40,-26]] :
        [[8,-28],[26,-28],[54,-26],[69,-26],[61,-41]];
      for (const [i,j] of panes) {
        const on = rnd()>.2;
        body += rect(i-1,j-1,9,13,'#392948') + rect(i,j,7,11,on ? '#ffcb77':'#4b3857') +
          rect(i+3,j,1,11,'#6e3f55') + rect(i,j+4,7,1,'#6e3f55') + (on? light(i+3,j+5,16):'');
      }
      return at(flip<0?x+88*s:x,y,`${flip*s} ${s}`,body);
    }
    for(let x=-44;x<w;x+=rnd(46,90)) {
      city += house(x,798+rnd(-2,7),rnd(.42,.88));
    }
    city += rect(0,794,w,206,'#30294e');
    // A little passing commuter train with a pool of light on the track.
    let cars = path('M248 1L310 3V5H248Z','#ffdb93','opacity=".5"');
    for (let i=0;i<3;i++) {
      cars += at(i*85,0,1,
        path('M0 0V-15Q0-20 5-20H71Q79-20 84-8V0Z','#b06975') +
        path('M0-4V-16H75L82-4Z','#482e58') +
        rect(0,-3,83,1.5,'#f39276') +
        fill(8,j=>rect(4+j*9,-14,6,7,j%4===0?'#ed926b':'#ffd993')) +
        fill(4,j=>light(6+j*19,-10,14)));
    }
    cars += light(254,-3,18)+dot(254,-3,2,'#ffeab2')+dot(1,-3,1.5,'#ff9a75');
    city += rect(0,809,w,3,'#d77673') +
      at(0,808,1,'<g class="nt-train" style="animation-delay:-12s"><g style="animation-delay:-12s">'+cars+'</g></g>') +
      rect(0,813,w,7,'#171933');
    city += fill(w/39,i=>at(39*i,820,1,path('M0 29V0H38V29Q35 6 20 6Q4 6 0 29Z','#191934')));
    city += ridge('M0 822 Q162 769 387 853 Q565 864 747 832 Q876 818 1115 835 L1600 780','url(#nt-front)');
    for(let x=-50;x<w;x+=rnd(62,132)) {
      city += house(x,896+Math.sin(x/w*6)*10,rnd(.9,1.38));
    }
    // Cut-paper layers of pine, each with its own broken boughs.
    function pine(x,y,height,color,sw=1) {
      let d='M0-500';
      let tail='';
      for (let i=0;i<28;i++) {
        const t = (i+1)/28;
        const yy = -500 + t*443;
        const amplitude= 5 + t*89;
        for(const side of [1,-1]) {
          const xx = side * amplitude * rnd(.76,1.14);
          const b = yy+rnd(-7,7);
          const edge = [[.14,-22],[.38,-12],[.35,-18],[.65,-6],[.61,-13],[.86,-4],[1,-7],[.94,0],[.82,4],[.76,2],[.65,6],[.53,6],[.39,9],[.25,8],[.07,11]];
          const points = edge.map(([dx,dy])=> f(xx*dx)+','+f(b+dy*(.48+t*1.35)));
          if (side===1) d+=' '+points.join(' ');
          else tail=' '+points.reverse().join(' ')+tail;
        }
      }
      d+=' 6,-50 8,0 -8,0 -6,-50'+tail+'Z';
      return at(x,y,`${sw*height/500} ${height/500}`,path(d,color));
    }
    function grove(x,y,size,color) {
      let d='M-122 28Q-102-17-79-14Q-62-53-23-31Q3-85 48-49Q69-55 88-17Q113-17 125 34Z';
      return at(x,y,size,path(d,color));
    }
    let near='';
    for (const side of [-1,1]) {
      const x0=side<0?w:0;
      const unit=Math.min(1,w/1140);
      const x=v=> x0+side*v*unit;
      const size=side>0?1:.78;
      const band = side===1?'#3d3159':'#352d54';
      near+=grove(x(180),838,1.25*unit,band) +
        pine(x(208),864,219*size,band,.77*unit+.23)+
        pine(x(278),865,157*size,band,.7*unit+.25)+
        pine(x(89),844,366*size,band,.7*unit+.29)+
        pine(x(60),875,444*size,'#262348',.55*unit+.29)+
        pine(x(137),884,277*size,'#211e42',.64*unit+.24);
      near+=grove(x(111),891,1.53*unit,'#1d1b3d') + grove(x(269),925,1.27*unit,'#1d1b3d');
    }
    near += ridge('M0 783 Q203 813 306 861 Q457 935 735 884 Q871 864 1118 887 Q1321 904 1600 756','url(#nt-front)');
    near += ridge('M0 849 Q101 808 272 873 Q673 1013 1067 925 Q1410 844 1600 831','#0e132e');
    // Lit windows in the last row above the viewer's hill.
    const roofline = narrow ? [0.28,.52] : [.24,.36,.54,.66];
    for (const a of roofline) {
      const x=w*a;
      const s=narrow?1.14:1.68;
      near += house(x,944+Math.sin(a*12)*11,s) + cypress(x-12,950,124,'#181733');
    }
    near += ridge('M0 811 Q284 906 541 920 Q694 935 814 918 Q925 907 1066 933 Q1302 926 1600 832 L1600 1000','#101630');
    for(let i=0;i<12;i++) {
      const x=i*w/11;
      near += grove(x,984+Math.sin(i*.68)*12,rnd(.7,1.2),'#0a0f27');
    }
    // Side framing, wild grasses, fireflies.
    for (const side of [-1,1]) {
      const m=Math.min(1,w/1080);
      const x=u => (side===-1?w:0)+side*u*m;
      const size= side===-1 ? .84 : 1;
      near+=pine(x(136),988,487*size,'#131532',.67*m+.2)+
        pine(x(217),1000,279*size,'#131532',.74*m+.24)+
        pine(x(19),983,742*size,'#0d102b',.65*m+.25)+
        pine(x(79),984,362,'#090f27',.9*m+.18)+
        pine(x(275),1034,211,'#090f27',.9*m+.18);
      let leaves='';
      for(let i=0;i<44;i++) {
        const px = rnd(0, .43*w);
        const h = (1-px/(w*.55))*rnd(24,120);
        const a = rnd(-28,28);
        leaves += path(`M${f(px)} 1000 q0 -${f(h*.79)} ${f(a)} -${f(h)} q${f(9-a)} ${f(h*.4)} 9 ${f(h)}Z`,pick(['#101332','#171738','#0a0f24','#081024']));
      }
      near += at(x(0),0,`${side} 1`,leaves);
      for (let i=0;i<(narrow?6:13);i++) {
        const px=x(rnd(24,460)), y=rnd(683,1001), r=rnd(.85,2.6);
        near += at(px,y,1,`<g ${ease('fire',rnd(4,9),rnd(1,11))}>` +
          light(0,0,r*7)+dot(0,0,r,'#ffefa5')+'</g>');
      }
    }
    frame.innerHTML = `<style>${motion}</style><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" width="${w}" height="1000" viewBox="0 0 ${w} 1000" preserveAspectRatio="none"><defs>${colors}</defs>${sky}${city}${near}</svg>` +
      (grain ? `<div style="position:absolute;inset:0;background-image:url(${grain});mix-blend-mode:soft-light"></div>` : '');
  }
  paint();
  if (typeof ResizeObserver !== 'undefined') {
    // Don't rebuild the scenery on every frame of a mobile browser bar resize.
    let timer;
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(paint,110);
    });
    observer.observe(frame);
  } else window.addEventListener('resize',paint,{passive:true});
})();
