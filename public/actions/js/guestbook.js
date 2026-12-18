// 留言墙：访客填写昵称 + 留言，提交后存入云数据库；
// 页面加载时读取全部历史留言，新留言置顶。
//
// 存储在 WorkBuddy 云服务的云数据库（guestbook 表），不依赖登录。
//
// 【嵌入版新增】云数据库只允许画廊自身域名访问，其他 origin 会返回 403。
// 当画廊被嵌入到其他网站、或自托管到自己的域名时，云端读写会失败。
// 这里做了显式降级：云端不可用时自动改用本机存储（localStorage），
// 并在界面上明确告知访客"留言只保存在这台设备上"，不会静默丢数据。

const publicConfig = {
  endpoint: 'https://yiyi-art-gallery.app.workbuddy.host',
  oauthRelayBaseUrl: 'https://www.workbuddy.cn/v2/as/genie-baas/oauth',
  publishableKey: 'wbpk_Ccuwvcv899BcYq2maprBZC_6RFGVf9JGvM3IRLpK7ziesKKezC01caz',
}

const TABLE = 'guestbook'
const MAX_NAME = 24
const MAX_MESSAGE = 500
const PAGE_SIZE = 200

const SDK_CDN = 'https://cdn.jsdelivr.net/npm/@tencent-ai/workbuddy-cloud-sdk@dev/lib/index.global.js'
const SDK_LOCAL = './js/workbuddy-cloud-sdk.global.js'

// 本机降级存储键（仅在云端不可用时使用）
const LOCAL_KEY = 'yiyi-gallery-guestbook-local-v1'

const form = document.getElementById('guestbook-form')
const nameInput = document.getElementById('guestbook-name')
const messageInput = document.getElementById('guestbook-message')
const counter = document.getElementById('guestbook-counter')
const statusEl = document.getElementById('guestbook-status')
const submitBtn = document.getElementById('guestbook-submit')
const listEl = document.getElementById('guestbook-list')
const emptyEl = document.getElementById('guestbook-empty')
const countEl = document.getElementById('guestbook-count')
const entryBtn = document.getElementById('guestbook-entry')
const backBtn = document.getElementById('guestbook-back')
const closeBtn = document.getElementById('guestbook-close')
const guestbookEl = document.getElementById('guestbook')
const noticeEl = document.getElementById('guestbook-notice')

let justSubmittedId = null

// 当前存储模式：'cloud'（云端，所有人可见）| 'local'（本机，仅自己可见）
let storageMode = null

/* ---------- 云客户端 ---------- */

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script')
    el.src = src
    el.onload = () => resolve()
    el.onerror = () => reject(new Error('sdk load failed'))
    document.head.appendChild(el)
  })
}

async function ensureSdk() {
  if (window.WorkBuddyCloud) return window.WorkBuddyCloud

  // CDN 优先；失败则用项目内自带的同一份 SDK
  try {
    await loadScript(SDK_CDN)
  } catch (err) {
    await loadScript(SDK_LOCAL)
  }

  return window.WorkBuddyCloud || null
}

let cloudPromise = null

function initCloud() {
  if (!cloudPromise) {
    // SDK 脚本加载本身也可能卡住（CDN 不可达），一并加超时保护
    cloudPromise = Promise.race([
      ensureSdk().then((sdk) => {
        if (!sdk || typeof sdk.createWorkBuddyCloud !== 'function') return null
        return sdk.createWorkBuddyCloud({
          endpoint: publicConfig.endpoint,
          oauthRelayBaseUrl: publicConfig.oauthRelayBaseUrl,
          publishableKey: publicConfig.publishableKey,
        })
      }),
      new Promise((resolve) => setTimeout(() => resolve(null), 8000)),
    ])
  }
  return cloudPromise
}

/* ---------- 本机降级存储 ---------- */

function loadLocal() {
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY)
    const arr = raw ? JSON.parse(raw) : []
    return Array.isArray(arr) ? arr : []
  } catch (err) {
    return []
  }
}

function saveLocal(list) {
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(list))
    return true
  } catch (err) {
    return false
  }
}

function sortByNewest(list) {
  return [...list].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
}

/* ---------- 模式提示 ---------- */

function setStorageMode(mode) {
  if (storageMode === mode) return
  storageMode = mode
  window.__GUESTBOOK_MODE__ = mode
  if (noticeEl) {
    noticeEl.hidden = mode !== 'local'
  }
}

