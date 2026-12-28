/**
 * CloudBase 实现 —— 与 mock.js 保持完全一致的签名
 *
 * 所有业务数据经云函数访问，小程序端不直连数据库，也不做本地落盘（PRD 7.1）。
 * 云函数为 4 个物理函数 + action 分发（见 README 映射表），
 * 与 PRD 11 章的逻辑分组一一对应。
 */

function call(name, data = {}) {
  return new Promise((resolve) => {
    if (!wx.cloud) {
      resolve({ code: 500, message: '当前基础库不支持云开发' })
      return
    }
    wx.cloud
      .callFunction({ name, data })
      .then((res) => {
        const result = res.result || {}
        if (typeof result.code === 'undefined') resolve({ code: 0, data: result })
        else resolve(result)
      })
      .catch((err) => {
        console.error(`[cloud] ${name} 调用失败`, err)
        // 弱网策略：不落盘、不本地标记完成，仅提示重试（PRD 7.3）
        resolve({ code: 500, message: '网络异常，请稍后重试', error: String(err && err.errMsg) })
      })
  })
}

/* 后台请求统一入口：自动带上本地保存的教师口令。
   口令即权限，云函数核对通过就放行，不再依赖 users.role。 */
function adminCall(data = {}) {
  let password = ''
  try {
    const t = wx.getStorageSync('fm_admin_token')
    password = (t && t.password) || ''
  } catch (e) { /* ignore */ }
  return call('admin', { ...data, password })
}

