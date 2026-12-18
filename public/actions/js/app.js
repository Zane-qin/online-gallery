import { preloadImages } from './utils.js'

gsap.registerPlugin(Draggable, Flip, SplitText)

class Grid {
  constructor() {
    this.dom = document.querySelector(".container")
    this.grid = document.querySelector(".grid")
    this.products = [...document.querySelectorAll(".product div")]

    this.details = document.querySelector(".details")
    this.detailsThumb = this.details.querySelector(".details__thumb")

    this.cross = document.querySelector(".cross")

    this.isDragging = false

    // 作品标题映射（用于悬停提示）
    this.titlesById = {}
    document.querySelectorAll(".details__title p").forEach(p => {
      this.titlesById[p.dataset.title] = p.textContent.trim()
    })
  }

  setupCaptions() {
    // 作品名直接注入图片内部，悬停时由 CSS 淡入
    this.products.forEach(product => {
      const title = this.titlesById[product.dataset.id]
      if (!title) return

      const caption = document.createElement("span")
      caption.className = "work-caption"
      caption.setAttribute("aria-hidden", "true")

      const name = document.createElement("span")
      name.className = "work-caption__name"
      name.textContent = title

      caption.appendChild(name)
      product.classList.add("work-item")
      product.appendChild(caption)
    })
  }

  setupThumbs() {
    // 详情左侧缩略图栏：点击切换作品，弹窗保持打开
    const rail = document.createElement("nav")
    rail.className = "details-thumbs"
    rail.setAttribute("aria-label", "作品切换")

    this.thumbsById = {}

    this.products.forEach(product => {
      const id = product.dataset.id
      const img = product.querySelector("img")
      if (!img) return

      const btn = document.createElement("button")
      btn.type = "button"
      btn.className = "details-thumbs__item"
      btn.dataset.id = id
      btn.setAttribute("aria-label", this.titlesById[id] || `作品 ${id}`)

      const thumb = document.createElement("img")
      thumb.src = img.getAttribute("src")
      thumb.alt = ""
      thumb.loading = "lazy"

      btn.appendChild(thumb)
      btn.addEventListener("click", (e) => {
        e.stopPropagation()
        this.switchProduct(product)
      })

      rail.appendChild(btn)
      this.thumbsById[id] = btn
    })

    // 插在 cross 之前，便于用兄弟选择器在悬停时隐藏十字光标
    this.cross.parentNode.insertBefore(rail, this.cross)
    this.thumbsRail = rail

    rail.addEventListener("mouseenter", () => {
      document.body.classList.add("thumbs-hover")
    })
    rail.addEventListener("mouseleave", () => {
      document.body.classList.remove("thumbs-hover")
    })
  }

  setActiveThumb(id) {
    Object.entries(this.thumbsById || {}).forEach(([key, btn]) => {
      const active = key === String(id)
      btn.classList.toggle("is-active", active)
      if (active) btn.setAttribute("aria-current", "true")
      else btn.removeAttribute("aria-current")
    })

    const btn = (this.thumbsById || {})[String(id)]
    if (btn && this.thumbsRail) {
      const rail = this.thumbsRail
      const top = btn.offsetTop - rail.clientHeight / 2 + btn.offsetHeight / 2
      rail.scrollTo({ top: Math.max(0, top), behavior: "smooth" })
    }
  }

  init() {
    this.intro()
  }

  intro() {
    this.centerGrid()

    const timeline = gsap.timeline()

    timeline.set(this.dom, { scale: .5 })
    timeline.set(this.products, {
      scale: 0.5,
      opacity: 0,
    })

    timeline.to(this.products, {
      scale: 1,
      opacity: 1,
      duration: 0.6,
      ease: "power3.out",
      stagger: {
        amount: 1.2,
        from: "random"
      }
    })
    timeline.to(this.dom, {
      scale: 1,
      duration: 1.2,
      ease: "power3.inOut",
      onComplete: () => {
        this.setupDraggable()
        this.addEvents()
        this.observeProducts()
        this.handleDetails()
        this.setupCaptions()
        this.setupThumbs()
      }
    })
  }

