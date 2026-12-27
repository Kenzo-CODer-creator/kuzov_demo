(()=>{
  'use strict'
  const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n))
  const sound=$('#sound')
  let audio,bus,lastBeep=0
  function tone(kind){
    if(!audio||sound.getAttribute('aria-pressed')!=='true')return
    const now=audio.currentTime
    if(now-lastBeep<.06 && kind==='tick')return
    lastBeep=now
    const burst=(start,f0,f1,len,volume,noise=false)=>{
      let src
      if(noise){
        const buf=audio.createBuffer(1,Math.ceil(len*audio.sampleRate),audio.sampleRate)
        const arr=buf.getChannelData(0)
        let l=0
        for(let i=0;i<arr.length;i++){l=.51*l+.49*(Math.random()*2-1);arr[i]=l}
        src=audio.createBufferSource();src.buffer=buf
      }else{
        src=audio.createOscillator();src.type='sine'
        src.frequency.setValueAtTime(f0,start);src.frequency.exponentialRampToValueAtTime(f1,start+len)
      }
      const g=audio.createGain()
      g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(volume,start+.003)
      g.gain.exponentialRampToValueAtTime(.0001,start+len)
      src.connect(g).connect(bus);src.start(start);src.stop(start+len+.01)
    }
    if(kind==='feed'){
      for(let i=0;i<13;i++){burst(now+i*.056,365,136,.052,.044);burst(now+i*.056,0,0,.043,.1,true)}
    }else if(kind==='tear'){
      for(let i=0;i<9;i++)burst(now+i*.013,0,0,.075,.19,true)
    }else if(kind==='glass'){burst(now,1950,1400,.086,.055);burst(now+.014,1130,960,.094,.04)}
    else if(kind==='pulse')burst(now,760,265,.117,.052)
    else {burst(now,1170,360,.052,.055);burst(now,0,0,.036,.10,true)}
  }
  sound.onclick=async()=>{
    const enabled=sound.getAttribute('aria-pressed')!=='true'
    if(enabled){
      try{
        if(!audio){
          audio=new (window.AudioContext||window.webkitAudioContext)()
          bus=audio.createGain();bus.connect(audio.destination)
        }
        await audio.resume()
      }catch{sound.title='Браузер заблокировал звук';return}
    }
    bus.gain.value=enabled?.66:0
    sound.setAttribute('aria-pressed',String(enabled))
    sound.title=enabled?'Выключить звуки':'Включить звуки'
    tone('glass')
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('button,a,select')
    if(!a||a===sound||a.closest('k-estimate'))return
    tone(a.closest('#lights,#views,#holiday,#festive')?'glass':a.closest('.point,.hot')?'pulse':'tick')
  })
  all('#nav a').forEach(el=>el.addEventListener('pointerenter',()=>tone('tick')))
  document.addEventListener('k-feed',()=>tone('feed'))
  document.addEventListener('k-tear',()=>tone('tear'))
  document.addEventListener('k-print',({target})=>{
    if(reduced)return
    for(let i=0;i<19;i++){
      const n=document.createElement('i'),a=i*2.39
      n.className='snow'; n.setAttribute('aria-hidden','true');target.append(n)
      const dx=Math.cos(a)*(108+Math.random()*81),dy=Math.sin(a)*78
      n.animate([{opacity:0},{opacity:1,offset:.12},{opacity:0,transform:'translate('+dx+'px,'+(dy+103)+'px) rotate(140deg)'}],
        {duration:640+i*21,easing:'cubic-bezier(.12,.6,.35,1)'}).onfinish=()=>n.remove()
    }
  })
  const scope=$('.scope'),xray=$('#xray')
  let px=.355,py=.64
  const lens=()=>{
    scope.style.setProperty('--cx',px*100+'%');scope.style.setProperty('--cy',py*100+'%')
  }
  lens()
  function track(e){
    if(scope.classList.contains('open'))return
    const b=scope.getBoundingClientRect()
    px=clamp((e.clientX-b.left)/b.width);py=clamp((e.clientY-b.top)/b.height)
    lens()
  }
  scope.onpointerdown=track
  scope.onpointermove=track
  scope.onkeydown=e=>{
    const delta={ArrowLeft:[-.04,0],ArrowRight:[.04,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]}[e.key]
    if(!delta)return
    e.preventDefault();px=clamp(px+delta[0]);py=clamp(py+delta[1]);lens()
  }
  xray.onclick=()=>{
    const open=scope.classList.toggle('open')
    xray.setAttribute('aria-pressed',String(open))
    xray.firstChild.textContent=open?'Вернуть панели ':'Снять панели '
    if(!reduced)scope.querySelector('.inside').animate([{opacity:.55},{opacity:1}],{duration:270})
  }
  const rail=$('#reading i')
  function scroll(){rail.style.transform='scaleY('+clamp(scrollY/(document.documentElement.scrollHeight-innerHeight))+')'}
  addEventListener('scroll',scroll,{passive:true});scroll()

  // Paint once, move the scan aperture and countertranslate its contents.
  if(!reduced){
    const c=$('#matrix'),strip=$('.scan-window'),texture=$('#matrix canvas')
    KarkasDots.matrix(texture)
    let hovering=false,frame=0,box,target=100,last=-1
    const render=()=>{
      frame=0
      if(Math.abs(target-last)<.08)return
      last=target
      strip.style.transform='translate3d('+target+'%,0,0)'
      texture.style.transform='translate3d('+(-target)+'%,0,0)'
    }
    const move=e=>{
      if(!hovering){box=c.getBoundingClientRect();hovering=true;tone('pulse')}
      target=clamp((e.clientX-box.left)/box.width-.125,-.17,.92)*100
      if(!frame)frame=requestAnimationFrame(render)
    }
    const reset=()=>{
      hovering=false;target=100
      if(!frame)frame=requestAnimationFrame(render)
    }
    c.onpointermove=move
    c.onpointerdown=move
    c.onpointercancel=c.onpointerleave=reset
    c.onpointerup=e=>{if(e.pointerType!=='mouse')reset()}
    window.addEventListener('resize',reset)
    strip.animate([{transform:'translate3d(-25%,0,0)'},{transform:'translate3d(100%,0,0)'}],{duration:1480,easing:'cubic-bezier(.44,.07,.17,1)'})
    texture.animate([{transform:'translate3d(25%,0,0)'},{transform:'translate3d(-100%,0,0)'}],{duration:1480,easing:'cubic-bezier(.44,.07,.17,1)'})
    gsap.timeline({defaults:{ease:'power4.out'}})
      .from('.studio',{duration:1.55,scale:1.19,xPercent:12,clipPath:'inset(5% 0% 5% 81%)'},0)
      .from('.head .brand, #nav,.head-actions',{duration:.85,y:-30,opacity:.08,stagger:.07,clearProps:'transform,opacity'},.01)
      .from('.kicker,h1 em,.intro p',{duration:.91,y:42,rotationX:-28,clipPath:'inset(0 0 100% 0)',stagger:.095},.09)
      .from('.actions k-glass,.gallery-controls,.down',{duration:.74,y:24,opacity:.05,stagger:.052,clearProps:'transform,opacity'},.59)
      .from('.hot',{duration:.65,scale:.1,opacity:.03,stagger:.13,ease:'back.out(1.7)',clearProps:'transform,opacity'},.95)
    const reveal=(selector,props={})=>all(selector).forEach(n=>{
      gsap.from(n,{opacity:.14,y:42,duration:.88,ease:'power3.out',...props,scrollTrigger:{trigger:n,start:'top 94%',once:true}})
    })
    reveal('section:not(#compare)>.section-top h2,.inspection h3,.questions h2',{clipPath:'inset(0 0 84% 0)'})
    reveal('section:not(#compare)>.section-top p,.paint-list,.gauge,.inspection>div:first-child,.calculator>div,.questions article')
    reveal('k-spotlight',{rotationX:7,transformPerspective:1000,stagger:.11})
    reveal('.scope,.finish-grid figure',{clipPath:'inset(12% 9% 12% 9% round 28px)',duration:1.05})
    gsap.fromTo('.finish-grid img',{scale:1.19,yPercent:-6},{scale:1.04,yPercent:1,ease:'none',scrollTrigger:{trigger:'.finish-grid',start:'top bottom',end:'bottom top',scrub:true}})
    gsap.fromTo('.scale',{xPercent:-10},{xPercent:8,ease:'none',scrollTrigger:{trigger:'.gauge',start:'top bottom',end:'bottom 40%',scrub:true}})
    gsap.fromTo('.word',{y:46,opacity:.25},{y:0,opacity:1,scrollTrigger:{trigger:'footer',start:'top 94%',end:'bottom bottom',scrub:true}})
    all('k-glass').forEach(g=>{
      const reset=()=>{g.style.translate=''}
      g.addEventListener('pointermove',e=>{
        if(e.pointerType!=='mouse')return
        const b=g.getBoundingClientRect()
        g.style.translate=((e.clientX-b.left)/b.width-.5)*12+'px '+((e.clientY-b.top)/b.height-.5)*9+'px'
      })
      g.addEventListener('pointerleave',reset)
    })
  }
})()
