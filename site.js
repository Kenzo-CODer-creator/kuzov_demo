(() => {
  'use strict'
  const $ = (s, root = document) => root.querySelector(s)
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s))
  const cfg = window.SITE_CONFIG
  const get = new URLSearchParams(location.search)
  const brand = get.get('brand')?.trim().slice(0,30) || cfg.brand
  const city = get.get('city')?.trim().slice(0,35) || cfg.city
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const icon = id => '<svg class="ic" aria-hidden="true"><use href="#'+id+'"/></svg>'
  const rub = bounds => bounds.map(n=>n.toLocaleString('ru-RU')).join('–')+' ₽'
  const clamp = (n,l=0,h=1) => Math.min(h,Math.max(l,n))
  const two = n => String(n).padStart(2,'0')
  const jobs = cfg.services.flatMap(s=>s.jobs)
  const getJob = key => jobs.find(j=>j[0]===key)
  const getPart = key => cfg.parts.find(p=>p[0]===key)
  document.title = brand+' — Кузовной ремонт после ДТП'+(city?' · '+city:'')
  $$('[data-brand]').forEach(n=>n.textContent=brand)
  $$('[data-city]').forEach(n=>n.textContent=city?' · '+city:'')
  $('#year').textContent = new Date().getFullYear()

  let smooth
  if (!reduce && window.Lenis && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger)
    ScrollTrigger.config({ignoreMobileResize:true})
    if (matchMedia('(pointer:fine)').matches) {
      smooth = new Lenis({duration:.87, smoothWheel:true, syncTouch:false, autoRaf:false})
      smooth.on('scroll',ScrollTrigger.update)
      gsap.ticker.add(t=>smooth.raf(t*1000))
    }
  }
  const header = $('#header')
  const nav = $('#nav')
  const bar = $('#glide')
  const burger = $('#burger')
  const menu = open => {
    burger.setAttribute('aria-expanded',String(open))
    header.classList.toggle('open',open)
  }
  burger.onclick = () => menu(!header.classList.contains('open'))
  document.addEventListener('click',e=>{
    if (!header.contains(e.target)) menu(false)
    if (!e.target.closest('.hot,.tip')) hideTip()
  })
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape') { menu(false); hideTip() }
  })
  const glide = a => {
    bar.style.opacity = a ? 1:0
    if (!a) return
    bar.style.width = a.offsetWidth+'px'
    bar.style.transform = 'translateX('+a.offsetLeft+'px)'
  }
  const links = Array.from(nav.querySelectorAll('a')).sort((a,b)=>document.querySelector(a.hash).offsetTop-document.querySelector(b.hash).offsetTop)
  links.forEach(a=>a.onpointerenter=()=>glide(a))
  nav.onpointerleave = () => glide($('.active',nav))
  let active
  function navigate() {
    header.classList.toggle('scrolled',scrollY>45)
    const link = links.findLast(a=>$(a.hash).getBoundingClientRect().top<=innerHeight*.38)
    const current = $('#estimate').getBoundingClientRect().top < innerHeight*.38 && link?.hash==='#compare' ? null:link
    if (current!==active) {
      active?.classList.remove('active')
      current?.classList.add('active')
      active=current
      if (!nav.matches(':hover')) glide(active)
    }
  }
  window.addEventListener('scroll',navigate,{passive:true})
  const go = target => {
    const node=$(target)
    const offset = ['#process','#services','#compare','#estimate','#faq'].includes(target)?0:-(header.offsetHeight+12)
    const pos = Math.max(0,node.getBoundingClientRect().top+scrollY+offset)
    if (smooth) smooth.scrollTo(pos,{duration:1.04})
    else window.scrollTo({top:pos,behavior:reduce?'instant':'smooth'})
  }
  $$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
    if (e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    menu(false)
    go(a.hash)
    if (location.hash!==a.hash) history.pushState(null,'',a.hash)
  }))

  // Three stills share the same camera. The two labels lead to the relevant estimate.
  const stage = $('.studio'), tip = $('.tip')
  let slide=0
  function hideTip(){
    tip.hidden=true
    $$('.hot').forEach(b=>b.setAttribute('aria-expanded','false'))
  }
  function changeSlide(direction){
    slide=(slide+direction+cfg.gallery.length)%cfg.gallery.length
    hideTip()
    stage.dataset.slide=slide
    stage.dispatchEvent(new Event("slidechange"))
    $$('.shot-image').forEach((img,n)=>{
      img.classList.toggle('current',n===slide)
      img.setAttribute('aria-hidden',String(n!==slide))
    })
    $('#caption').textContent=cfg.gallery[slide]
    $('#index').textContent=two(slide+1)
    $('.gallery-index').style.setProperty('--progress',((slide+1)/cfg.gallery.length)*100+'%')
  }
  $('.next').onclick=()=>changeSlide(1)
  $('.prev').onclick=()=>changeSlide(-1)
  const hero=$('.hero')
  let start
  hero.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true})
  hero.addEventListener('touchend',e=>{
    if (!start || e.target.closest("button,a,#matrix")) return
    const end=e.changedTouches[0], dx=end.pageX-start.pageX
    if (Math.abs(dx)>55 && Math.abs(dx)>2*Math.abs(end.pageY-start.pageY)) changeSlide(dx<0?1:-1)
    start=null
  },{passive:true})
  $$('.hot').forEach(button=>button.onclick=()=>{
    const opened=button.getAttribute('aria-expanded')==='true'
    hideTip()
    if (opened) return
    button.setAttribute('aria-expanded','true')
    const [key,name,,,job]=getPart(button.dataset.part)
    $('b',tip).textContent=name
    $('p',tip).textContent=getJob(job)[1]+' · '+rub(getJob(job)[3])
    $('.tipcalc').onclick=()=>{
      if (!selected.has(key)) select(key,job)
      hideTip()
      go('#estimate')
    }
    const box=button.getBoundingClientRect()
    tip.hidden=false
    tip.style.left=clamp(box.left-tip.offsetWidth/2+18,10,hero.clientWidth-tip.offsetWidth-10)+'px'
    tip.style.top=Math.max(80,box.top-hero.getBoundingClientRect().top-tip.offsetHeight-14)+'px'
  })
  $('.tip .x').onclick=hideTip

  const selected=new Map()
  window.estimateSelection=()=>Array.from(selected.entries())
  cfg.services.forEach(({title,part,description,jobs},i)=>{
    const card=document.createElement('k-spotlight')
    card.innerHTML='<div class="model-head"><h3>'+title+'</h3><span>/ '+two(i+1)+'</span></div><p>'+description+
      '</p><k-bay><k-particles part="'+part+'"></k-particles></k-bay><k-stack aria-label="'+title+'">'+
      jobs.map(([key,label,copy],n)=>'<button value="'+key+'"><b>'+two(n+1)+'　'+label+'</b><span>'+copy+'</span></button>').join('')+
      '</k-stack><div class="service-action"><output></output><k-glass><button>В смету '+icon('diagonal')+'</button></k-glass></div>'
    $('#packages').append(card)
    let picked=jobs[0]
    const display = () => {
      $('output',card).textContent=rub(picked[3])
      $('.service-action button',card).setAttribute('aria-label','В смету — '+picked[1])
    }
    display()
    card.addEventListener('k-select',e=>{picked=getJob(e.detail.value);display()})
    $('.service-action button',card).onclick=()=>{
      select('service-'+picked[0],picked[0])
      go('#estimate')
    }
    const scan = mode=>$('k-particles',card).setAttribute('mode',mode)
    card.onpointerenter=()=>scan('scan')
    card.onpointerleave=()=>scan('idle')
    card.onfocusin=()=>scan('scan')
    card.onfocusout=()=>scan('idle')
  })

  function accordion(root,rows,exclusive=false){
    rows.forEach(([label,copy],i)=>{
      const item=document.createElement(exclusive?'div':'article')
      const id=(exclusive?'step-':'faq-')+i
      item.innerHTML='<button aria-controls="'+id+'" aria-expanded="false">'+(exclusive?'<small>'+two(i+1)+'</small>':'')+label+icon('plus')+
         '</button><p hidden id="'+id+'">'+copy+'</p>'
      root.append(item)
      const toggle = state=>{
        $('button',item).setAttribute('aria-expanded',state)
        $('p',item).hidden=!state
      }
      $('button',item).onclick=()=>{
        if (exclusive) {
          $$('button',root).forEach(n=>n.setAttribute('aria-expanded','false'))
          $$('p',root).forEach(n=>n.hidden=true)
          const image=$('.panel-photo')
          const old=image.style.backgroundPosition||'0% 0%'
          image.style.backgroundPosition=(i%2*100)+'% '+(i>1?100:0)+'%'
          image.setAttribute('aria-label',label+' — крыло Ferrari')
          if(!reduce && old!==image.style.backgroundPosition){
            const veil=document.createElement('i')
            veil.style.backgroundPosition=old;image.append(veil)
            veil.animate([{opacity:1},{opacity:0}],{duration:390,easing:'ease-in-out'}).onfinish=()=>veil.remove()
          }
          toggle(true)
        } else toggle($('p',item).hidden)
        ScrollTrigger.refresh()
      }
      if (exclusive && !i) toggle(true)
    })
  }
  accordion($('.paint-list'),cfg.paint,true)
  accordion($('#answers'),cfg.faq)
  const compare=$('.compare'),slider=$('input',compare)
  let manual=false,lastPos=-1
  const hint=$('#compareHint')
  const askManual=()=>{
    manual=true;hint.textContent='Двигайте границу или выберите деталь'
  }
  function changeSplit(v){
    v=Math.round(v)
    if(v===lastPos)return
    lastPos=v
    slider.value=clamp(v,0,100)
    slider.setAttribute('aria-valuetext',slider.value+'% до ремонта')
    const pos=Number(slider.value),split=pos>0 && pos<100
    $('#mode').textContent=split?'Сравнение':pos?'После удара':'После ремонта'
    $$('#views button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.pos)===(split?50:pos))))
    $('.tag.start',compare).hidden=pos<32
    $('.tag.end',compare).hidden=pos>65
    compare.classList.toggle('whole',!split)
    compare.style.setProperty('--split',slider.value+'%')
  }
  slider.oninput=()=>{askManual();changeSplit(slider.value)}
  $$('#views button').forEach(b=>b.onclick=()=>{askManual();changeSplit(Number(b.dataset.pos))})
  $$('#lights button').forEach((b,n,buttons)=>b.onclick=()=>{
    buttons.forEach(el=>el.setAttribute('aria-pressed',String(el===b)))
    compare.classList.toggle('day',n===1)
  })
  changeSplit(reduce?50:100)
  const details=$$('#detail button')
  function alignDetail(button){
    const [x,y,zoom]=button.dataset.focus.split(' ').map(Number)
    const photo=$('.side img',compare),w=photo.offsetWidth,h=photo.offsetHeight
    const fit=Math.min(w/1600,h/900)
    const moveX=(50-x)*16*fit*zoom,moveY=(50-y)*9*fit*zoom
    for(const el of $$('.side img',compare)){
      el.style.transform='translate3d('+moveX+'px,'+moveY+'px,0) scale('+zoom+')'
    }
  }
  function focusDetail(button){
    askManual()
    details.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
    alignDetail(button)
    if(button!==details[0])changeSplit(50)
  }
  new ResizeObserver(()=>{
    const active=details.find(b=>b.getAttribute('aria-pressed')==='true')
    if(active && active!==details[0])alignDetail(active)
  }).observe(compare)
  details.forEach(b=>b.onclick=()=>focusDetail(b))
  const progress=$('.compare-progress i')
  function autoSplit(p){
    progress.style.transform='scaleX('+p+')'
    if(manual)return
    const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
    const pos=100*(1-ease((p-.04)/.46))+50*ease((p-.56)/.18)
    changeSplit(pos)
    const text=p<.5?'Листайте, чтобы увидеть результат':p<.74?'Кузов после ремонта':'Двигайте границу или выберите деталь'
    if(hint.textContent!==text)hint.textContent=text
  }
  function restartCompare(p){
    if(manual)focusDetail(details[0])
    manual=false;autoSplit(p)
  }
  const printer=$('k-estimate')
  const subtotal=$('#subtotal')
  subtotal.onclick=()=>go('#bill')
  const choices=$('#choices')
  function order() {
    const items=[]
    let low=0,high=0
    for (const [part,job] of selected) {
      const [,label,,cost,days]=getJob(job)
      const name=getPart(part)?.[1]
      const breakdown=job==='repair'?['dent','paint'].map(k=>({name:getJob(k)[1],cost:getJob(k)[3]})):null
      items.push({breakdown,name:name?name+' · '+label:label,cost,days})
      low=Math.max(low,days[0])
      high+=days[1]
    }
    printer.order={brand,items,days:items.length?[low,high]:null,title:city||'Смета ремонта',note:'Без стоимости запчастей. Уточняется после осмотра.'}
    $('#note').textContent=items.length?'Срок зависит от того, какие работы можно выполнить одновременно.':'Выберите деталь или добавьте услугу, чтобы увидеть расчёт.'
    $('#count').hidden=!items.length
    $('#count').textContent=items.length
    $('#partSum').textContent=cfg.parts.filter(p=>selected.has(p[0])).length
    subtotal.hidden=!items.length
    $('#copyQuote').hidden=!items.length
    if(items.length) subtotal.textContent='К смете · '+rub(printer.summary.total)+' ↓'
    $('#clear').disabled=!items.length
    $$('.point').forEach(b=>b.setAttribute('aria-pressed',String(selected.has(b.dataset.key))))
    ScrollTrigger.refresh()
  }
  function update(){
    choices.replaceChildren()
    if (!selected.size) choices.innerHTML='<p class="empty">Нажмите «+» на повреждённой детали, затем выберите, что нужно сделать.</p>'
    for(const [key,job] of selected) {
      const row=document.createElement('div')
      row.className='choice'
      const name=getPart(key)?.[1],label=name||getJob(job)[1]
      row.innerHTML='<div><strong>'+label+'</strong><button aria-label="Убрать из сметы — '+label+'">'+icon('close')+'</button></div><small></small>'
      const sub=$('small',row)
      sub.textContent=rub(getJob(job)[3])
      if (name){
        const selectBox=document.createElement('select')
        selectBox.setAttribute('aria-label','Работы — '+label)
        for(const [id,title] of jobs) if (!['frame','rim'].includes(id)) selectBox.add(new Option(title,id))
        selectBox.value=job
        selectBox.onchange=()=>{
          selected.set(key,selectBox.value)
          sub.textContent=rub(getJob(selectBox.value)[3])
          order()
        }
        row.insertBefore(selectBox,sub)
      }
      $('button',row).onclick=()=>{selected.delete(key);update()}
      choices.append(row)
    }
    order()
  }
  function select(key,job) {
    selected.set(key,job)
    update()
  }
  for(const [key,label,x,y,job] of cfg.parts) {
    const button=document.createElement('button')
    button.className='point'
    button.dataset.key=key
    button.setAttribute('aria-label',label)
    Object.assign(button.style,{left:x+'%',top:y+'%'})
    button.innerHTML=icon('plus')
    button.onclick=()=>{
      if (selected.has(key)) selected.delete(key)
      else selected.set(key,job)
      update()
    }
    $('#points').append(button)
  }
  $('#clear').onclick=()=>{selected.clear();update()}
  update()
  printer.addEventListener('k-print',()=>ScrollTrigger.refresh())
  const files=$('#files'), photos=$('#photos'),fileStatus=$('#fileStatus')
  files.onchange=()=>{
    fileStatus.textContent=''
    for (const file of files.files){
      if (photos.children.length>=5 || file.size>10*1024*1024 || !['image/png','image/jpeg','image/webp'].includes(file.type)){
        fileStatus.textContent='Принимаются до пяти JPG, PNG или WebP по 10 МБ.'
        continue
      }
      const node=document.createElement('div'),url=URL.createObjectURL(file)
      node.className='photo'
        node.attachment=file
      node.innerHTML='<img alt="Фото повреждения"><button aria-label="Убрать фото">'+icon('close')+'</button>'
      const remove=()=>{URL.revokeObjectURL(url);node.remove();ScrollTrigger.refresh()}
      $('button',node).onclick=remove
      $('img',node).onerror=()=>{remove();fileStatus.textContent='Не удалось открыть снимок.'}
      $('img',node).src=url
      photos.append(node)
    }
    files.value=''
    ScrollTrigger.refresh()
  }

  // Reading light and scroll film
  const text=$('#reveal')
  text.innerHTML=text.textContent.split(' ').map(word=>'<span>'+word+'</span>').join(' ')
  const words=$$('span',text)
  if (!reduce){
    gsap.fromTo(words,{opacity:.24},{opacity:1,stagger:.08,duration:.3,ease:'none',scrollTrigger:{
      trigger:text,start:'top 85%',end:'bottom 48%',scrub:.25
    }})
  }
  const chapters=$('#chapters')
  cfg.chapters.forEach(([num,label,copy],i)=>{
    const node=document.createElement('div')
    node.className='chapter'+(i?'':' show')
    node.setAttribute('aria-hidden',String(!reduce && !!i))
    node.innerHTML='<h2>'+label+'</h2><p>'+copy+'</p>'
    chapters.append(node)
  })
  if (!reduce) {
    const canvas=$('.film-box canvas'),panel=canvas.parentElement
    let phase=0,photos,previous=-1
    const playhead={p:0}
    const frameUrls=window.KARKAS_FRAMES || []
    const frames=new Map()
    const draw=()=>{
      if (!photos) return
      const n=Math.round(playhead.p*449)
      const idx=Math.round(playhead.p*(frameUrls.length-1))
      const videoFrame=frames.get(idx)
      if(n===previous && !videoFrame?.naturalWidth)return
      previous=n
      KarkasFilm.draw(canvas,photos,playhead.p,true,videoFrame?.naturalWidth?videoFrame:null)
      panel.classList.add('loaded')
    }
    const loadImages=async()=>{
      const images=[$('.side.before img'),$('.scope .inside'),$('.side.after img')]
      images.forEach(img=>img.loading='eager')
      try{await Promise.all(images.map(img=>img.decode()));photos=images;draw()}catch{panel.classList.remove('loaded')}
    }
    const nearby=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return
      nearby.disconnect()
      loadImages()
    },{rootMargin:'140% 0px'})
    nearby.observe($('#process'))
    function cache(){
      const target=Math.round(playhead.p*(frameUrls.length-1))
      for(const i of frames.keys())if(Math.abs(i-target)>7)frames.delete(i)
      for(let d=0;d<=6;d++)for(const i of [target+d,target-d]){
        if(!frameUrls[i] || frames.has(i)) continue
        const img=new Image()
        img.onload=()=>{if(i===Math.round(playhead.p*(frameUrls.length-1)))draw()}
        img.src=frameUrls[i];frames.set(i,img)
      }
    }
    gsap.to(playhead,{p:1,ease:'none',scrollTrigger:{
      trigger:$('.assembly-pin'),start:'top top',end:()=>'+='+Math.round(innerHeight*(innerWidth<700?2.45:3.3)),
      pin:true,scrub:true,invalidateOnRefresh:true,anticipatePin:1
    },onUpdate(){
      const p=playhead.p
      if(frameUrls.length)cache()
      draw()
      $('.track').style.setProperty('--at',Math.max(.01,p))
      const next=cfg.chapters.findLastIndex(c=>p>=c[3])
      if (next!==phase){
        phase=next
        $$('.chapter').forEach((el,i)=>{
          el.classList.toggle('show',phase===i)
          el.setAttribute('aria-hidden',String(phase!==i))
        })
        $('#chapterNum').textContent=two(phase+1)
      }
    }})
  }
  // Create this trigger after the assembly so refresh includes its full pin distance.
  if(reduce||matchMedia('(max-height:330px)').matches)askManual()
  else ScrollTrigger.create({
    trigger:'#compare',start:'top top',end:'bottom bottom',invalidateOnRefresh:true,
    onEnterBack:s=>restartCompare(s.progress),
    onUpdate:s=>autoSplit(s.progress),
    onLeaveBack:()=>restartCompare(0)
  })
  const word=$('.word')
  word.append($('svg',word).cloneNode(true))
  if (!reduce) word.onpointermove=e=>{
    const rect=word.getBoundingClientRect()
    word.style.setProperty('--x',e.clientX-rect.left+'px')
    word.style.setProperty('--y',e.clientY-rect.top+'px')
  }
  const light=$('#holiday'), bulbs=$('#garland')
  for(let i=0;i<42;i++){
    const dot=document.createElement('i')
    dot.style.setProperty('--dip',Math.round(2+7*Math.abs(Math.sin(i*.45)))+'px')
    dot.style.setProperty('--lag',-(i%8)*.51+'s')
    bulbs.append(dot)
  }
  light.onclick=()=>{
    bulbs.hidden=!bulbs.hidden
    light.setAttribute('aria-pressed',String(!bulbs.hidden))
    $('#festive').setAttribute('aria-pressed',String(!bulbs.hidden))
  }
  $('#festive').onclick=()=>light.click()
  window.addEventListener('resize',()=>{hideTip();glide(active)})
  document.fonts.ready.then(()=>{ScrollTrigger.refresh();navigate()})
  window.addEventListener('load',()=>{
    ScrollTrigger.refresh()
    if(links.some(link=>link.hash===location.hash)||location.hash==='#estimate') go(location.hash)
  })
  navigate()
})()
