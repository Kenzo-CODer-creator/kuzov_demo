(()=>{
  const $=s=>document.querySelector(s), form=$('#intake'), out=$('#leadResult')
  const cfg=window.SITE_CONFIG, jobs=cfg.services.flatMap(s=>s.jobs)
  const local=['localhost','127.0.0.1'].includes(location.hostname)
  const tg=$('.book-actions [data-telegram]').href.split('?')[0]
  let requestID='',busy=false,available=false
  const files=()=>[...document.querySelectorAll('#photos .photo')].map(e=>e.attachment).filter(Boolean)
  const code=()=>window.estimateSelection().map(([p,j])=>{
    const i=cfg.parts.findIndex(r=>r[0]===p)
    return (i===-1?'a':i.toString(36))+jobs.findIndex(r=>r[0]===j)
  }).join('')
  function update(){
    requestID=''
    if(!busy)out.hidden=true
    const n=window.estimateSelection().length
    $('#picked').textContent=n?'Работ в смете · '+n+'   ↗':'Добавить работы из сметы ↗'
    $('.book-actions [data-telegram]').href=tg+'?start=site_'+code()
  }
  new MutationObserver(update).observe($('#count'),{childList:true})
  new MutationObserver(update).observe($('#photos'),{childList:true})
  form.addEventListener('input',()=>{
    update()
    form.elements.phone.setCustomValidity('')
  })
  function mode(canSend){
    available=canSend
    $('#submitLead').textContent=canSend?'Отправить заявку':'Скопировать заявку'
    $('#policy').textContent=canSend?'Разрешаю KARKAS сохранить контакт, заявку и выбранные фото и передать их мастерам для оценки и связи. Для демо использую тестовые данные.':'Разрешаю скопировать данные формы. Чтобы передать их мастеру, вставлю текст в чат бота и подтвержу отправку. Для демо использую тестовые данные.'
    $('#fileHint').textContent=canSend?'До 5 фото по 10 МБ. Приложим к заявке при отправке.':'До 5 фото по 10 МБ для просмотра. В Telegram приложите снимки отдельно.'
    form.elements.consent.checked=false
    window.ScrollTrigger?.refresh()
  }
  update()
  mode(false)
  let mini=null
  function connectMini(){
    const app=window.Telegram?.WebApp
    if(!app || app.platform==='unknown' || new URLSearchParams(location.search).get('app')!=='tg')return
    mini=app
    app.ready()
    app.expand()
    $('#policy').textContent='Разрешаю передать черновик в чат бота KARKAS. Фото добавлю и подтвержу заявку в Telegram. Для демо использую тестовые данные.'
    $('#submitLead').textContent='Продолжить в чате'
    setTimeout(()=>document.querySelector('nav a[href="#booking"]').click(),350)
  }
  if(document.readyState==='complete')connectMini()
  else window.addEventListener('load',connectMini,{once:true})
  if(local)fetch('/api/health',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(info=>{
    if(info?.ok && info.bot===cfg.telegramBot)mode(true)
  }).catch(()=>{})
  function result(text,url){
    out.hidden=false
    out.querySelector('strong').textContent=text
    const link=out.querySelector('a')
    link.hidden=!url
    if(url)link.href=url
    window.ScrollTrigger?.refresh()
  }
  form.onsubmit=async e=>{
    e.preventDefault()
    if(busy)return
    const data=new FormData(form), phone=form.elements.phone
    const name=data.get('name').trim(),car=data.get('car').trim(),problem=data.get('problem').trim(),contact=phone.value.trim()||'Telegram'
    if(contact!=='Telegram' && (!/^[\d ()+-]+$/.test(contact)||!/^(\d){10,15}$/.test(contact.replace(/\D/g,'')))){
      phone.setCustomValidity('Проверьте номер или оставьте поле пустым.')
      return phone.reportValidity()
    }
    if(!name||car.length<2||problem.length<3)return result('Добавьте имя, модель автомобиля и описание повреждений.')
    busy=true
    const btn=$('#submitLead'),draft=out.querySelector('textarea')
    btn.disabled=true
    draft.hidden=true
    const pick=code()
    try{
      if(available){
        data.set('contact',contact)
        data.delete('phone')
        data.set('code',pick)
        data.set('consent','true')
        requestID ||= crypto.randomUUID()
        data.set('request_id',requestID)
        for(const file of files())data.append('photos',file)
        btn.textContent='Отправляем…'
        const r=await fetch('/api/lead',{method:'POST',body:data,signal:AbortSignal.timeout(18000)})
        if(!r.ok)return result(r.status===400?'Проверьте поля и размер фото.':'Не удалось сохранить заявку. Повторите позже.',tg)
        const lead=await r.json()
        form.reset()
        requestID=''
        result('Заявка №'+lead.id+' сохранена. '+lead.estimate+' Нажмите «Открыть Telegram», затем «Старт», чтобы получать ответы мастера.',lead.telegram)
        btn.textContent='Отправить заявку'
      }else{
        const value=['KARKAS/1',pick||'-',name,car,contact,problem].join('\n')
        const url=tg+'?start=site_'+pick
        if(mini){
          if(new TextEncoder().encode(value).length>4096)return result('Сократите описание и попробуйте ещё раз.')
          mini.sendData(value)
          return
        }
        try{
          await navigator.clipboard.writeText(value)
          result('Скопировано. Откройте бота, нажмите «Старт» и вставьте текст. Добавьте фото в чате и подтвердите заявку.',url)
        }catch{
          result('Скопируйте текст ниже и вставьте в чат бота. Фото добавьте в Telegram.',url)
          draft.value=value
          draft.hidden=false
          draft.select()
        }
      }
    }catch{
      result('Подтверждения от мастерской нет. Проверьте связь и попробуйте ещё раз или перейдите в Telegram.',tg+'?start=site_'+pick)
    }finally{
      busy=false
      btn.disabled=false
      btn.textContent=mini?'Продолжить в чате':available?'Отправить заявку':'Скопировать заявку'
      window.ScrollTrigger?.refresh()
    }
  }
})()
