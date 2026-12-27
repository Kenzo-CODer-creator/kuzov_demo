// Standalone UI primitives. Keep the actual button, heading and links in the light DOM.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  class Surface extends HTMLElement {
    connectedCallback() {
      this.events = new AbortController()
      this.mount()
    }
    on(target, event, fn, options = {}) {
      target.addEventListener(event, fn, { ...options, signal: this.events.signal })
    }
    disconnectedCallback() {
      this.events.abort()
      this.observer?.disconnect()
      cancelAnimationFrame(this.frame)
    }
  }

  class Light extends Surface {
    mount() {
      const move = event => {
        if (reduced.matches) return
        cancelAnimationFrame(this.frame)
        this.frame = requestAnimationFrame(() => {
          const box = this.getBoundingClientRect()
          this.style.setProperty('--beam-x', (event.clientX - box.left) + 'px')
          this.style.setProperty('--beam-y', (event.clientY - box.top) + 'px')
        })
      }
      this.on(this, 'pointermove', move, {passive: true})
      this.on(this, 'pointerdown', move, {passive: true})
    }
  }

  // Cards are native buttons. Content can contain small inline illustrations or copy.
  class Stack extends Surface {
    mount() {
      this.cards = Array.from(this.querySelectorAll(':scope > button'))
      this.setAttribute('role', 'group')
      this.select(Math.max(0, this.cards.findIndex(card => card.getAttribute('aria-pressed') === 'true')), false)
      this.cards.forEach((card, i) => {
        card.type = 'button'
        this.on(card, 'click', () => this.select(i))
        this.on(card, 'keydown', e => {
          const n = this.cards.length
          const pos = { ArrowRight: i+1, ArrowDown: i+1, ArrowLeft: i-1, ArrowUp: i-1, Home: 0, End: n-1 }[e.key]
          if (pos == null) return
          e.preventDefault()
          const index = (pos + n) % n
          this.select(index)
          this.cards[index].focus({preventScroll:true})
        })
      })
    }
    select(index, emit = true) {
      if (!this.cards[index]) return
      this.cards.forEach((card, i) => {
        const depth = (i - index + this.cards.length) % this.cards.length
        card.style.setProperty('--depth', depth)
        card.setAttribute('aria-pressed', String(depth === 0))
      })
      this.style.setProperty('--layers', this.cards.length - 1)
      if (emit) this.dispatchEvent(new CustomEvent('k-select', {
        bubbles:true, detail:{ index, value:this.cards[index].value }
      }))
    }
  }

  // One scroll listener per visible group. Transform only the inner element.
  const active = new Set()
  let tick = 0
  function draw() {
    tick = 0
    const height = document.documentElement.clientHeight
    const changes = []
    for (const scene of active) {
      const box = scene.getBoundingClientRect()
      const exhibit=scene.classList.contains('exhibit')
      const p = Math.min(1, Math.max(0, (height - box.top) / (exhibit?height*.92:height*.64)))
      changes.push([scene, 1 - p*p*(3 - 2*p)])
    }
    for (const [scene, amount] of changes) scene.style.setProperty('--remaining', amount.toFixed(4))
  }
  function schedule() {
    if (!tick) tick = requestAnimationFrame(draw)
  }
  function toggle(scene, enabled) {
    if (enabled && !active.size) {
      window.addEventListener('scroll', schedule, {passive:true})
      window.addEventListener('resize', schedule)
    }
    if (enabled) {
      active.add(scene)
      schedule()
    } else {
      active.delete(scene)
      if (!active.size) {
        window.removeEventListener('scroll', schedule)
        window.removeEventListener('resize', schedule)
      }
    }
  }
  class ScrollFrame extends Surface {
    mount() {
      let visible = false
      const update = () => {
        toggle(this, visible && !reduced.matches)
        if (reduced.matches) this.style.removeProperty('--remaining')
      }
      this.observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting && this.isConnected
        update()
      }, {rootMargin:'12% 0px'})
      this.observer.observe(this)
      this.on(reduced, 'change', update)
    }
    disconnectedCallback() {
      super.disconnectedCallback()
      toggle(this, false)
    }
  }

  // Fixed vanishing point, fading lines on all four planes.
  class Bay extends HTMLElement {
    connectedCallback() {
      if (this.querySelector(':scope > svg[data-bay]')) return
      const grid = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      grid.setAttribute('viewBox','0 0 1000 500')
      grid.setAttribute('preserveAspectRatio','none')
      grid.setAttribute('aria-hidden','true')
      grid.dataset.bay = ''
      let d = ''
      const ray = (x, y) => 'M' + x + ' ' + y + 'l' + (500-x)*.52 + ' ' + (250-y)*.52
      for (let x = 0; x <= 1000; x+=62.5) d += ray(x,0) + ray(x,500)
      for (let y = 62.5; y < 500; y+=62.5) d += ray(0,y) + ray(1000,y)
      for (const inset of [36,108,166,209,240,260]) {
        d += 'M' + inset + ' ' + inset/2 + 'H' + (1000-inset) + 'V' + (500-inset/2) + 'H' + inset + 'Z'
      }
      const path = document.createElementNS(grid.namespaceURI, 'path')
      path.setAttribute('d', d)
      path.setAttribute('vector-effect','non-scaling-stroke')
      grid.append(path)
      this.prepend(grid)
    }
  }
  customElements.define('k-glass', class extends Light {})
  customElements.define('k-spotlight', class extends Light {})
  customElements.define('k-stack', Stack)
  customElements.define('k-scroll-frame', ScrollFrame)
  customElements.define('k-bay', Bay)
})()