/* ---------- 云端调用超时保护 ---------- */

// SDK 内部会重试失败的请求，跨域被拒时 Promise 可能长时间不返回。
// 这里统一加超时，避免留言墙一直卡在「正在保存……」。
const CLOUD_TIMEOUT = 6000

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('cloud timeout')), ms)
    promise.then(
      (v) => { clearTimeout(timer); resolve(v) },
      (e) => { clearTimeout(timer); reject(e) }
    )
  })
}

// 云端一旦确认不可用（跨域被拒 / 超时），本次会话内不再重复尝试，
// 避免每次打开留言墙都卡几秒。
// 同时写入 localStorage，让后续页面加载直接跳过云端，不必每次都等超时。
let cloudUnavailable = false

const CLOUD_DOWN_KEY = 'yiyi-gallery-cloud-unavailable'
const CLOUD_DOWN_TTL = 24 * 60 * 60 * 1000 // 24 小时后重新尝试

function markCloudUnavailable() {
  cloudUnavailable = true
  try {
    window.localStorage.setItem(
      CLOUD_DOWN_KEY,
      JSON.stringify({ at: Date.now() })
    )
  } catch (err) {
    // 隐私模式下无法写入，仅本次会话生效
  }
}

function restoreCloudUnavailable() {
  try {
    const raw = window.localStorage.getItem(CLOUD_DOWN_KEY)
    if (!raw) return
    const info = JSON.parse(raw)
    if (!info || typeof info.at !== 'number') return
    // 记录未过期才沿用，过期后重新尝试（便于站点修好配置后自动恢复）
    if (Date.now() - info.at < CLOUD_DOWN_TTL) {
      cloudUnavailable = true
    } else {
      window.localStorage.removeItem(CLOUD_DOWN_KEY)
    }
  } catch (err) {
    // 读取失败按可用处理
  }
}

/* ---------- 错误信息 ---------- */

function describeError(error) {
  if (!error) return '留言没能保存，请稍后再试一次'
  const code = error.code || ''
  if (code === '42P01') return '留言墙还没准备好，请稍后再试'
  if (code === '42501') return '现在暂时无法留言，请稍后再试'
  if (code === '23505') return '这条留言已经写过了'
  if (error.name === 'TypeError' || /fetch|network/i.test(String(error.message || ''))) {
    return '网络好像断开了，请检查连接后再试'
  }
  return '留言没能保存，请稍后再试一次'
}

/* ---------- 渲染 ---------- */

