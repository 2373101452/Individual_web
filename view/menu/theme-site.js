(function(){
 'use strict';
 var assetBase='assets/totoro/';

 const weatherScenes = {
   sun: ['025', '森林树洞里熟睡的龙猫与小梅', '晴日 · 草木与微风'],
   rain: ['030', '雨伞下的龙猫', '雨夜 · 听雨落在伞上'],
   night: ['035', '姐妹与龙猫在月夜种树', '月色 · 种一颗小小愿望']
 };
 const weatherButtons = document.querySelectorAll('.weather-switch button');
 const cover = document.querySelector('.hero-image');
 weatherButtons.forEach(button => {
   button.addEventListener('click', () => {
     const mode = button.dataset.weather;
     const [frame, description, label] = weatherScenes[mode];
     cover.src = assetBase + 'totoro' + frame + '.jpg';
     cover.alt = description;
     document.body.dataset.weather = mode;
     document.getElementById('atmosphere').textContent = label;
     weatherButtons.forEach(option => {
       option.classList.toggle('active', option === button);
       option.setAttribute('aria-pressed', String(option === button));
     });
   });
 });
 var dialog=document.getElementById('postcard-dialog');
 document.querySelectorAll('.scene').forEach(function(card){card.addEventListener('click',function(){var image=document.getElementById('postcard-image');image.src=card.querySelector('img').src;image.alt=card.querySelector('img').alt;document.getElementById('postcard-title').textContent=card.dataset.title;document.getElementById('postcard-caption').textContent=card.dataset.caption;dialog.showModal();});});
 dialog.querySelector('.dialog-close').addEventListener('click',function(){dialog.close();});dialog.addEventListener('click',function(event){if(event.target===dialog){var bounds=dialog.getBoundingClientRect();if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)dialog.close();}});
 var stops=[{image:'001',title:'乡间旧屋',copy:'推开木门，把夏天搬进家里。先向屋檐和庭院打个招呼，再听听角落里有没有小精灵的脚步。'},{image:'025',title:'大樟树',copy:'沿着树根走进绿荫，把步子放轻一点。毛茸茸的邻居正在午睡，树叶替它遮着阳光。'},{image:'030',title:'雨夜车站',copy:'一把伞，两位安静等候的邻居。雨滴落下的声音，也能成为今晚最有趣的小事。'},{image:'045',title:'风的方向',copy:'坐进温暖明亮的车厢，跟着猫巴士越过田野。车窗外的风景，正把思念带往远方。'}];
 const stationFrame = document.querySelector('.station-frame');
 let photoRequest = 0;
 async function showPhoto(stop) {
   const request = ++photoRequest;
   const next = new Image();
   next.src = assetBase + 'totoro' + stop.image + '.jpg';
   next.alt = stop.title + '的电影画面';
   try { await next.decode(); } catch { return; }
   if (request !== photoRequest) return;
   stationFrame.append(next);
   const fade = next.animate([{opacity:0},{opacity:1}], {
     duration:matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1050,
     easing:'ease-in-out'
   });
   fade.onfinish = () => {
     if (request === photoRequest) stationFrame.replaceChildren(next);
   };
 }
 const tracks = Array.from(document.querySelectorAll('.route-travel'));
 const stations = Array.from(document.querySelectorAll('.station'));
 const toggle = document.querySelector('.route-toggle');
 const bus = document.querySelector('.route-bus');
 const miniature = document.querySelector('.catbus svg').cloneNode(true);
 miniature.querySelectorAll('[id]').forEach(el => {
   const old = el.id;
   el.id = 'map-' + old;
   miniature.querySelectorAll('[fill]').forEach(shape => {
     if (shape.getAttribute('fill') === 'url(#'+old+')') shape.setAttribute('fill','url(#map-'+old+')');
   });
 });
 bus.appendChild(miniature);
 const lengths = tracks.map(path => path.getTotalLength());
 let station = 0, elapsed = 0, previous = null, frame = 0, inView = false;
 let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
 const dwell = 3100, travel = 3900;
 let direction = 1;
 function drawRoute() {
   const index = direction === 1 ? station : station - 1;
   const fraction = Math.max(0,Math.min(1,(elapsed-dwell)/travel));
   const eased = fraction * fraction * (3 - 2 * fraction);
   const progress = direction === 1 ? eased : 1 - eased;
   tracks.forEach((path,i) => path.style.strokeDashoffset = String(i<index ? 0 : i===index ? 1-progress : 1));
   const point = tracks[index].getPointAtLength(lengths[index]*progress);
   bus.style.left = point.x/5+'%';
   bus.style.top = point.y/3.4+'%';
 }
 function selectStation(index) {
   station=index; elapsed=0; previous=null;
   if(index===0) direction=1;
   if(index===stops.length-1) direction=-1;
   miniature.style.transform = direction === 1 ? '' : 'scaleX(-1)';
   stations.forEach((button,i)=>{
     button.classList.toggle('active',i===index);
     button.setAttribute('aria-pressed',String(i===index));
   });
   const stop = stops[index];
   showPhoto(stop);
   document.getElementById('station-number').textContent='STOP 0'+(index+1);
   document.getElementById('station-title').textContent=stop.title;
   document.getElementById('station-copy').textContent=stop.copy;
   drawRoute();
 }
 stations.forEach((button,i) => button.addEventListener('click',()=>selectStation(i)));
 function step(time) {
   if(previous!==null) elapsed += Math.min(time-previous,150);
   previous=time;
   if(elapsed>=dwell+travel) selectStation(station+direction);
   drawRoute(); frame=requestAnimationFrame(step);
 }
 function sync() {
   cancelAnimationFrame(frame); previous=null;
   toggle.textContent = playing ? '暂停轮播' : '继续轮播';
   if(playing && inView && !document.hidden) frame=requestAnimationFrame(step);
 }
 toggle.onclick=()=>{playing=!playing;sync();};
 new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync();}).observe(document.querySelector('.route-map'));
 document.addEventListener('visibilitychange',sync);
 selectStation(0); sync();
 var bar=document.querySelector('.reading-progress'),value=document.getElementById('progress-value'),pending=false,scrollTimer;
 function update(){var max=document.documentElement.scrollHeight-innerHeight,p=max>0?Math.min(100,Math.max(0,scrollY/max*100)):100;bar.style.setProperty('--progress',p+'%');bar.setAttribute('aria-valuenow',Math.round(p));value.textContent=Math.round(p)+'%';pending=false;}
 addEventListener('scroll',function(){bar.classList.add('is-scrolling');clearTimeout(scrollTimer);scrollTimer=setTimeout(function(){bar.classList.remove('is-scrolling');},160);if(!pending){pending=true;requestAnimationFrame(update);}},{passive:true});addEventListener('resize',update);addEventListener('load',update);update();
})();

