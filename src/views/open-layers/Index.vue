<template>
  <div class="home">
    <div id="map-container" ref="mapContainer" class="map-container"></div>

    <!-- 左侧点位列表面板 -->
    <LeftPanel />

    <!-- 右侧点位详情面板 -->
    <RightPanel />

    <!-- 定位提示 -->
    <div v-if="locateTip" class="locate-tip">
      <span class="tip-icon">📍</span>
      <span>{{ locateTip }}</span>
    </div>

    <!-- 框选提示 -->
    <div class="select-tip">
      按住 Ctrl + 鼠标拖拽：以起点为圆心、终点为半径圈选点位，按 Esc 退出框选
    </div>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import Map from 'ol/Map'
import View from 'ol/View'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import Circle from 'ol/geom/Circle'
import { Style, Circle as CircleStyle, Fill, Stroke, Text } from 'ol/style'
import { fromLonLat } from 'ol/proj'
import { defaults as defaultControls } from 'ol/control'
import { getArea } from 'ol/extent'
import 'ol/ol.css'
import XYZ from 'ol/source/XYZ'

import LeftPanel from '../../components/LeftPanel.vue'
import RightPanel from '../../components/RightPanel.vue'
import { useMapStore, mapEvents } from '../../stores/map'
import { generatePoints } from '../../utils/points'

const store = useMapStore()

let map = null
let vectorSource = null

/** 框选圆图层（独立图层，避免和标点混淆） */
let selectSource = null

/** 框选交互状态 */
let selecting = false
let selectCenter = null // 圆心坐标 [x, y]（地图投影坐标）

/** 定位提示文案（原代码使用但未定义） */
const locateTip = ref('')

/** 普通点位样式 */
function normalStyle(feature) {
  return new Style({
    image: new CircleStyle({
      radius: 14,
      fill: new Fill({ color: '#409eff' }),
      stroke: new Stroke({ color: '#ffffff', width: 2 })
    }),
    text: new Text({
      text: String(feature.get('idNum')),
      fill: new Fill({ color: '#ffffff' }),
      font: '10px sans-serif'
    })
  })
}

/** 选中点位样式（放大 + 红色） */
function activeStyle(feature) {
  return new Style({
    image: new CircleStyle({
      radius: 20,
      fill: new Fill({ color: '#f56c6c' }),
      stroke: new Stroke({ color: '#ffffff', width: 2 })
    }),
    text: new Text({
      text: String(feature.get('idNum')),
      fill: new Fill({ color: '#ffffff' }),
      font: 'bold 12px sans-serif'
    })
  })
}

/** 初始化地图 */
async function initMap() {
  const { lng, lat, msg } = await store.locateCurrent()

  const center = fromLonLat([store.center.lng, store.center.lat])
  locateTip.value = msg

  vectorSource = new VectorSource()

  // 框选圆图层
  selectSource = new VectorSource()

  map = new Map({
    target: 'map-container',
    layers: [
      new TileLayer({
        // 高德瓦片图层
        source: new XYZ({
          url: 'https://wprd0{1-4}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&style=7&x={x}&y={y}&z={z}'
        })
      }),
      // 矢量图层
      new VectorLayer({ source: vectorSource }),
      // 框选圆图层（置于最上层）
      new VectorLayer({ source: selectSource })
    ],
    view: new View({ center, zoom: 14 }),
    controls: defaultControls({ zoom: true, rotate: false, attribution: false })
  })

  // 初始化点位
  const points = generatePoints(lng, lat, 100)
  store.setPoints(points)
  renderMarkers(points)

  // 点击点位 -> 打开右侧详情面板
  map.on('singleclick', handleMapClick)
  // 左侧列表选中 -> 平移并高亮
  mapEvents.on('selectPoint', handleSelectFromEvent)

  // 框选交互：ctrl + 鼠标拖拽画圆
  map.on('pointerdown', handlePointerDown)
  map.on('pointermove', handlePointerMove)
  map.on('pointerup', handlePointerUp)
  // 按 Esc 取消框选
  window.addEventListener('keydown', handleKeyDown)
  watch(
    () => store.activePoint,
    (point) => syncActiveStyle(point)
  )
}

/** 渲染所有点位 */
function renderMarkers(points) {
  points.forEach((p) => {
    const feature = new Feature({
      geometry: new Point(fromLonLat([p.lng, p.lat]))
    })
    feature.set('id', p.id)
    feature.set('idNum', p.id.replace('p', ''))
    feature.set('point', p)
    feature.setId(p.id)
    feature.setStyle(normalStyle(feature))
    vectorSource.addFeature(feature)
  })
}