function formatTime(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function render(records) {
  listEl.textContent = ''

  records.forEach((rec) => {
    const li = document.createElement('li')
    li.className = 'guestbook__item'
    if (String(rec.id) === String(justSubmittedId)) li.classList.add('is-new')

    const meta = document.createElement('div')
    meta.className = 'guestbook__meta'

    const name = document.createElement('span')
    name.className = 'guestbook__name'
    name.textContent = rec.name

    const time = document.createElement('span')
    time.className = 'guestbook__time'
    time.textContent = formatTime(rec.created_at)

    meta.appendChild(name)
    meta.appendChild(time)

    const text = document.createElement('p')
    text.className = 'guestbook__text'
    text.textContent = rec.message

    li.appendChild(meta)
    li.appendChild(text)
    listEl.appendChild(li)
  })

  countEl.textContent = `共 ${records.length} 条留言`
  emptyEl.hidden = records.length > 0
}

function setStatus(text, kind) {
  statusEl.textContent = text || ''
  statusEl.classList.remove('is-error', 'is-ok')
  if (kind) statusEl.classList.add(kind)
}

/* ---------- 读取历史留言 ---------- */

async function loadMessages() {
  // 1. 先尝试云端（已知不可用则直接跳过）
  if (!cloudUnavailable) {
    try {
      const client = await initCloud()
      if (client) {
        const { data, error } = await withTimeout(
          client.database
            .from(TABLE)
            .select('id, name, message, created_at')
            .order('created_at', { ascending: false })
            .limit(PAGE_SIZE),
          CLOUD_TIMEOUT
        )

        if (!error) {
          setStorageMode('cloud')
          render(Array.isArray(data) ? data : [])
          return true
        }
        // 云端返回错误（例如 403 跨域被拒）→ 走下面的降级
        markCloudUnavailable()
      } else {
        markCloudUnavailable()
      }
    } catch (err) {
      // 网络异常、超时或 SDK 加载失败 → 降级
      markCloudUnavailable()
    }
  }

  // 2. 云端不可用 → 本机存储
  setStorageMode('local')
  render(sortByNewest(loadLocal()))
  return true
}

/* ---------- 提交留言 ---------- */

function updateCounter() {
  counter.textContent = `${messageInput.value.length} / ${MAX_MESSAGE}`
}

messageInput.addEventListener('input', updateCounter)

form.addEventListener('submit', async (e) => {
  e.preventDefault()

  const name = nameInput.value.trim()
  const message = messageInput.value.trim()

  if (!name) {
    setStatus('请先填写昵称', 'is-error')
    nameInput.focus()
    return
  }
  if (!message) {
    setStatus('还没有写下留言内容', 'is-error')
    messageInput.focus()
    return
  }

  submitBtn.disabled = true
  setStatus('正在保存……')

  const payload = {
    name: name.slice(0, MAX_NAME),
    message: message.slice(0, MAX_MESSAGE),
  }

  let created = null
  let savedToCloud = false

  // 1. 先尝试云端（已知不可用则直接跳过）
  if (!cloudUnavailable) {
    try {
      const client = await initCloud()
      if (client) {
        const { data, error } = await withTimeout(
          client.database
            .from(TABLE)
            .insert(payload)
            .select('id, name, message, created_at'),
          CLOUD_TIMEOUT
        )

        if (!error && Array.isArray(data) && data[0]) {
          created = data[0]
          savedToCloud = true
          setStorageMode('cloud')
        } else {
          markCloudUnavailable()
        }
      } else {
        markCloudUnavailable()
      }
    } catch (err) {
      // 云端异常或超时 → 走下面的降级
      markCloudUnavailable()
    }
  }

  // 2. 云端失败 → 写入本机
  if (!created) {
    created = {
      id: 'local-' + Date.now(),
      name: payload.name,
      message: payload.message,
      created_at: new Date().toISOString(),
    }
    const list = loadLocal()
    list.unshift(created)
    const ok = saveLocal(list)
    setStorageMode('local')
    if (!ok) {
      setStatus('浏览器不允许保存留言，请换用其他浏览器再试', 'is-error')
      submitBtn.disabled = false
      return
    }
  }

  justSubmittedId = created.id

  // 重新读取全部留言，保证顺序与存储一致、新留言置顶
  await loadMessages()

  // 提交后清空两个输入框，避免下一位访客看到上一个人的昵称
  nameInput.value = ''
  messageInput.value = ''
  updateCounter()
  submitBtn.disabled = false

  if (savedToCloud) {
    setStatus('留言已写下，感谢你的到来', 'is-ok')
  } else {
    setStatus('留言已保存在这台设备上', 'is-ok')
  }
})

/* ---------- 打开 / 关闭留言墙 ---------- */

let loadedOnce = false

function openGuestbook() {
  if (!guestbookEl) return
  guestbookEl.classList.add('is-open')
  guestbookEl.setAttribute('aria-hidden', 'false')
  document.body.classList.add('guestbook-open')
  guestbookEl.scrollTop = 0

  // 每次打开都重新读取，保证看到别人最新写下的留言
  loadMessages().then((ok) => {
    if (ok) loadedOnce = true
  })
}

function closeGuestbook() {
  if (!guestbookEl) return
  guestbookEl.classList.remove('is-open')
  guestbookEl.setAttribute('aria-hidden', 'true')
  document.body.classList.remove('guestbook-open')
}

if (entryBtn) {
  entryBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    openGuestbook()
  })
}

if (closeBtn) {
  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    closeGuestbook()
  })
}

if (backBtn) {
  backBtn.addEventListener('click', () => {
    closeGuestbook()
    window.scrollTo({ top: 0, behavior: 'instant' })
  })
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && guestbookEl?.classList.contains('is-open')) {
    closeGuestbook()
  }
})

/* ---------- 启动 ---------- */

// 读取上次是否已确认云端不可用，避免每次加载都等超时
restoreCloudUnavailable()

updateCounter()
if (guestbookEl?.classList.contains('is-open')) {
  loadMessages()
}