module.exports = {
  /* ---------------- 认证与用户 ---------------- */
  login: async (payload) => {
    const res = await call('auth', { action: 'login', ...(payload || {}) })
    if (res.code === 0) {
      try {
        wx.setStorageSync('fm_session_v1', { at: Date.now(), openid: (res.data && res.data.session && res.data.session.openid) || '' })
      } catch (e) { /* ignore */ }
    }
    return res
  },
  updateProfile: (patch) => call('auth', { action: 'updateProfile', patch }),
  getUserProfile: () => call('auth', { action: 'profile' }),
  /* 云端会话是否存在，由云函数按 openid 判定；本地只判断有没有登录过 */
  hasSession: () => {
    try {
      return !!wx.getStorageSync('fm_session_v1')
    } catch (e) {
      return false
    }
  },
  clearSession: () => {
    try {
      wx.removeStorageSync('fm_session_v1')
    } catch (e) { /* ignore */ }
  },
  updatePreferences: (patch) => call('auth', { action: 'updatePreferences', patch }),
  optInSensitive: (value) => call('auth', { action: 'optInSensitive', value }),
  /* 订阅消息：用户每授权一次记一条下发额度（一次性订阅，用掉需再授权） */
  recordSubscribe: (delta) => call('auth', { action: 'recordSubscribe', delta: delta || 1 }),
  /* V1：解锁等级（分数不落库，只持久化等级） */
  claimLevel: async (level) => {
    const res = await call('auth', { action: 'claimLevel', level })
    if (res.code === 0) {
      try {
        const g = getApp().globalData
        if (g && g.user) g.user.level = level
      } catch (e) { /* ignore */ }
    }
    return res
  },

  /* ---------------- 学习 ---------------- */
  getLevels: () => call('study', { action: 'levels' }),
  getLessons: (level) => call('study', { action: 'lessons', level }),
  getFlashcards: (lessonId) => call('study', { action: 'flashcards', lessonId }),
  /* 学习模块用：按 column（word/phrase）+ level 取卡 */
  getModuleCards: (column, level) => call('study', { action: 'moduleCards', column, level }),
  submitReview: (cardId, known) => call('study', { action: 'review', cardId, known }),
  /* 及时复习：真实待复习卡片（首页计数与复习页共用，保证数字一致） */
  getDueCards: (limit) => call('study', { action: 'dueCards', limit }),

  checkin: () => call('study', { action: 'checkin' }),
  getTodaySummary: () => call('study', { action: 'summary' }),
  getCheckins: () => call('study', { action: 'checkins' }),

  /* ---------------- 真实语料 ---------------- */
  getAuthenticCorpora: (params) => call('corpus', { action: 'list', ...params }),
  getCorpusDetail: (id) => call('corpus', { action: 'detail', id }),
  dailyCorpus: () => call('corpus', { action: 'daily' }),
  /* 语法点（教师可在后台编辑，学员端只读） */
  getGrammarPoints: (lv) => call('corpus', { action: 'grammarList', lv }),
  /* 发音规则音频（教师录制 / 预生成，学员端只读） */
  getPronRules: () => call('corpus', { action: 'pronRules' }),
  /* 26 个字母的发音（V1.1.3） */
  getAlphaLetters: () => call('corpus', { action: 'alphaLetters' }),

  /* ---------------- 管理端 ---------------- */
  /* 口令即权限：把教师口令带给云函数核对，登录时用 whoami 取回角色。
     口令存在本地，后续每次后台请求都带上，避免刷新/重进后又变回 403。 */
  adminLogin: async (password) => {
    const res = await call('admin', { action: 'whoami', password })
    if (res.code === 0) {
      const role = (res.data && res.data.role) || 'admin'
      try {
        wx.setStorageSync('fm_admin_token', { password, role, at: Date.now() })
      } catch (e) { /* ignore */ }
      return { code: 0, data: { role, name: role === 'super_admin' ? '超级管理员' : '教师账号' } }
    }
    if (res.code === 403) return { code: 401, message: '口令不正确' }
    return res
  },
  isAdmin: () => {
    try {
      return !!wx.getStorageSync('fm_admin_token')
    } catch (e) {
      return false
    }
  },
  adminPassword: () => {
    try {
      const t = wx.getStorageSync('fm_admin_token')
      return (t && t.password) || ''
    } catch (e) {
      return ''
    }
  },
  adminRole: () => {
    try {
      const t = wx.getStorageSync('fm_admin_token')
      return (t && t.role) || 'admin'
    } catch (e) {
      return 'admin'
    }
  },
  adminDashboard: () => adminCall({ action: 'dashboard' }),
  adminListCorpora: (params) => adminCall({ action: 'list', ...params }),
  adminGetCorpus: (id) => adminCall({ action: 'get', id }),
  adminSaveCorpus: (payload) => adminCall({ action: 'save', payload }),
  adminDeleteCorpus: (id) => adminCall({ action: 'remove', id }),
  adminAdvanceStatus: (id, decision, comment) =>
    adminCall({ action: 'review', id, decision, comment }),
  adminListUsers: () => adminCall({ action: 'users' }),
  /* 语法点 */
  adminListGrammar: (lv) => adminCall({ action: 'grammarList', lv }),
  adminGetGrammar: (id) => adminCall({ action: 'grammarGet', id }),
  adminSaveGrammar: (payload) => adminCall({ action: 'grammarSave', payload }),
  adminDeleteGrammar: (id) => adminCall({ action: 'grammarRemove', id }),
  adminReviewGrammar: (id, decision) => adminCall({ action: 'grammarReview', id, decision }),
  /* 一键放行：kind = 'card' | 'grammar' */
  adminApproveAll: (kind) => adminCall({ action: 'approveAll', kind }),
  /* 音频：教师逐条录制并上传 */
  /* 闪卡管理（教师端轻量版） */
  adminListCards: () => adminCall({ action: 'cardList' }),
  adminGetCard: (id) => adminCall({ action: 'cardGet', id }),
  adminSaveCard: (payload) => adminCall({ action: 'cardSave', ...payload }),
  adminDeleteCard: (id) => adminCall({ action: 'cardRemove', id }),
  adminReviewCard: (id, decision) => adminCall({ action: 'cardReview', id, decision }),
  adminAudioList: () => adminCall({ action: 'audioList' }),
  adminSaveAudio: (kind, id, audio) => adminCall({ action: 'audioSave', kind, id, audio }),
  adminRemoveUser: (id) => adminCall({ action: 'removeUser', id }),
  adminListAdmins: () => adminCall({ action: 'listAdmins' }),

  /** 真云模式下没有「重置演示数据」这个概念 */
  resetMockData: async () => ({ code: 403, message: '真云模式不支持重置' }),
}
