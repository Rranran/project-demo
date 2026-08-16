<template>
  <div class="map-wrapper" v-loading="loading" element-loading-text="正在加载地图...">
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
      <div>1.按住 Ctrl + 鼠标 框选点位，按 Esc 退出框选</div>
      <div>2.右键进行路径规划，按 Esc 退出</div>
    </div>

    <!-- 右键菜单：点位操作 -->
    <div
      v-if="contextMenu.visible"
      class="context-menu"
      :style="{ left: contextMenu.x + 'px', top: contextMenu.y + 'px' }"
      @click.stop
    >
      <div class="context-menu__title">
        {{ contextMenu.point?.name }}
      </div>
      <div class="context-menu__item" @click="setPathPoint('start')">设为起点</div>
      <div class="context-menu__item" @click="setPathPoint('end')" v-if="startPoint">设为终点</div>
      <div class="context-menu__item context-menu__item--cancel" @click="hideContextMenu">取消</div>
    </div>

    <!-- 路径规划状态提示 -->
    <div v-if="routeTip" class="route-tip">{{ routeTip }}</div>
  </div>
</template>

<script setup>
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
import { LineString } from 'ol/geom'
import 'ol/ol.css'
import XYZ from 'ol/source/XYZ'
import LeftPanel from '../../components/LeftPanel.vue'
import RightPanel from '../../components/RightPanel.vue'
import { useMapStore, mapEvents } from '../../stores/map'
import { generatePoints } from '../../utils/points'
import { ElMessage } from 'element-plus'
const AMAP_KEY = import.meta.env.VITE_AMAP_REST_KEY
const store = useMapStore()

let map = null
let vectorSource = null

/** 框选圆图层（独立图层，避免和标点混淆） */
let selectSource = null

/** 路径图层（独立图层，绘制规划路线） */
let routeSource = null

/** 框选圆心 */
let selectCenter = null // 圆心坐标 [x, y]（地图投影坐标）

// 模式 selecting, route
let mode = ''

/** 定位提示文案*/
const locateTip = ref('')

const startPoint = ref(null)
const endPoint = ref(null)

/** 右键菜单状态 */
const contextMenu = ref({ visible: false, x: 0, y: 0, point: null })

/** 路径规划提示文案 */
const routeTip = ref('')

function setFeatureStyle(feature, status) {
  //  status : normal, active, selected，start, end
  const style = {
    //选中： 红色+放大
    active: {
      radius: 20,
      circlrFill: '#f56c6c',
      stroke: 3,
      text: String(feature.get('idNum')),
      font: 'bold 13px sans-serif',
      zIndex: 100
    },
    // 框选命中点位样式（橙色描边）
    selected: {
      radius: 14,
      circlrFill: '#e6a23c',
      stroke: 2,
      text: String(feature.get('idNum')),
      font: '10px sans-serif',
      zIndex: 100
    },
    // 起点：绿色
    start: {
      radius: 18,
      circlrFill: '#67c23a',
      stroke: 3,
      text: '起',
      font: 'bold 13px sans-serif',
      zIndex: 100
    },
    // 终点 红色
    end: {
      radius: 18,
      circlrFill: '#f56c6c',
      stroke: 3,
      text: '终',
      font: 'bold 13px sans-serif',
      zIndex: 100
    }
  }[status] || {
    radius: 14,
    circlrFill: '#409eff',
    stroke: 2,
    text: String(feature.get('idNum')),
    font: '10px sans-serif'
  }
  return new Style({
    zIndex: style.zIndex,
    image: new CircleStyle({
      radius: style.radius,
      fill: new Fill({ color: style.circlrFill }),
      stroke: new Stroke({ color: '#ffffff', width: style.stroke })
    }),
    text: new Text({
      text: style.text,
      fill: new Fill({ color: '#ffffff' }),
      font: style.font
    })
  })
}

