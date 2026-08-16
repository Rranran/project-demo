<template>
  <div class="map-wrapper" v-loading="loading" element-loading-text="正在加载地图...">
    <div id="map-container" ref="mapContainer" class="map-container"></div>

    <!-- 定位状态提示 -->
    <div v-if="locateTip" class="locate-tip">
      <el-icon class="tip-icon"><LocationFilled /></el-icon>
      {{ locateTip }}
    </div>

    <!-- 左侧点位列表面板 -->
    <LeftPanel />

    <!-- 右侧点位详情面板 -->
    <RightPanel />
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import LeftPanel from '@/components/LeftPanel.vue'
import RightPanel from '@/components/RightPanel.vue'
import { useMapStore, mapEvents } from '@/stores/map'
import { loadAMap } from '@/utils/amap'
import { generatePoints } from '@/utils/points'

const AMAP_KEY = import.meta.env.VITE_AMAP_KEY

const mapContainer = ref(null)
const locateTip = ref('')
const store = useMapStore()

let amap = null
let map = null
const markers = []

/** 初始化地图 */
async function initMap() {
  if (!AMAP_KEY || AMAP_KEY.includes('你的')) {
    locateTip.value = ''
    ElMessage.error('请先在 .env 文件中配置 VITE_AMAP_KEY（高德地图 Key）')
    return
  }

  try {
    amap = await loadAMap(AMAP_KEY)
  } catch (e) {
    ElMessage.error(e.message)
    return
  }

  const { lng, lat, msg } = await store.locateCurrent(true)
  locateTip.value = msg
  map = new amap.Map(mapContainer.value, {
    zoom: 14,
    center: [lng, lat],
    viewMode: '2D',
    mapStyle: 'amap://styles/normal'
  })
  const centerMaker = new amap.Marker({
    position: [lng, lat],
    content: (() => {
      const div = document.createElement('div')
      div.className = 'map-center-marker'
      div.dataset.id = 'center'
      div.title = '中心'
      div.textContent = '中心'
      return div
    })(),
    offset: new amap.Pixel(-14, -14),
    zIndex: 100
  })
  map.add(centerMaker)

  // 生成并渲染 100 个点位
  const points = generatePoints(store.center.lng, store.center.lat, 100)
  store.setPoints(points)
  renderMarkers(points)
  mapEvents.on('selectPoint', handleSelectFromEvent)
}

/** 渲染所有点位 marker */
function renderMarkers(points) {
  points.forEach((p) => {
    const marker = new amap.Marker({
      position: [p.lng, p.lat],
      content: createMarkerContent(p),
      offset: new amap.Pixel(-14, -14),
      zIndex: 100
    })
    marker.on('click', () => {
      store.setActivePoint(p)
    })
    map.add(marker)
    markers.push(marker)
  })
}

/** 生成点位 marker 的 DOM 内容 */
function createMarkerContent(p) {
  const div = document.createElement('div')
  div.className = 'map-point-marker'
  div.dataset.id = p.id
  div.title = p.name
  div.textContent = p.id.replace('p', '')
  return div
}

/** 响应左侧列表 selectPoint 事件：平移到该点 */
function handleSelectFromEvent(point) {
  if (!point) return
  const bounds = map.getBounds() // 获取当前屏幕的边界范围
  const lngLat = new AMap.LngLat(point.lng, point.lat)
  const isInView = bounds.contains(lngLat) // 判断点位是否在屏幕范围内
  if (isInView) {
    map.panTo(lngLat, 100)
  } else {
    map.setCenter(lngLat)
  }
  store.setActivePoint(point)
}

/** 选中点位变化时，同步 marker 放大/还原 */
watch(
  () => store.activePoint,
  (point) => {
    markers.forEach((marker) => {
      const dom = marker.getContent()
      if (dom && dom.dataset) {
        dom.classList.toggle('is-active', dom.dataset.id === point.id)
      }
    })
  }
)
const loading = ref(false)
onMounted(async () => {
  loading.value = true
  await initMap()
  loading.value = false
})

onBeforeUnmount(() => {
  if (map) map.destroy()
  store.$reset()
})
</script>

<style scoped>
.map-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.map-container {
  width: 100%;
  height: 100%;
}

.locate-tip {
  position: absolute;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 999;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
  font-size: 13px;
  color: #606266;
}

.tip-icon {
  color: #409eff;
}
</style>

<style>
/* ===== 地图点位 Marker 样式 ===== */
.map-point-marker {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #409eff;
  color: #fff;
  font-size: 10px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid #fff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
  cursor: pointer;
  transition:
    transform 0.3s ease,
    background-color 0.3s ease;
  transform-origin: center center;
  user-select: none;
}

.map-center-marker {
  background: #f00;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  color: #fff;
  font-size: 10px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid #fff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
}

.map-point-marker:hover {
  background: #66b1ff;
}

.map-point-marker.is-active {
  background: #f56c6c;
  transform: scale(1.5);
  z-index: 999;
  box-shadow: 0 4px 12px rgba(245, 108, 108, 0.6);
}
</style>
