<template>
  <div class="map-wrapper" v-loading="loading" element-loading-text="正在加载地图...">
    <div id="map-container" ref="mapContainer" class="map-container"></div>

    <!-- 定位状态提示 -->
    <div v-if="locateTip" class="locate-tip">
      <el-icon class="tip-icon"><LocationFilled /></el-icon>
      {{ locateTip }}
    </div>

    <!-- 左侧点位列表面板 -->
    <!-- <LeftPanel /> -->

    <!-- 右侧点位详情面板 -->
    <!-- <RightPanel /> -->
  </div>
</template>
<script setup>
import LeftPanel from '../../components/LeftPanel.vue'
import RightPanel from '../../components/RightPanel.vue'
import { useMapStore, mapEvents } from '@/stores/map'

import { Map, NavigationControl, TerrainControl, ScaleControl } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
const store = useMapStore()
const TIANDITU_KEY = import.meta.env.VITE_TIANDITU_API_KEY

const locateTip = ref('')
let map = null

function addControl() {}

/** 初始化地图 */
async function initMap() {
  const { lng, lat, msg } = await store.locateCurrent(false)
  locateTip.value = msg
  map = new Map({
    container: 'map-container',
    center: [lng, lat],
    maplibreLogo: false,
    zoom: 15,
    pitch: 20, // 控制地图倾斜角度（前后仰俯）
    bearing: 0, // 旋转角度,水平旋转（左右转）,0 默认状态，地图正北朝上
    maxPitch: 85, // 允许的最大倾斜角
    hash: true,
    style: {
      version: 8,
      sources: {
        // 天地图卫星影像底图
        'tianditu-img': {
          type: 'raster',
          tiles: [
            `https://t0.tianditu.gov.cn/DataServer?T=img_w&x={x}&y={y}&l={z}&tk=${TIANDITU_KEY}`,
            `https://t1.tianditu.gov.cn/DataServer?T=img_w&x={x}&y={y}&l={z}&tk=${TIANDITU_KEY}`,
            `https://t2.tianditu.gov.cn/DataServer?T=img_w&x={x}&y={y}&l={z}&tk=${TIANDITU_KEY}`,
            `https://t3.tianditu.gov.cn/DataServer?T=img_w&x={x}&y={y}&l={z}&tk=${TIANDITU_KEY}`
          ],
          tileSize: 256,
          maxzoom: 18,
          attribution: '© 天地图'
        },
        // 天地图中文标注
        'tianditu-label': {
          type: 'raster',
          tiles: [
            `https://t0.tianditu.gov.cn/DataServer?T=cia_w&x={x}&y={y}&l={z}&tk=${TIANDITU_KEY}`,
            `https://t1.tianditu.gov.cn/DataServer?T=cia_w&x={x}&y={y}&l={z}&tk=${TIANDITU_KEY}`,
            `https://t2.tianditu.gov.cn/DataServer?T=cia_w&x={x}&y={y}&l={z}&tk=${TIANDITU_KEY}`,
            `https://t3.tianditu.gov.cn/DataServer?T=cia_w&x={x}&y={y}&l={z}&tk=${TIANDITU_KEY}`
          ],
          tileSize: 256,
          maxzoom: 18
        },
        // 地形高程数据
        terrain: {
          type: 'raster-dem',
          url: 'https://tiles.mapterhorn.com/tilejson.json'
        },
        // 山体阴影（增强立体感）
        hillshade: {
          type: 'raster-dem',
          url: 'https://tiles.mapterhorn.com/tilejson.json'
        }
      },

      layers: [
        // 卫星影像层
        {
          id: 'tianditu-img-layer',
          type: 'raster',
          source: 'tianditu-img'
        },
        // 山体阴影层（叠加在影像上，增强地形起伏视觉效果）
        {
          id: 'hillshade-layer',
          type: 'hillshade',
          source: 'hillshade',
          paint: {
            'hillshade-exaggeration': 0.5,
            'hillshade-shadow-color': '#2c3e50',
            'hillshade-highlight-color': '#ffffff',
            'hillshade-accent-color': '#34495e'
          }
        },
        // 中文标注层（最上层）
        {
          id: 'tianditu-label-layer',
          type: 'raster',
          source: 'tianditu-label'
        }
      ],
      // 三维地形配置
      terrain: {
        source: 'terrain',
        exaggeration: 2 // 地形夸张系数调高，山城效果更明显
      }
    }
  })
  // 导航控件
  map.addControl(
    new NavigationControl({
      visualizePitch: true,
      showZoom: true,
      showCompass: true
    })
  )
  map.addControl(
    new TerrainControl({
      source: 'terrain',
      exaggeration: 1.5
    })
  )
  // 远景时夸张系数大（突出整体地形），近景时减小（避免建筑变形）
  map.on('zoom', () => {
    const zoom = map.getZoom()
    let exaggeration
    if (zoom < 10) {
      exaggeration = 2.5
    } else if (zoom < 13) {
      exaggeration = 2.0
    } else if (zoom < 15) {
      exaggeration = 1.5
    } else {
      exaggeration = 1.0 // 街道级别关闭夸张，保持真实比例
    }
    map.setTerrain({ source: 'terrain', exaggeration })
  })
}

const loading = ref(false)
onMounted(async () => {
  loading.value = true
  await initMap()
  loading.value = false
})

onBeforeUnmount(() => {
  map?.remove()
  map = null
})
</script>
<style lang="css" scoped>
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
</style>