/** 地图点击事件：命中点位则打开详情 */
function handleMapClick(evt) {
  const feature = map.forEachFeatureAtPixel(evt.pixel, (f) => f)
  if (feature) {
    const point = feature.get('point')
    if (point) store.setActivePoint(point)
  } else {
    store.closeActivePanel()
  }
}

/** 响应左侧列表 selectPoint 事件：平移到该点 */
function handleSelectFromEvent(point) {
  if (!point) return
  map.getView().animate({ center: fromLonLat([point.lng, point.lat]), duration: 500 })
  store.setActivePoint(point)
}

/** 同步选中样式 */
function syncActiveStyle(point) {
  const id = point?.id || ''
  const features = vectorSource.getFeatures()
  features.forEach((feature) => {
    const fid = feature.getId()
    feature.setStyle(fid === id ? activeStyle(feature) : normalStyle(feature))
  })
}

/** 框选圆样式 */
function selectCircleStyle() {
  return new Style({
    stroke: new Stroke({ color: '#f56c6c', width: 2, lineDash: [6, 4] }),
    fill: new Fill({ color: 'rgba(245, 108, 108, 0.12)' })
  })
}

/** 计算两点（地图投影坐标）间的距离，作为圆半径 */
function radiusBetween(a, b) {
  const dx = a[0] - b[0]
  const dy = a[1] - b[1]
  return Math.sqrt(dx * dx + dy * dy)
}

/** 鼠标按下：若按住 Ctrl 则进入框选状态，记录圆心 */
function handlePointerDown(evt) {
  if (!evt.originalEvent.ctrlKey) return
  selecting = true
  selectCenter = evt.coordinate
  selectSource.clear()
}

/** 鼠标移动：框选中实时绘制圆形（圆心固定，终点为半径） */
function handlePointerMove(evt) {
  if (!selecting) return
  const radius = radiusBetween(selectCenter, evt.coordinate)
  const circleFeature = new Feature({
    geometry: new Circle(selectCenter, radius)
  })
  circleFeature.setStyle(selectCircleStyle())
  selectSource.clear()
  selectSource.addFeature(circleFeature)
}

/** 鼠标松开：结束框选，计算圆内点位并高亮 */
function handlePointerUp(evt) {
  if (!selecting) return
  selecting = false
  const radius = radiusBetween(selectCenter, evt.coordinate)

  // 以圆心 + 半径构造圆形几何，使用几何的 intersectsCoordinate 判断点位是否落入
  const circleGeom = new Circle(selectCenter, radius)
  const insideFeatures = vectorSource.getFeatures().filter((f) => {
    const geom = f.getGeometry()
    return geom && circleGeom.intersectsCoordinate(geom.getCoordinates())
  })

  // 高亮圆内点位（同时保留 activePoint 的红色高亮）
  const activeId = store.activePoint?.id
  insideFeatures.forEach((f) => {
    f.setStyle(f.getId() === activeId ? activeStyle(f) : selectedStyle(f))
  })

  // 将圆内点位推送到 store
  const insidePoints = insideFeatures.map((f) => f.get('point'))
  store.setSelectedPoints(insidePoints)
}

/** 框选命中点位样式（橙色描边） */
function selectedStyle(feature) {
  return new Style({
    image: new CircleStyle({
      radius: 16,
      fill: new Fill({ color: '#e6a23c' }),
      stroke: new Stroke({ color: '#ffffff', width: 2 })
    }),
    text: new Text({
      text: String(feature.get('idNum')),
      fill: new Fill({ color: '#ffffff' }),
      font: '10px sans-serif'
    })
  })
}

/** Esc 取消框选，并还原被框选高亮的点位样式 */
function handleKeyDown(e) {
  if (e.key === 'Escape' && (selecting || selectSource.getFeatures().length)) {
    selecting = false
    selectSource.clear()
    store.clearSelectedPoints()
    syncActiveStyle(store.activePoint)
  }
}

onMounted(initMap)

onBeforeUnmount(() => {
  mapEvents.off('selectPoint', handleSelectFromEvent)
  window.removeEventListener('keydown', handleKeyDown)
  if (map) map.setTarget(null)
  store.$reset()
})
</script>

<style scoped>
.home {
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

.select-tip {
  position: absolute;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 999;
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
  font-size: 13px;
  color: #606266;
  pointer-events: none;
}
</style>
