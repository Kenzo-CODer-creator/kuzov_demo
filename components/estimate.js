// Prices are integer rubles. Duration is supplied by the workshop for the whole order.
(() => {
  const rubles = new Intl.NumberFormat('ru-RU', {useGrouping:true, maximumFractionDigits:0})
  const range = ([a,b]) => a === b ? rubles.format(a) : rubles.format(a) + '–' + rubles.format(b)
  const price = (bounds) => bounds ? range(bounds) + ' ₽' : 'После осмотра'
  function bounds(pair, quantity = 1) {
    if (pair == null) return null
    if (!Array.isArray(pair) || pair.length !== 2 ||
        pair.some(v => !Number.isSafeInteger(v * quantity) || !Number.isSafeInteger(v) || v < 0) ||
        pair[0] > pair[1]) throw new RangeError('Ожидается диапазон от меньшего целого к большему')
    return pair.map(n => n * quantity)
  }
  function calculate({brand='KARKAS', title='Предварительная смета', items=[], days, note=''}) {
    const lines = items.map(({name, quantity=1, cost, days, breakdown}) => {
      if (!name?.trim() || !Number.isSafeInteger(quantity) || quantity <= 0) {
        throw new TypeError('Укажите название работы и количество')
      }
      const sum = bounds(cost, quantity)
      return { label:name + (quantity > 1 ? ' × ' + quantity : ''), sum, days:bounds(days), ...(breakdown?.length?{breakdown:breakdown.map(b=>({label:b.name,sum:bounds(b.cost,quantity)}))}:{}) }
    })
    const total = lines.length && lines.every(line => line.sum)
      ? bounds([0,1].map(i => lines.reduce((s, line) => s + line.sum[i], 0))) : null
    return {brand, title, lines, total, days:bounds(days), note}
  }
  const el = (tag, cls, value) => {
    const node = document.createElement(tag)
    if (cls) node.className = cls
    if (value != null) node.textContent = value
    return node
  }
  const row = (label, value, cls='') => {
    const pair = el('div', 'kr-line ' + cls)
    pair.append(el('span', null, label), el('strong', null, value))
    return pair
  }
  const labels = {
    ready:'Получить смету', feed:'Печать…', attached:'Оторвать чек',
    loose:'Напечатать ещё', empty:'Выберите работы'
  }
  const status = {ready:'К печати', feed:'Печать', attached:'Потяните вниз', loose:'Готово', empty:'Нет позиций'}
  class Estimate extends HTMLElement {
    #order = calculate({})
    #position = -1
    #anim
    #touch
    #reduce = matchMedia('(prefers-reduced-motion: reduce)')
    set order(value) {
      this.#order = calculate(value)
      this.#position = -1
      if (this.isConnected) this.#render()
    }
    get summary() {
      const line = this.#order.lines[this.#position]
      return structuredClone(line ? {
        ...this.#order, lines:[line], total:line.sum, days:line.days,
        title:this.#order.title + ' · позиция ' + (this.#position+1)
      } : this.#order)
    }
    connectedCallback() {
      this.#render()
      // Upgrade a property set before the component script was loaded.
      if (Object.hasOwn(this, 'order')) {
        const pending = this.order
        delete this.order
        this.order = pending
      }
    }
    disconnectedCallback() { this.#cancel() }
    #cancel() {
      if (this.#anim) {
        this.#anim.onfinish = null
        this.#anim.cancel()
        this.#anim = null
      }
      this.#touch = null
    }
    #state(phase) {
      this.dataset.phase = phase
      this.action.textContent = labels[phase]
      this.action.disabled = phase === 'feed' || phase === 'empty'
      this.indicator.textContent = status[phase]
      this.sheet.setAttribute('aria-hidden', String(!['attached','loose'].includes(phase)))
      this.save.hidden = phase !== 'loose' && phase !== 'attached'
    }
    #render() {
      this.#cancel()
      const {brand,title,lines,total,days,note} = this.summary
      const machine = el('div','kr-machine')
      this.indicator = el('span','kr-status')
      this.indicator.setAttribute('role','status')
      const screen = el('div','kr-screen')
      screen.append(el('span',null,'Оценка'), this.indicator, el('strong',null,lines.length ? price(total) : '—'))
      this.action = el('button','kr-button')
      this.action.type = 'button'
      this.action.onclick = () => this.dataset.phase === 'attached' ? this.tear() : this.print()
      machine.append(screen)
      if (this.#order.lines.length > 1) {
        const scope = el('select','kr-scope')
        scope.setAttribute('aria-label','Работы для печати — ' + this.#order.title)
        scope.add(new Option('Все работы','-1'))
        this.#order.lines.forEach(({label}, i) => scope.add(new Option(label,String(i))))
        scope.value = String(this.#position)
        scope.onchange = () => {
          this.#position = Number(scope.value)
          this.#render()
          this.querySelector('.kr-scope').focus({preventScroll:true})
          this.print()
        }
        machine.append(scope)
      }
      machine.append(this.action,el('div','kr-slot'))
      const track = el('div','kr-track')
      this.sheet = el('article','kr-sheet')
      this.sheet.setAttribute('aria-label', title)
      const paper = el('div','kr-paper')
      const star=el('div','kr-star')
      star.setAttribute('aria-hidden','true')
      paper.append(star)
      paper.append(el('b','kr-wordmark',brand), el('div','kr-title',title),el('hr'))
      for(const [index,line] of lines.entries()){
        const {label,sum,days,breakdown}=line
        paper.append(row(String(index+1).padStart(2,'0')+'  '+label,days?range(days)+' дн.':'','kr-part'))
        if(breakdown) for(const b of breakdown)paper.append(row(b.label,price(b.sum),'kr-subitem'))
        paper.append(row(breakdown?'За деталь':'Стоимость',price(sum),'kr-amount'))
      }
      paper.append(el('hr'),row('Итого', price(total), 'kr-sum'),
        row('Срок', days ? range(days) + ' раб. дн.' : 'После осмотра'))
      if (note) paper.append(el('p','kr-note',note))
      const barcode = el('div','kr-bars')
      barcode.setAttribute('aria-hidden','true')
      paper.append(el('div','kr-stamp','2027  ·  НОВОГОДНЯЯ СМЕТА'),barcode,el('div','kr-end','Предварительный расчёт'))
      const handle = el('div','kr-handle')
      handle.setAttribute('aria-hidden','true')
      this.sheet.append(paper,handle)
      track.append(this.sheet)
      this.save = el('button','kr-save','Сохранить смету ↓')
      this.save.type = 'button'
      this.save.onclick = () => {
        const link = el('a')
        link.download = 'smeta.txt'
        const text = [brand, title, '', ...Array.from(paper.querySelectorAll('.kr-line'), pair =>
          Array.from(pair.children, n => n.textContent).join('   ')), '', note, 'Предварительный расчёт'].join('\r\n')
        link.href = URL.createObjectURL(new Blob(['\uFEFF',text], {type:'text/plain;charset=utf-8'}))
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 5000)
      }
      this.replaceChildren(machine, track, this.save)
      this.#state(lines.length ? 'ready' : 'empty')
      this.sheet.onpointerdown = event => {
        if (this.dataset.phase !== 'attached' || event.button !== 0 || !event.isPrimary) return
        if (event.pointerType === 'touch' && event.target !== handle) return
        this.sheet.setPointerCapture(event.pointerId)
        this.#touch = {x:event.clientX, y:event.clientY, id:event.pointerId}
      }
      this.sheet.onpointermove = event => {
        if (this.#touch?.id !== event.pointerId) return
        const dy = Math.max(0,event.clientY-this.#touch.y)
        const dx = Math.min(60, Math.max(-60, event.clientX-this.#touch.x))
        if (!this.#reduce.matches) this.sheet.style.transform = 'translateY(' + dy*.29 + 'px) rotate(' + (-dx/40) + 'deg)'
        if (dy >= 58) this.tear()
      }
      this.sheet.onlostpointercapture = () => {
        this.#touch = null
        this.sheet.style.removeProperty('transform')
      }
    }
    print() {
      if (!this.#order.lines.length || this.dataset.phase === 'feed') return
      this.#cancel()
      this.sheet.style.removeProperty('transform')
      this.#state('feed')
      this.dispatchEvent(new CustomEvent('k-feed',{bubbles:true}))
      const complete = () => {
        this.#state('attached')
        this.dispatchEvent(new CustomEvent('k-print', {bubbles:true, detail:this.summary}))
      }
      if (this.#reduce.matches) return complete()
      const count = this.#order.lines.length
      this.#anim = this.sheet.animate([
        {transform:'translateY(-101%)',easing:'steps(11,end)'},
        {transform:'translateY(-68%)',offset:.27,easing:'steps(19,end)'},
        {transform:'translateY(-14%)',offset:.76,easing:'steps(6,end)'},
        {transform:'translateY(1.2%)',offset:.95,easing:'ease-out'},
        {transform:'translateY(0)'}
      ], {duration:Math.min(1700,800+count*98)})
      this.#anim.onfinish = () => {
        if (this.dataset.phase === 'feed' && this.isConnected) complete()
      }
    }
    tear() {
      if (this.dataset.phase !== 'attached') return
      this.#touch = null
      this.sheet.style.removeProperty('transform')
      this.#state('loose')
      this.dispatchEvent(new CustomEvent('k-tear',{bubbles:true, detail:this.summary}))
    }
  }
  customElements.define('k-estimate', Estimate)
})()
