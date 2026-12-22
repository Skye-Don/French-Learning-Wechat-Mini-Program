// 学习提醒设置（V1.1.7：已接入一次性订阅消息）
// 真实推送 = 用户在「我的」页授权 → 云端记录额度 → 定时云函数按 reminder_time 下发。
// 本页面是旧版独立设置页，未注册进 app.json；保留并与真云 API 对齐，避免误用时报错。
const api = require("../../services/api");

Page({
  data: {
    enabled: false,
    time: "20:00",
    goal: 20,
    saving: false,
  },

  onLoad() {
    api.getUserProfile().then((res) => {
      const p = (res && res.data && res.data.prefs) || {};
      this.setData({
        enabled: !!p.reminder_enabled,
        time: p.reminder_time || "20:00",
        goal: p.daily_goal || 20,
      });
    }).catch((err) => wx.showToast({ title: (err && err.message) || "读取失败", icon: "none" }));
  },

  onToggle() {
    this.setData({ enabled: !this.data.enabled });
  },

  onTimeChange(e) {
    this.setData({ time: e.detail.value });
  },

  onGoalInput(e) {
    this.setData({ goal: Number(e.detail.value) || 20 });
  },

  onSave() {
    if (this.data.saving) return;
    this.setData({ saving: true });
    api.updatePreferences({
      reminder_enabled: this.data.enabled,
      reminder_time: this.data.time,
      daily_goal: this.data.goal,
    })
      .then((res) => {
        if (res && res.code === 0) {
          wx.showToast({ title: "设置已保存", icon: "success" });
          setTimeout(() => wx.navigateBack(), 600);
        } else {
          this.setData({ saving: false });
        }
      })
      .catch((err) => {
        this.setData({ saving: false });
        wx.showToast({ title: (err && err.message) || "保存失败", icon: "none" });
      });
  },
});
