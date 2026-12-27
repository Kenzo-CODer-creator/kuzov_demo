(()=>{
  'use strict'
  const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
  const cfg=window.SITE_CONFIG
  const phone=cfg.phone.replace(/\D/g,'')
  const bot=String(cfg.telegramBot||'').trim().replace(/^(?:https?:\/\/t\.me\/|@)/i,'').replace(/\/$/,'')
  const hasBot=/^[a-z][a-z0-9_]{3,31}$/i.test(bot)
  for(const a of all('[data-telegram]')){
    a.href=hasBot?'https://t.me/'+bot:'https://web.telegram.org/'
    a.title=hasBot?'Записаться в Telegram':'Открыть Telegram'
    if(hasBot&&a.querySelector('span'))a.querySelector('span').textContent='Записаться в Telegram'
  }
  for(const a of all('[data-call]')){
    a.href='tel:+'+phone
    a.title='Позвонить по номеру +'+phone
    if(a.querySelector('span'))a.querySelector('span').textContent=('+'+phone).replace(/^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/,'+7 $1 $2-$3-$4')
  }
  const quote=$('#copyQuote'), label=quote.querySelector('span')
  let timer=0
  quote.onclick=async()=>{
    const order=$('k-estimate').summary
    const price=arr=>arr.map(n=>n.toLocaleString('ru-RU')).join('–')+' ₽'
    const message=['Здравствуйте! Хочу записаться на осмотр.',...order.lines.map(r=>'• '+r.label+' — '+price(r.sum)),
      'Предварительно за работы — '+price(order.total)+'.','Когда можно подъехать?'].join('\n')
    let ok=false
    try{await navigator.clipboard.writeText(message);ok=true}catch{
      const text=document.createElement('textarea')
      text.value=message;text.style.cssText='position:fixed;left:-10000px;top:0'
      document.body.append(text);text.select()
      try{ok=document.execCommand('copy')}catch{}
      text.remove();quote.focus({preventScroll:true})
    }
    clearTimeout(timer)
    label.textContent=ok?'Текст скопирован':'Выделите текст ниже'
    let fallback=$('#copyText')
    if(!ok){
      if(!fallback){fallback=document.createElement('textarea');fallback.id='copyText';quote.after(fallback)}
      fallback.value=message;fallback.select()
    }else fallback?.remove()
    timer=setTimeout(()=>{label.textContent='Скопировать для мастера'},2800)
  }
  // The advisor is an on-device decision table using the same prices as the estimate.
  const jobs=cfg.services.flatMap(s=>s.jobs)
  const buttons=$('#symptoms'),recommend=$('#recommend'),avatar=$('#advisor k-particles')
  function choose(i){
    const [,id,copy,state]=cfg.advice[i],job=jobs.find(j=>j[0]===id)
    const group=all('#symptoms button')
    group.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
    $('.agent-state').textContent=state
    $('.verdict h3').textContent=job[1]+' · от '+job[3][0].toLocaleString('ru-RU')+' ₽'
    $('.verdict p').textContent=copy
    if(avatar.pulse)avatar.pulse()
    recommend.onclick=()=>{
      const card=$('k-stack button[value="'+id+'"]')
      card.click()
      const sel=card.closest('k-spotlight')
      const bottom=sel.getBoundingClientRect().bottom+scrollY
      window.scrollTo({top:bottom-innerHeight+25,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
      card.focus({preventScroll:true})
    }
  }
  cfg.advice.forEach(([text],i)=>{
    const b=document.createElement('button')
    b.textContent=text;b.onclick=()=>choose(i);buttons.append(b)
  })
  choose(0)

  // Marks live in the scene they belong to. A canvas as tall as the whole
  // document would exceed GPU texture limits on high-DPI phones.
  const pen=$('#pen'),board=$('#sketch'),layer=$('.drawing')
  const ink=['#ff4038','#ffffff','#191a21','#ffcd57'],stack=[]
  const svgNS='http://www.w3.org/2000/svg'
  let tool='pen',color=0,current=null,job=0
  function state(){
    $('#undo').disabled=$('#erase').disabled=!stack.length
    $('#ink i').style.background=ink[color]
  }
  function finish(){
    if(!current)return
    cancelAnimationFrame(job);paint()
    current=null
  }
  function toggle(on){
    finish()
    board.hidden=!on
    document.body.classList.toggle('drawing-on',on)
    pen.setAttribute('aria-pressed',String(on))
    if(on){
      if($('#burger').getAttribute('aria-expanded')==='true')$('#burger').click()
      $('#finish').focus({preventScroll:true})
    }else pen.focus({preventScroll:true})
  }
  pen.onclick=()=>toggle(board.hidden)
  $('#finish').onclick=()=>toggle(false)
  $('#ink').onclick=()=>{color=(color+1)%ink.length;state()}
  const undo=()=>{finish();stack.pop()?.remove();state()}
  $('#undo').onclick=undo
  $('#erase').onclick=()=>{finish();while(stack.length)stack.pop().remove();state()}
  for(const b of all('[data-tool]'))b.onclick=()=>{
    tool=b.dataset.tool
    all('[data-tool]').forEach(n=>n.setAttribute('aria-pressed',String(n===b)))
  }
  document.addEventListener('keydown',e=>{
    if(board.hidden)return
    if(e.key==='Escape')toggle(false)
    if((e.metaKey||e.ctrlKey)&&e.code==='KeyZ'){e.preventDefault();undo()}
  })
  function paint(){
    job=0
    if(!current)return
    const {x,y,u,v,path}=current
    let d=current.d
    if(tool==='arrow'){
      const a=Math.atan2(v-y,u-x)
      const point=t=>[u-17*Math.cos(a+t),v-17*Math.sin(a+t)].join(' ')
      d='M'+x+' '+y+'L'+u+' '+v+'M'+point(.5)+'L'+u+' '+v+' '+point(-.5)
    }
    path.setAttribute('d',d)
  }
  layer.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return
    e.preventDefault();layer.setPointerCapture(e.pointerId)
    const anchor=document.elementsFromPoint(e.clientX,e.clientY).find(n=>n.matches('.compare-pin,.assembly-pin,section,footer'))||$('main')
    const bounds=anchor.getBoundingClientRect()
    const svg=document.createElementNS(svgNS,'svg'),path=document.createElementNS(svgNS,'path')
    svg.setAttribute('class','markup')
    svg.setAttribute('aria-hidden','true')
    svg.setAttribute('viewBox','0 0 '+bounds.width+' '+bounds.height)
    svg.setAttribute('preserveAspectRatio','none')
    path.setAttribute('stroke',ink[color]);path.setAttribute('vector-effect','non-scaling-stroke')
    svg.append(path);anchor.append(svg)
    const x=e.clientX-bounds.left,y=e.clientY-bounds.top
    current={x,y,u:x+.2,v:y,path,bounds,d:'M'+x+' '+y+'l.2 0',id:e.pointerId}
    stack.push(svg);state();paint()
  }
  layer.onpointermove=e=>{
    if(current?.id!==e.pointerId)return
    const updates=e.getCoalescedEvents?.()
    for(const sample of updates?.length?updates:[e]){
      const x=Math.round(sample.clientX-current.bounds.left),y=Math.round(sample.clientY-current.bounds.top)
      if(Math.abs(x-current.u)+Math.abs(y-current.v)<2)continue
      if(tool==='pen')current.d+=' Q'+current.u+' '+current.v+' '+(x+current.u)/2+' '+(y+current.v)/2
      current.u=x;current.v=y
    }
    if(!job)job=requestAnimationFrame(paint)
  }
  layer.onpointerup=layer.onlostpointercapture=layer.onpointercancel=finish
  layer.addEventListener('wheel',e=>{if(current)e.preventDefault()},{passive:false})
  state()
})()
