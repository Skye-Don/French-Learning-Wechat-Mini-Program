/**
 * FrançÉtude · 启动加载页组件
 *
 * 用法：
 *   <login-loading playing="{{playing}}" bind:finish="onFinish" />
 *
 * 两种进度模式：
 *   1) 模拟加载（默认）：value < 0，组件按 duration 自行推进进度
 *   2) 真实进度：把 value 设为 0~100，组件按外部值渲染（适合接管真实请求进度）
 *
 * 事件：
 *   bind:finish —— 加载完成。autoFadeOut 为 true 时，会在淡出动画结束后触发
 *                  （便于宿主无缝切页）；为 false 时进度满格立即触发。
 */
Component({
  options: {
    // 组件样式不外泄，避免污染宿主页面
    styleIsolation: 'isolated'
  },

  properties: {
    /** 是否播放动画（置 false 可暂停在静态帧） */
    playing: { type: Boolean, value: true },
    /** 外部真实进度 0~100；< 0 时使用内部模拟加载 */
    value: { type: Number, value: -1 },
    /** 模拟加载总时长（毫秒） */
    duration: { type: Number, value: 3000 },
    /** 加载完成后是否自动淡出（更贴近真实进首页的过渡） */
    autoFadeOut: { type: Boolean, value: true },
    /** 无障碍：静态模式，关闭全部动效 */
    reduced: { type: Boolean, value: false },
    title: { type: String, value: 'FrançÉtude' },
    slogan: { type: String, value: 'Apprendre le français comme un natif.' }
  },

  data: {
    _play: true,      // 动画开关（与 playing 同步，replay 时用于强制重置 CSS 动画）
    _done: false,     // 完成态（触发淡出）
    progress: 0,      // 用于 style="width:xx%"（可带小数）
    displayPct: 0     // 用于展示的整数百分比
  },

  observers: {
    'playing': function (v) {
      this.setData({ _play: v });
    },
    'value': function (v) {
      // 外部接管进度
      if (v >= 0) {
        this._stopTimer();
        this._apply(v);
      }
    },
    'reduced': function (on) {
      if (on) {
        this._stopTimer();
        this._apply(100);
      }
    }
  },

  lifetimes: {
    attached() {
      this._start();
    },
    detached() {
      this._stopTimer();
      if (this._fadeTimer) { clearTimeout(this._fadeTimer); this._fadeTimer = null; }
    }
  },

  methods: {
    /* ---------------- 内部：进度推进 ---------------- */

    _start() {
      this._stopTimer();

      if (this.data.reduced) {           // 静态模式：直接满格
        this._apply(100);
        return;
      }
      if (this.data.value >= 0) {        // 外部接管
        this._apply(this.data.value);
        return;
      }

      const TOTAL = Math.max(200, this.data.duration);
      const t0 = Date.now();

      // 小程序无 requestAnimationFrame，用 40ms 定时器（约 25fps）足够顺滑
      this._timer = setInterval(() => {
        const t = Math.min(1, (Date.now() - t0) / TOTAL);
        let v = (1 - Math.pow(1 - t, 2.2)) * 100;   // easeOut：先快后慢
        if (t > 0.03 && t < 0.9) v += (Math.random() - 0.5) * 0.9;  // 轻微抖动，更像真实加载
        v = Math.max(0, Math.min(100, v));

        if (t < 1) {
          this._apply(v);
        } else {
          this._apply(100);
          this._stopTimer();
          this._onDone();
        }
      }, 40);
    },

    _stopTimer() {
      if (this._timer) {
        clearInterval(this._timer);
        this._timer = null;
      }
    },

    _apply(v) {
      const pct = Math.round(v);
      if (v === this.data.progress && pct === this.data.displayPct) return;
      this.setData({ progress: v, displayPct: pct });
    },

    _onDone() {
      if (this._fadeTimer) { clearTimeout(this._fadeTimer); this._fadeTimer = null; }

      if (this.data.autoFadeOut) {
        this.setData({ _done: true });
        this._fadeTimer = setTimeout(() => {
          this._fadeTimer = null;
          this.triggerEvent('finish');
        }, 720);
      } else {
        this.triggerEvent('finish');
      }
    },

    /* ---------------- 对外方法 ---------------- */

    /** 重播：进度归零并重放动画（仅调试/预览用） */
    replay() {
      this._stopTimer();
      if (this._fadeTimer) { clearTimeout(this._fadeTimer); this._fadeTimer = null; }

      const shouldPlay = this.data.playing;
      this.setData({ progress: 0, displayPct: 0, _done: false, _play: false });

      // 摘掉再挂上 is-playing，强制浏览器重置 CSS 动画
      wx.nextTick(() => {
        this.setData({ _play: shouldPlay });
        if (shouldPlay) this._start();
      });
    }
  }
});