/* 灰尘小精灵光标与点击反馈。 */
(function(){
 var sprite='<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><path fill="#252b29" d="M16 1l2 4 4-3 1 5 5-1-1 5 4 2-4 3 4 3-5 2 1 5-5-1-2 5-3-3-3 4-2-5-5 2 1-5-5-1 3-4-4-3 5-2-2-5 5 1 1-5 4 3z"/><ellipse cx="12" cy="14" rx="4" ry="5" fill="white"/><ellipse cx="21" cy="14" rx="4" ry="5" fill="white"/><circle cx="13" cy="15" r="2"/><circle cx="20" cy="15" r="2"/></svg>';
 var style=document.createElement('style');style.textContent='@media(hover:hover) and (pointer:fine){html,body,body *{cursor:url("data:image/svg+xml,'+encodeURIComponent(sprite)+'") 16 16,auto!important}}';document.head.appendChild(style);
 var reduced=matchMedia('(prefers-reduced-motion: reduce)'),last=0;
 document.addEventListener('pointerdown',function(event){
  if(event.button!==0||event.isPrimary===false||Date.now()-last<90)return;last=Date.now();
  var host=document.querySelector('dialog[open]')||document.body;
  var ring=document.createElement('span');ring.className='soot-click-ring';ring.setAttribute('aria-hidden','true');ring.style.left=event.clientX+'px';ring.style.top=event.clientY+'px';host.appendChild(ring);setTimeout(function(){ring.remove();},650);
  if(reduced.matches)return;
  for(var i=0;i<7;i++){
   var particle=document.createElement('span');particle.className='soot-click-particle '+(i%2?'soot-star':'soot-friend');particle.setAttribute('aria-hidden','true');particle.innerHTML=i%2?'✦':sprite;particle.style.left=event.clientX+'px';particle.style.top=event.clientY+'px';var angle=Math.PI*2*i/7;particle.style.setProperty('--sx',Math.cos(angle)*(28+Math.random()*30)+'px');particle.style.setProperty('--sy',(Math.sin(angle)*38-30)+'px');particle.style.setProperty('--spin',(Math.random()*80-40)+'deg');host.appendChild(particle);setTimeout(function(p){p.remove();},850,particle);
  }
 },{passive:true});
})();


