import { defineStore } from 'pinia'
import mitt from 'mitt'

/** 默认中心点 */
export const DEFAULT_CENTER = { lng: 106.45032694702266, lat: 29.53488196544536 }

/** 地图事件总线：用于在 store 与具体地图实现之间解耦通信 */
export const mapEvents = mitt()

export const useMapStore = defineStore('map', {
  state: () => ({
    /** 地图中心（当前位置） */
    center: { ...DEFAULT_CENTER },
    /** 是否成功定位 */
    located: false,
    /** 点位数据 */
    points: [],
    /** 左侧面板搜索关键字 */
    searchKeyword: '',
    /** 当前选中的点位 */
    activePoint: null,
    /** 框选（圆形圈选）命中的点位 */
    selectedPoints: []
  }),

  getters: {
    /** 按关键字过滤后的点位 */
    filteredPoints: (state) => {
      const kw = state.searchKeyword.trim().toLowerCase()
      if (!kw) return state.points
      return state.points.filter(
        (p) =>
          p.name.toLowerCase().includes(kw) ||
          (p.address || '').toLowerCase().includes(kw)
      )
    },
    selectedPoint: (state) =>
      state.points.find((p) => p.id === state.selectedId) || null
  },

  actions: {
    setPoints(points) {
      this.points = points
    },
    setCenter(lng, lat) {
      this.center = { lng, lat }
    },
    setLocated(val) {
      this.located = val
    },
    /** 左侧列表选中 */
    selectPoint(id) {
      const point = this.points.find((p) => p.id === id)
      mapEvents.emit('selectPoint', point)
    },
    setActivePoint(point) {
      this.activePoint = point
    },
    closeActivePanel() {
      this.activePoint = null
    },
    /** 设置圆形框选命中的点位 */
    setSelectedPoints(points) {
      this.selectedPoints = points
    },
    /** 清空圆形框选结果 */
    clearSelectedPoints() {
      this.selectedPoints = []
    },
    /** 获取当前位置，失败时显示默认（使用 HTML5 Geolocation） */
    locateCurrent() {
      return new Promise((resolve) => {
        const fallback = (msg) => {
          this.setCenter(DEFAULT_CENTER.lng, DEFAULT_CENTER.lat)
          this.setLocated(false)
          resolve({ ...DEFAULT_CENTER, msg })
        }

        if (!('geolocation' in navigator)) {
          fallback('当前环境不支持定位，使用默认位置')
          return
        }

        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const lng = Number(pos.coords.longitude.toFixed(6))
            const lat = Number(pos.coords.latitude.toFixed(6))
            this.setCenter(lng, lat)
            this.setLocated(true)
            resolve({ lng, lat })
          },
          () => fallback('未获取到当前位置，使用默认位置'),
          { enableHighAccuracy: true, timeout: 10000 }
        )

        // 5s 超时保护
        setTimeout(() => {
          if (!this.located) fallback('定位超时，使用默认位置')
        }, 5000)
      })
    }
  }
})