/** 初始化地图 */
async function initMap() {
  const { lng, lat, msg } = await store.locateCurrent(true)

  // openlayer: WGS-84（经纬度直接渲染，矢量瓦片基于 EPSG:3857）
  // 高德：GCJ-02（火星坐标系，矢量瓦片基于 EPSG:3857）
  const center = fromLonLat([lng, lat])
  locateTip.value = msg
  console.log(lng, lat, center)

  const centerFeature = new Feature({
    geometry: new Point(center)
  })
  centerFeature.setStyle(
    new Style({
      zIndex: 1000,
      image: new CircleStyle({
        radius: 14,
        fill: new Fill({ color: '#ff0000' }),
        stroke: new Stroke({ color: '#ffffff', width: 2 })
      }),
      text: new Text({
        text: '中心',
        fill: new Fill({ color: '#ffffff' }),
        font: 'bold 13px sans-serif'
      })
    })
  )

  vectorSource = new VectorSource()

  // 框选圆图层
  selectSource = new VectorSource()

  // 路径图层
  routeSource = new VectorSource()

  map = new Map({
    target: 'map-container',
    layers: [
      new TileLayer({
        // 高德瓦片图层
        source: new XYZ({
          url: 'https://wprd0{1-4}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&style=7&x={x}&y={y}&z={z}'
        })
      }),
      // 中心点
      new VectorLayer({
        source: new VectorSource({
          features: [centerFeature]
        })
      }),
      // 矢量图层
      new VectorLayer({ source: vectorSource }),
      // 框选圆图层（置于最上层）
      new VectorLayer({ source: selectSource }),
      // 路径图层（最上层）
      new VectorLayer({ source: routeSource })
    ],
    view: new View({
      center,
      zoom: 14,
      maxZoom: 18
    }),
    controls: defaultControls({
      zoom: true,
      zoomOptions: {
        className: 'ol-costom-zoom',
        zoomInTipLabel: '放大',
        zoomOutTipLabel: '缩小'
      },
      rotate: false,
      attribution: false
    })
  })

  // 初始化点位
  const points = generatePoints(lng, lat, 100)
  store.setPoints(points)
  renderMarkers(points)

  // 地图点击
  map.on('singleclick', handleMapClick)
  // 右键点位 -> 弹出菜单
  map.getViewport().addEventListener('contextmenu', handleContextMenu)

  // 左侧列表选中 -> 平移并高亮
  mapEvents.on('selectPoint', handleSelectFromEvent)

  // 框选交互：ctrl + 鼠标拖拽画圆
  map.on('pointerdown', handlePointerDown)
  map.on('pointermove', handlePointerMove)
  map.on('pointerup', handlePointerUp)
  // 按 Esc 取消框选 / 关闭菜单
  window.addEventListener('keydown', handleKeyDown)
  watch(
    () => store.activePoint,
    (point) => syncActiveStyle(point)
  )
  // 监听起终点变化，刷新点位显隐与高亮
  watch(
    () => [startPoint.value, endPoint.value],
    () => syncRouteState()
  )
}

/** 渲染所有点位 */
function renderMarkers(points) {
  points.forEach((p) => addFeature(p))
}

/** 地图点击事件：命中点位则打开详情 */
function handleMapClick(evt) {
  // 关闭面板
  hideContextMenu()
  // 处于框选/路径规划状态，不响应点击事件
  if (mode) return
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
    feature.setStyle(setFeatureStyle(feature, fid === id ? 'active' : 'normal'))
  })
}

/** 右键菜单：命中点位则显示菜单 */
function handleContextMenu(evt) {
  evt.preventDefault()
  const pixel = map.getEventPixel(evt)
  const feature = map.forEachFeatureAtPixel(pixel, (f) => f)
  if (!feature) {
    hideContextMenu()
    return
  }
  const point = feature.get('point')
  if (!point) {
    hideContextMenu()
    return
  }
  contextMenu.value = {
    visible: true,
    x: evt.clientX,
    y: evt.clientY,
    point
  }
}

/** 关闭右键菜单 */
function hideContextMenu() {
  contextMenu.value.visible = false
  contextMenu.value.point = null
}

/** 设置路径点位 */
function setPathPoint(type) {
  const point = contextMenu.value.point
  if (!point) return
  // 取消选中的点位
  store.setActivePoint(null)
  // 选项状态
  if (mode === 'selecting' || mode === 'selected') {
    // 模拟 Esc 按键，清除框选状态
    handleKeyDown({ key: 'Escape' })
  }
  mode = 'route'
  if (type === 'end') {
    endPoint.value = point
  } else {
    startPoint.value = point
  }
  hideContextMenu()
}

/**
 * 根据起终点刷新：点位显隐、高亮、路径规划
 * - 只有起点：高亮起点，显示全部点位
 * - 起点 + 终点：仅显示起终点，规划路径
 */
function syncRouteState() {
  const features = vectorSource.getFeatures()
  const startId = startPoint.value?.id
  const endId = endPoint.value?.id

  if (startId && endId) {
    // 仅显示起点与终点，其余暂时移出图层
    features.forEach((f) => {
      const fid = f.getId()
      if (fid === startId) {
        f.setStyle(setFeatureStyle(f, 'start'))
      } else if (fid === endId) {
        f.setStyle(setFeatureStyle(f, 'end'))
      } else {
        vectorSource.removeFeature(f)
      }
    })
    planRoute(startPoint.value, endPoint.value)
  } else if (startId) {
    // 仅高亮起点，保留所有点位
    features.forEach((f) => {
      const fid = f.getId()
      f.setStyle(setFeatureStyle(f, fid === startId ? 'start' : 'normal'))
    })
    routeSource.clear()
  } else {
    // 无起点：还原所有点位与样式
    restoreAllFeatures()
  }
}

/** 还原全部点位（将之前被隐藏的重新加回） */
function restoreAllFeatures() {
  const currentIds = new Set(
    vectorSource.getFeatures().map((f) => {
      f.setStyle(setFeatureStyle(f, 'normal'))
      return f.getId()
    })
  )
  store.points.map((point) => {
    if (!currentIds.has(point.id)) {
      addFeature(point)
    }
  })
  routeSource.clear()
}

