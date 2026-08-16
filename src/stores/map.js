import { defineStore } from 'pinia'
import mitt from 'mitt'
import { wgs84ToGcj02 } from '@/utils/amap'

/** 默认中心点 */
export const DEFAULT_CENTER = { lng:106.450852 , lat: 29.534920 }

/** 地图事件总线：用于在 store 与具体地图实现之间解耦通信 */
export const mapEvents = mitt()

export const useMapStore = defineStore('map', {
  state: () => ({
    projection: 'wgs84',
    /** 地图中心（当前位置） */
    center: { ...DEFAULT_CENTER },
    /** 是否成功定位 */
    located: false,
    /** 点位数据 */
    points: [],
    /** 当前选中的点位 */
    activePoint: null,
    /** 框选（圆形圈选）命中的点位 */
    selectedPoints: [],
    /** 路径规划起点 */
    startPoint: null,
    /** 路径规划终点 */
    endPoint: null
  }),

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
    setProjection(val) {
      this.projection = val
    },
    /** 左侧列表选中 */
    selectPoint(point) {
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
    locateCurrent(needTransform = false) {
      this.setProjection(needTransform ? 'gcj02' : 'wgs84')
      return new Promise((resolve) => {
        const fallback = (msg) => {
          const [lng, lat] = needTransform ? wgs84ToGcj02(DEFAULT_CENTER.lng, DEFAULT_CENTER.lat) : [DEFAULT_CENTER.lng, DEFAULT_CENTER.lat]
          this.setCenter(lng, lat)
          this.setLocated(false)
          resolve({ lng, lat, msg })
        }

        if (!('geolocation' in navigator)) {
          fallback('当前环境不支持定位，使用默认位置')
          return
        }

        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const location = { lng: Number(pos.coords.longitude.toFixed(6)), lat: Number(pos.coords.latitude.toFixed(6))}
            const [lng, lat] = needTransform ? wgs84ToGcj02(location.lng, location.lat) : [location.lng, location.lat]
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