  centerGrid() {
    const gridWidth = this.grid.offsetWidth
    const gridHeight = this.grid.offsetHeight
    const windowWidth = window.innerWidth
    const windowHeight = window.innerHeight

    // 手机端：从左上角起排，避开顶部标题组，让首屏就能看到完整画作
    if (windowWidth <= 600) {
      gsap.set(this.grid, {
        x: 18,
        y: 112
      })
      return
    }

    const centerX = (windowWidth - gridWidth) / 2
    const centerY = (windowHeight - gridHeight) / 2

    gsap.set(this.grid, {
      x: centerX,
      y: centerY
    })
  }

  setupDraggable() {
    this.dom.classList.add("--is-loaded")

    const isMobile = window.innerWidth <= 600
    const padX = isMobile ? 40 : 200
    const padY = isMobile ? 40 : 100

    this.draggable = Draggable.create(this.grid, {
      type: "x,y",
      bounds: {
        minX: -(this.grid.offsetWidth - window.innerWidth) - padX,
        maxX: padX,
        minY: -(this.grid.offsetHeight - window.innerHeight) - padY,
        maxY: padY
      },
      inertia: true,
      allowEventDefault: true,
      edgeResistance: 0.9,

      onDragStart: () => {
        this.isDragging = true
        this.grid.classList.add("--is-dragging")
      },

      onDragEnd: () => {
        this.isDragging = false
        this.grid.classList.remove("--is-dragging")
      }
    })[0]

    // 供嵌入适配层（embed.js）读取拖拽边界与实例
    window.__galleryDraggable = this.draggable
  }

  addEvents() {
    // 滚轮：只在画廊舞台内平移画布；留言墙打开或详情打开时不拦截
    window.addEventListener("wheel", (e) => {
      if (this.SHOW_DETAILS) return
      if (document.body.classList.contains("guestbook-open")) return

      const insideStage = e.target instanceof Element && e.target.closest(".stage")
      if (!insideStage) return

      const deltaX = -e.deltaX * 7
      const deltaY = -e.deltaY * 7

      const currentX = gsap.getProperty(this.grid, "x")
      const currentY = gsap.getProperty(this.grid, "y")

      const newX = currentX + deltaX
      const newY = currentY + deltaY

      const bounds = this.draggable.vars.bounds
      const clampedX = Math.max(bounds.minX, Math.min(bounds.maxX, newX))
      const clampedY = Math.max(bounds.minY, Math.min(bounds.maxY, newY))

      // 嵌入模式：画布在该方向已到边界时放行，让宿主页面正常滚动，
      // 避免访客在画廊区域滚动时把宿主页面"卡住"。
      if (window.__GALLERY_EMBEDDED__) {
        const movingX = Math.abs(clampedX - currentX) > 0.5
        const movingY = Math.abs(clampedY - currentY) > 0.5
        if (!movingX && !movingY) return
      }

      e.preventDefault()

      gsap.to(this.grid, {
        x: clampedX,
        y: clampedY,
        duration: 0.3,
        ease: "power3.out"
      })
    }, { passive: false })

    window.addEventListener("resize", () => {
      this.updateBounds()
    })

    window.addEventListener("mousemove", (e) => {
      if (this.SHOW_DETAILS) {
        this.handleCursor(e)
      }
    })
  }

  updateBounds() {
    if (this.draggable) {
      const isMobile = window.innerWidth <= 600
      const pad = isMobile ? 40 : 50
      this.draggable.vars.bounds = {
        minX: -(this.grid.offsetWidth - window.innerWidth) - pad,
        maxX: pad,
        minY: -(this.grid.offsetHeight - window.innerHeight) - pad,
        maxY: pad
      }
    }
  }