(function initRainPavilion() {
  const get = id => document.getElementById(id);
  const stage = get('rain-stage'), canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d'), position = get('umbrella-position');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const keys = Array.from(document.querySelectorAll('[data-note]'));
  const pitches = [523.25, 587.33, 659.25, 783.99, 880];
  let audio, wet = false, phrase = [], playback = [], drops = [], ripples = [];
  let width, height, visible = false, frame = 0, last = 0;

  function unlock() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    audio ||= new Context();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  }
  function tone(frequency, duration, gain, type) {
    if (!audio || audio.state !== 'running') return;
    const t = audio.currentTime, osc = audio.createOscillator(), env = audio.createGain();
    osc.type = type; osc.frequency.value = frequency;
    env.gain.setValueAtTime(.0001,t);
    env.gain.exponentialRampToValueAtTime(gain,t+.015);
    env.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(env).connect(audio.destination); osc.start(t); osc.stop(t+duration);
    osc.onended = () => {osc.disconnect(); env.disconnect();};
  }
  function stopReplay() { playback.forEach(clearTimeout); playback = []; }
  function play(index, record) {
    unlock(); tone(pitches[index], .48, .13, 'sine');
    keys[index].classList.add('sounding');
    setTimeout(() => keys[index].classList.remove('sounding'),180);
    if (!record) return;
    stopReplay(); phrase.push({index,time:performance.now()}); phrase = phrase.slice(-16);
    get('notes').textContent = phrase.map(n => keys[n.index].textContent).join(' · ');
    get('clear-phrase').disabled = get('replay').disabled = false;
  }
  keys.forEach((key,i) => key.onclick = () => play(i,true));
  document.addEventListener('keydown', e => {
    if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('dialog[open]') &&
        !e.target.matches('input,select,textarea') && /^[1-5]$/.test(e.key)) play(Number(e.key)-1,true);
  });
  get('replay').onclick = () => {
    stopReplay(); unlock(); let delay=0;
    phrase.forEach((note,i) => {
      if(i) delay += Math.min(1600,note.time-phrase[i-1].time);
      playback.push(setTimeout(() => play(note.index,false),delay));
    });
  };
  get('clear-phrase').onclick = () => {
    stopReplay(); phrase=[]; get('notes').textContent='还没有旋律';
    get('replay').disabled=get('clear-phrase').disabled=true;
  };
  get('grove-sound').onclick = e => {
    unlock(); wet=!wet; e.currentTarget.textContent='雨声：'+(wet?'开':'关');
    e.currentTarget.setAttribute('aria-pressed',String(wet));
  };
  function paint(dt) {
    const x=width*position.value/100, y=height*.74, radius=Math.min(65,width*.13);
    ctx.clearRect(0,0,width,height);
    ctx.lineWidth=1.3;ctx.strokeStyle='rgba(202,235,239,.65)';
    for(const d of drops){
      const before=d.y;d.y+=dt*d.speed;
      const offset=(d.x-x)/radius;
      const roof=y-32*Math.sqrt(Math.max(0,1-offset*offset));
      if(Math.abs(offset)<1 && before<roof && d.y>=roof){
        ripples.push({x:d.x,y:roof,age:0}); d.y=-15; d.x=Math.random()*width;
        if(wet) tone(350+Math.abs(offset)*480,.085,.04,'triangle');
      }
      if(d.y>height){d.y=-15;d.x=Math.random()*width;}
      ctx.beginPath();ctx.moveTo(d.x,d.y);ctx.lineTo(d.x+1,d.y+8);ctx.stroke();
    }
    ctx.save();
    ctx.translate(x,y);
    ctx.beginPath();ctx.moveTo(0,-15);ctx.quadraticCurveTo(-8,12,9,45);
    ctx.strokeStyle='#7f9c54';ctx.lineWidth=4;ctx.stroke();
    ctx.scale(radius/65,1);
    const leaf=ctx.createRadialGradient(-15,-25,1,0,-12,75);
    leaf.addColorStop(0,'#bad384');leaf.addColorStop(.48,'#70a466');leaf.addColorStop(1,'#366855');
    ctx.beginPath();ctx.moveTo(-65,0);
    ctx.bezierCurveTo(-63,-17,-38,-36,-14,-32);ctx.bezierCurveTo(10,-38,46,-27,63,-6);
    ctx.quadraticCurveTo(73,3,47,1);ctx.quadraticCurveTo(32,10,17,5);
    ctx.lineTo(1,-12);ctx.lineTo(9,7);ctx.quadraticCurveTo(-14,13,-31,5);
    ctx.quadraticCurveTo(-53,9,-65,0);ctx.fillStyle=leaf;ctx.fill();
    ctx.strokeStyle='#d5eabd99';ctx.lineWidth=1;
    for(const [vx,vy] of [[-57,-2],[-43,-17],[-22,-27],[3,-30],[30,-22],[55,-8],[39,1],[-24,4]]){
      ctx.beginPath();ctx.moveTo(1,-12);ctx.quadraticCurveTo(vx*.45,vy*.6-6,vx,vy);ctx.stroke();
    }
    ctx.fillStyle='#e3f3de';ctx.beginPath();ctx.ellipse(-22,-18,3,1.8,0,0,2*Math.PI);ctx.fill();
    ctx.restore();
    ctx.strokeStyle='#d5e6df'; ctx.lineWidth=1;
    ripples=ripples.filter(r=>r.age<.32);
    for(const r of ripples){r.age+=dt;ctx.beginPath();ctx.ellipse(r.x,r.y,1+r.age*32,1+r.age*9,0,0,2*Math.PI);ctx.stroke();}
  }
  function tick(t){paint(Math.min(.04,(t-last)/1000));last=t;frame=requestAnimationFrame(tick);}
  function refresh(){cancelAnimationFrame(frame);paint(0);if(visible&&!document.hidden&&!motion.matches){last=performance.now();frame=requestAnimationFrame(tick);}}
  function resize(){width=stage.clientWidth;height=stage.clientHeight;const scale=Math.min(devicePixelRatio,2);
    canvas.width=width*scale;canvas.height=height*scale;ctx.setTransform(scale,0,0,scale,0,0);
    drops=Array.from({length:Math.ceil(width/12)},()=>({x:Math.random()*width,y:Math.random()*height,speed:130+Math.random()*170}));refresh();}
  function move(e){const box=stage.getBoundingClientRect();position.value=Math.max(8,Math.min(92,(e.clientX-box.left)/box.width*100));paint(0);}
  stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);move(e);};
  stage.onpointermove=e=>{if(stage.hasPointerCapture(e.pointerId))move(e);};
  position.oninput=()=>paint(0);
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();}).observe(stage);
  document.addEventListener('visibilitychange',refresh);motion.addEventListener('change',refresh);resize();
})();