/** 新增单个点位 feature */
function addFeature(p) {
  const feature = new Feature({
    geometry: new Point(fromLonLat([p.lng, p.lat]))
  })
  feature.set('id', p.id)
  feature.set('idNum', p.id.replace('p', ''))
  feature.set('point', p)
  feature.setId(p.id)
  feature.setStyle(setFeatureStyle(feature))
  vectorSource.addFeature(feature)
}

/** 规划路径：优先调用 OSRM 公共路由服务，失败则退回直线 */
async function planRoute(start, end) {
  routeSource.clear()
  routeTip.value = '路径规划中…'
  try {
    const url =
      'https://restapi.amap.com/v3/direction/walking?' +
      new URLSearchParams({
        key: AMAP_KEY,
        origin: `${start.lng},${start.lat}`, // 起点经纬度
        destination: `${end.lng},${end.lat}` // 终点经纬度
      })
    const res = await fetch(url)
    const data = await res.json()
    if (data.status === '1' && data.route && data.route.paths.length > 0) {
      const result = (data.route.paths[0]?.steps || []).reduce(
        (acc, cur) => {
          const { polyline, distance, duration } = cur
          // 高德坐标是 GCJ-02，OpenLayers 默认使用 Web 墨卡托投影,需要使用 fromLonLat 进行转换
          const polylineCoords = polyline
            .split(';')
            .map((c) => fromLonLat(c.split(',').map(Number)))
          return {
            coordinates: [...acc.coordinates, ...polylineCoords],
            distance: acc.distance + Number(distance),
            duration: acc.duration + Number(duration)
          }
        },
        { coordinates: [], distance: 0, duration: 0 }
      )
      const lineFeature = new Feature({
        geometry: new LineString(result.coordinates)
      })
      lineFeature.setStyle(
        new Style({
          stroke: new Stroke({ color: '#ff9d00', width: 5 })
        })
      )
      routeSource.addFeature(lineFeature)
      const km = (result.distance / 1000).toFixed(2)
      const min = Math.round(result.duration / 60)
      routeTip.value = `路径已规划：约 ${km} km / ${min} 分钟`
      return
    }

    throw new Error('暂无路径')
  } catch (e) {
    ElMessage.error('路径获取失败，请重试')
  }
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
  mode = 'selecting'
  selectCenter = evt.coordinate
  selectSource.clear()
}

/** 鼠标移动：框选中实时绘制圆形（圆心固定，终点为半径） */
function handlePointerMove(evt) {
  if (mode !== 'selecting') return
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
  if (mode !== 'selecting') return
  mode = 'selected'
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
    f.setStyle(setFeatureStyle(f, f.getId() === activeId ? 'active' : 'selected'))
  })

  // 将圆内点位推送到 store
  const insidePoints = insideFeatures.map((f) => f.get('point'))
  store.setSelectedPoints(insidePoints)
}

/** Esc 取消框选，并还原被框选高亮的点位样式 */
function handleKeyDown(e) {
  if (e.key === 'Escape') {
    mode = ''
    if (selectSource.getFeatures().length) {
      // 清除框选
      selectSource.clear()
      store.clearSelectedPoints()
      syncActiveStyle(store.activePoint)
    }
    if (contextMenu.value.visible) {
      hideContextMenu()
    }
    // 清除路径
    startPoint.value = null
    endPoint.value = null
    routeTip.value = ''
  }
}
const loading = ref(false)
onMounted(async () => {
  loading.value = true
  await initMap()
  loading.value = false
})

onBeforeUnmount(() => {
  mapEvents.off('selectPoint', handleSelectFromEvent)
  window.removeEventListener('keydown', handleKeyDown)
  if (map) {
    map.getViewport().removeEventListener('contextmenu', handleContextMenu)
    map.setTarget(null)
  }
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
:deep(.ol-costom-zoom) {
  background-color: #fff;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
  padding: 4px 16px;
  border-radius: 16px;
  position: absolute;
  z-index: 1000;
  bottom: 16px;
  right: 16px;
  display: flex;
  gap: 10px;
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

.context-menu {
  position: fixed;
  z-index: 2000;
  min-width: 120px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
  overflow: hidden;
  user-select: none;
}

.context-menu__title {
  padding: 8px 12px;
  font-size: 12px;
  color: #909399;
  border-bottom: 1px solid #ebeef5;
  white-space: nowrap;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.context-menu__item {
  padding: 10px 16px;
  font-size: 14px;
  color: #303133;
  cursor: pointer;
  transition: background 0.15s ease;
}

.context-menu__item:hover {
  background: #f5f9ff;
  color: #409eff;
}

.context-menu__item--cancel:hover {
  background: #fef0f0;
  color: #f56c6c;
}

.route-tip {
  position: absolute;
  top: 16px;
  right: 12px;
  z-index: 999;
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
  font-size: 13px;
  color: #606266;
}
</style>
