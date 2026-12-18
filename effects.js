/* Hero role dissolves, fluid ink and the liquid cursor are coordinated here. */
(() => {
  const hero=document.querySelector('.hero'),stage=document.querySelector('#role-stage');
  const roles=[['SYSTEM','RESEARCHER'],['UI/UX','DESIGNER'],['MULTIMEDIA','CREATOR'],['STUDENT','LEADER']];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)');
  let enabled=motion&&!reduce.matches,index=0,timer=0,activeAnimations=[],switching=false,inView=true,epoch=0;
  let chars=[],charRects=[],letterFrame=0;
  function renderRole(){
    stage.replaceChildren();
    roles[index].forEach((line,row)=>{
      const el=document.createElement('span');el.className='role-line'+(row?' second':'');
      [...line].forEach((letter,i)=>{const span=document.createElement('span');span.className='role-char';span.textContent=letter;span.dataset.order=i+row*3;el.append(span)});
      stage.append(el);
    });chars=[...stage.querySelectorAll('.role-char')];measureLetters();
  }
  function measureLetters(){charRects=chars.map(c=>c.getBoundingClientRect());}
  function resetLetters(){chars.forEach(c=>c.style.translate='0px 0px')}
  function animateLetters(enter){
    activeAnimations=chars.map((c,i)=>{
      const drift=(i%2?1:-1)*(12+i%4*5),delay=Number(c.dataset.order)*24;
      const clear={opacity:1,filter:'blur(0px)',transform:'translate3d(0,0,0) scale(1)'};
      const dissolved={opacity:0,filter:'blur(17px)',transform:`translate3d(${drift}px,${enter?24:-28}px,0) scale(${enter?1.06:.98})`};
      return c.animate(enter?[dissolved,clear]:[clear,dissolved],{duration:enter?1000:650,delay,easing:enter?'cubic-bezier(.16,.8,.25,1)':'cubic-bezier(.55,0,.8,.4)',fill:'both'});
    });return Promise.all(activeAnimations.map(a=>a.finished.catch(()=>{})));
  }
  function schedule(){clearTimeout(timer);if(enabled&&inView&&!document.hidden)timer=setTimeout(nextRole,3300)}
  async function nextRole(){
    if(!enabled||switching||document.hidden||!inView)return;
    const token=epoch;switching=true;resetLetters();await animateLetters(false);
    if(token!==epoch)return;if(!enabled){switching=false;return;}
    activeAnimations.forEach(a=>a.cancel());index=(index+1)%roles.length;renderRole();
    seedInk(.28+index*.15,.43,.55);
    await animateLetters(true);if(token!==epoch)return;activeAnimations.forEach(a=>a.cancel());activeAnimations=[];switching=false;measureLetters();schedule();
  }
  function stopRole(){epoch++;clearTimeout(timer);activeAnimations.forEach(a=>a.cancel());activeAnimations=[];switching=false;resetLetters();}
  renderRole();
  // Fixed background reaches behind the header, matching the reference's ink tray.
  const canvas=document.querySelector('#ink'),ctx=canvas.getContext('2d',{alpha:true});
  const low=document.createElement('canvas'),lowctx=low.getContext('2d',{alpha:true});
  let flow,pixels,vw=0,vh=0,lastFrame=0,time=0,idleAt=0,heroVisible=true;
  function seedInk(x,y,strength=1){if(!flow)return;flow.splat(x,y,1.2,-.5,strength,3);flow.splat(x+.025,y+.04,-.8,.7,strength*.75,2.6)}
  function resize(){
    vw=innerWidth;vh=innerHeight;
    const ratio=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(vw*ratio);canvas.height=Math.round(vh*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);
    const scale=Math.min(210/vw,160/vh);const w=Math.max(70,Math.round(vw*scale)),h=Math.max(70,Math.round(vh*scale));
    flow=new InkFlow(w,h);low.width=w;low.height=h;pixels=lowctx.createImageData(w,h);
    seedInk(.62,.26,.9);seedInk(.78,.64,1);seedInk(.35,.72,.7);
    for(let i=0;i<12;i++)flow.step(.8);paint();measureLetters();
  }
  function paint(){
    if(!ctx||!flow)return;
    const dark=document.body.classList.contains('dark'),data=pixels.data;
    for(let i=0;i<flow.size;i++){
      const d=flow.dye[i],a=1-Math.exp(-d*1.4),o=i*4;
      if(dark){data[o]=193+Math.min(50,d*18);data[o+1]=164+Math.min(45,d*15);data[o+2]=102+Math.min(50,d*20);}
      else {const fade=Math.max(0,1-d*.8);data[o]=20+fade*45;data[o+1]=23+fade*49;data[o+2]=30+fade*65;}
      data[o+3]=Math.min(240,a*245);
    }
    lowctx.putImageData(pixels,0,0);ctx.clearRect(0,0,vw,vh);ctx.imageSmoothingEnabled=true;ctx.filter='blur(3px)';ctx.drawImage(low,0,0,vw,vh);ctx.filter='none';
  }
  const cursor=document.querySelector('#liquid-cursor'),circles=[...cursor.querySelectorAll('circle')];
  let pointer={x:-100,y:-100},previous=null,cursorVisible=false,hovering=false,pressed=false;
  const tails=circles.map(()=>({x:-100,y:-100}));
  function hideCursor(){cursorVisible=false;cursor.classList.remove('visible');document.documentElement.classList.remove('liquid-cursor-active');previous=null;resetLetters()}
  function onPointer(e){
    if(e.pointerType==='touch'||!fine.matches||!enabled)return;if(document.querySelector('dialog[open]')){hideCursor();return;}
    if(!cursorVisible){tails.forEach(p=>{p.x=e.clientX;p.y=e.clientY});cursorVisible=true;cursor.classList.add('visible');document.documentElement.classList.add('liquid-cursor-active')}
    pointer.x=e.clientX;pointer.y=e.clientY;hovering=!!e.target.closest('a,button,[role="button"],input,textarea');
    if(heroVisible&&flow){
      if(previous){const dx=(e.clientX-previous.x)/vw*flow.width,dy=(e.clientY-previous.y)/vh*flow.height;const speed=Math.hypot(dx,dy);if(speed>.03)flow.splat(e.clientX/vw,e.clientY/vh,Math.max(-5,Math.min(5,dx*1.8)),Math.max(-5,Math.min(5,dy*1.8)),Math.min(.65,speed*.09),1.9);}
      previous={x:e.clientX,y:e.clientY};
    }
    if(!switching&&!letterFrame){letterFrame=requestAnimationFrame(()=>{chars.forEach((c,i)=>{const r=charRects[i];if(!r)return;const dx=r.left+r.width/2-pointer.x,dy=r.top+r.height/2-pointer.y,dist=Math.hypot(dx,dy),strength=Math.max(0,1-dist/160);c.style.translate=`${dx/(dist||1)*strength*15}px ${dy/(dist||1)*strength*20}px`});letterFrame=0})}
  }
  function drawCursor(){
    if(!cursorVisible)return;
    tails.forEach((p,i)=>{const target=i?tails[i-1]:pointer,factor=i?.34:.7;p.x+=(target.x-p.x)*factor;p.y+=(target.y-p.y)*factor;const r=i?Math.max(2,8-i*.85):pressed?12:hovering?14:8;circles[i].setAttribute('cx',p.x.toFixed(2));circles[i].setAttribute('cy',p.y.toFixed(2));circles[i].setAttribute('r',r)});
  }
  function tick(now){
    if(enabled&&!document.hidden){
      drawCursor();
      if(heroVisible&&now-lastFrame>32){
        const dt=Math.min(1.6,(now-lastFrame)/33.33)||1;lastFrame=now;time+=.012;
        if(now-idleAt>380){idleAt=now;const x=.5+.29*Math.sin(time*.8),y=.5+.24*Math.sin(time*1.13+1.4);flow.splat(x,y,Math.cos(time*.8)*.45,Math.cos(time*1.13+1.4)*.35,.12,2.4)}
        flow.step(dt);paint();
      }
    }requestAnimationFrame(tick);
  }
  function updateMotion(){
    enabled=motion&&!reduce.matches;
    if(!enabled){stopRole();hideCursor();}
    else {measureLetters();lastFrame=performance.now();schedule();}
    document.querySelector('.role-static-list').hidden=enabled;
  }
  document.addEventListener('portfolio:motion',updateMotion);
  document.addEventListener('pointermove',onPointer,{passive:true});
  document.addEventListener('pointerdown',e=>{pressed=true;if(enabled&&heroVisible&&e.target.closest('.hero')&&!e.target.closest('a,button')){seedInk(e.clientX/vw,e.clientY/vh,2);paint()}});
  document.addEventListener('pointerup',()=>pressed=false);document.addEventListener('pointercancel',()=>{pressed=false;hideCursor()});
  document.documentElement.addEventListener('pointerleave',hideCursor);window.addEventListener('blur',hideCursor);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopRole();hideCursor()}else{renderRole();schedule();lastFrame=performance.now()}});
  fine.addEventListener('change',()=>{if(!fine.matches)hideCursor()});reduce.addEventListener('change',updateMotion);
  let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(resize,120)});
  window.addEventListener('scroll',()=>{measureLetters();previous=null},{passive:true});
  new MutationObserver(paint).observe(document.body,{attributes:true,attributeFilter:['class']});
  new IntersectionObserver(entries=>{inView=heroVisible=entries[0].isIntersecting;canvas.classList.toggle('out-of-view',!heroVisible);if(inView){measureLetters();schedule()}else{clearTimeout(timer);previous=null}},{threshold:0}).observe(hero);
  resize();updateMotion();requestAnimationFrame(tick);
  if(enabled){const token=epoch;switching=true;animateLetters(true).then(()=>{if(token!==epoch)return;activeAnimations.forEach(a=>a.cancel());activeAnimations=[];switching=false;schedule()})}
})();