  observeProducts() {
    // 只做「进入视口就淡入」，不再把离开视口的作品隐藏 ——
    // 否则拖拽时半露出的那一列会被判为不可见，画面中间出现白条。
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {

        if (entry.target === this.currentProduct) return

        if (entry.isIntersecting) {
          gsap.to(entry.target, {
            scale: 1,
            opacity: 1,
            duration: 0.5,
            ease: "power2.out",
            overwrite: "auto"
          })
        }
      })
    }, {
      root: null,
      // 提前一屏触发，拖拽时画面边缘不会空白
      rootMargin: "60% 60%",
      threshold: 0
    })

    this.products.forEach(product => {
      this.observer.observe(product)
    })
  }

  handleDetails() {
    this.SHOW_DETAILS = false

    this.titles = this.details.querySelectorAll(".details__title p")
    this.texts = this.details.querySelectorAll(".details__body [data-text]")

    const splitTitles = new SplitText(this.titles, {
      type: "lines, chars",
      mask: "lines",
      charsClass: "char"
    })

    const splitTexts = new SplitText(this.texts, {
      type: "lines",
      mask: "lines",
      linesClass: "line"
    })

    this.products.forEach(product => {
      product.addEventListener("click", (e) => {
        e.stopPropagation()
        this.showDetails(product)
      })
    })

    this.dom.addEventListener("click", (e) => {
      if (this.SHOW_DETAILS) this.hideDetails()
    })

    // 触屏端固定关闭按钮
    const closeBtn = document.querySelector(".details-close")
    if (closeBtn) {
      closeBtn.addEventListener("click", (e) => {
        e.stopPropagation()
        if (this.SHOW_DETAILS) this.hideDetails()
      })
    }
  }

  showDetails(product) {
    if (this.SHOW_DETAILS) return
    this.SHOW_DETAILS = true
    document.body.classList.add("details-open")
    this.details.classList.add("--is-showing")
    this.dom.classList.add("--is-details-showing")

    gsap.to(this.dom, {
      x: "-50vw",
      duration: 1.2,
      ease: "power3.inOut",
    })

    gsap.to(this.details, {
      x: 0,
      duration: 1.2,
      ease: "power3.inOut",
    })

    this.flipProduct(product)
    this.setDetailsContent(product, 0.4)
    this.setActiveThumb(product.dataset.id)
  }

  // 切换标题与说明文案（打开与缩略图切换共用）
  setDetailsContent(product, delay = 0.4) {
    const title = this.details.querySelector(`[data-title="${product.dataset.id}"]`)
    const text = this.details.querySelector(`[data-desc="${product.dataset.id}"]`)

    this.titles.forEach(t => {
      if (t === title) return
      t.classList.remove("is-active")
      gsap.killTweensOf(t.querySelectorAll(".char"))
      gsap.set(t.querySelectorAll(".char"), { y: "100%" })
    })

    this.texts.forEach(t => {
      if (t === text) return
      t.classList.remove("is-active")
      gsap.killTweensOf(t.querySelectorAll(".line"))
      gsap.set(t.querySelectorAll(".line"), { y: "100%" })
    })

    if (title) {
      title.classList.add("is-active")
      gsap.killTweensOf(title.querySelectorAll(".char"))
      gsap.set(title.querySelectorAll(".char"), { y: "100%" })
      gsap.to(title.querySelectorAll(".char"), {
        y: 0,
        duration: 1.1,
        delay,
        ease: "power3.inOut",
        stagger: 0.025
      })
    }

    if (text) {
      text.classList.add("is-active")
      gsap.killTweensOf(text.querySelectorAll(".line"))
      gsap.set(text.querySelectorAll(".line"), { y: "100%" })
      gsap.to(text.querySelectorAll(".line"), {
        y: 0,
        duration: 1.1,
        delay,
        ease: "power3.inOut",
        stagger: .05,
      })
    }

    // 切换作品时文案区回到顶部
    const texts = this.details.querySelector(".details__texts")
    if (texts) texts.scrollTop = 0
  }

  // 缩略图切换：弹窗保持打开，只换右侧图像与说明
  switchProduct(product) {
    if (!this.SHOW_DETAILS) return
    if (this.currentProduct === product) return
    if (this.isSwitching) return

    this.isSwitching = true
    this.restoreProduct()
    this.flipProduct(product)
    this.setDetailsContent(product, 0.3)
    this.setActiveThumb(product.dataset.id)
    this.isSwitching = false
  }

  // 把当前作品立即放回网格原位（无动画，供切换时使用）
  restoreProduct() {
    const product = this.currentProduct
    if (!product || !this.originalParent) return

    gsap.killTweensOf(product)
    // 用 removeProperty 彻底清掉内联尺寸，避免残留的 width/height 撑宽所在列
    ;["position", "top", "left", "width", "height", "zIndex", "transform", "opacity", "scale"]
      .forEach((p) => product.style.removeProperty(p))
    gsap.set(product, { clearProps: "transform,opacity,scale" })

    this.originalParent.appendChild(product)

    if (this.observer) this.observer.observe(product)

    this.currentProduct = null
    this.originalParent = null
  }

  hideDetails() {
    this.SHOW_DETAILS = false
    document.body.classList.remove("details-open")

    this.dom.classList.remove("--is-details-showing")

    gsap.to(this.dom, {
      x: 0,
      duration: 1.2,
      delay: .3,
      ease: "power3.inOut",
      onComplete: () => {
        this.details.classList.remove("--is-showing")
      }
    })

    gsap.to(this.details, {
      x: () => this.details.offsetWidth * 1.05,
      duration: 1.2,
      delay: .3,
      ease: "power3.inOut"
    })

    this.unFlipProduct()

    this.titles.forEach(title => {
      gsap.to(title.querySelectorAll(".char"), {
        y: "100%",
        duration: 0.6,
        ease: "power3.inOut",
        stagger: {
          amount: 0.025,
          from: "end"
        },
        onComplete: () => title.classList.remove("is-active")
      })
    })

    this.texts.forEach(text => {
      gsap.to(text.querySelectorAll(".line"), {
        y: "100%",
        duration: 0.6,
        ease: "power3.inOut",
        stagger: 0.05,
        onComplete: () => text.classList.remove("is-active")
      })
    })
  }

  flipProduct(product) {
    this.currentProduct = product
    this.originalParent = product.parentNode

    if (this.observer) {
      this.observer.unobserve(product)
    }

    // 切换时目标作品可能已被视口观察器隐藏，先恢复可见再测量起点
    gsap.killTweensOf(product)
    gsap.set(product, { opacity: 1, scale: 1 })

    const state = Flip.getState(product)

    this.detailsThumb.appendChild(product)

    Flip.from(state, {
      absolute: true,
      duration: 1.2,
      ease: "power3.inOut",
    })

    gsap.to(this.cross, {
      scale: 1,
      duration: 0.4,
      delay: .5,
      ease: "power2.out"
    })
  }

  unFlipProduct() {
    if (!this.currentProduct || !this.originalParent) return

    gsap.to(this.cross, {
      scale: 0,
      duration: 0.4,
      ease: "power2.out"
    })

    const state = Flip.getState(this.currentProduct)

    const finalRect = this.originalParent.getBoundingClientRect()
    const currentRect = this.currentProduct.getBoundingClientRect()

    gsap.set(this.currentProduct, {
      position: "absolute",
      top: currentRect.top - this.detailsThumb.getBoundingClientRect().top + "px",
      left: currentRect.left - this.detailsThumb.getBoundingClientRect().left + "px",
      width: currentRect.width + "px",
      height: currentRect.height + "px",
      zIndex: 10000,
    })

    gsap.to(this.currentProduct, {
      top: finalRect.top - this.detailsThumb.getBoundingClientRect().top + "px",
      left: finalRect.left - this.detailsThumb.getBoundingClientRect().left + "px",
      width: finalRect.width + "px",
      height: finalRect.height + "px",
      duration: 1.2,
      delay: .3,
      ease: "power3.inOut",
      onComplete: () => {
        this.originalParent.appendChild(this.currentProduct)

        const el = this.currentProduct
        ;["position", "top", "left", "width", "height", "zIndex", "transform", "opacity", "scale"]
          .forEach((p) => el.style.removeProperty(p))
        gsap.set(el, { clearProps: "transform,opacity,scale" })

        if (this.observer) {
          this.observer.observe(el)
        }

        this.currentProduct = null
        this.originalParent = null
      },
    })
  }

  handleCursor(e) {
    const x = e.clientX
    const y = e.clientY

    gsap.to(this.cross, {
      x: x - this.cross.offsetWidth / 2,
      y: y - this.cross.offsetHeight / 2,
      duration: 0.4,
      ease: "power2.out"
    })
  }
}

const grid = new Grid()

preloadImages('.grid img').then(() => {
  grid.init()
  document.body.classList.remove('loading')
})
