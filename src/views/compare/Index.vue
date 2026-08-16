<template>
  <div class="compare-page">
    <div class="page-header">
      <h2 class="page-title">主流地图库对比</h2>
    </div>

    <el-card class="table-card" shadow="never">
      <el-table :data="tableData" border :header-cell-style="headerStyle" class="compare-table">
        <!-- 维度列（首列固定） -->
        <el-table-column prop="dimension" label="对比维度" width="140" fixed :resizable="false">
          <template #default="{ row }">
            <span class="dimension-label">{{ row.dimension }}</span>
          </template>
        </el-table-column>

        <!-- 四个地图列 -->
        <el-table-column v-for="map in maps" :key="map.key" :label="map.label" min-width="230">
          <template #header>
            <div class="map-header">
              <span class="map-name">{{ map.label }}</span>
              <el-tag :type="map.tagType" size="small" effect="plain">
                {{ map.tag }}
              </el-tag>
            </div>
          </template>
          <template #default="{ row }">
            <div v-html="row[map.key]"></div>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card class="summary-card" shadow="never">
      <template #header>
        <span class="summary-title">选型建议</span>
      </template>
      <ul class="summary-list">
        <li>
          <strong>Mapbox：</strong>
          基于WebGL和矢量切片技术，渲染性能极佳。其最大的魅力在于通过Mapbox
          Studio实现的高度自定义样式和原生3D能力（地形、建筑、自定义图层），适合海外产品、数据可视化大屏，国内访问需代理。
        </li>
        <li>
          <strong>OpenLayers：</strong>
          功能最全面、对各类投影/瓦片支持最好，适合专业GIS、复杂地图应用。
        </li>
        <li><strong>Leaflet：</strong>轻量易用、生态丰富，适合简单展示类、移动端轻量场景。</li>
        <li>
          <strong>高德地图：</strong>国内定位/路径规划/POI
          等能力开箱即用，适合面向国内用户的业务系统。
        </li>
      </ul>
    </el-card>

    <el-card class="summary-card" shadow="never">
      <template #header>
        <span class="summary-title">核心坐标系与地图投影科普</span>
      </template>

      <el-descriptions :column="1" border class="coord-desc">
        <el-descriptions-item
          v-for="item in coordList"
          :key="item.name"
          :label="item.name"
          label-class-name="coord-label"
        >
          <div class="coord-item">
            <el-tag :type="item.tagType" effect="plain">{{ item.alias }}</el-tag>
            <span class="coord-text">{{ item.desc }}</span>
          </div>
        </el-descriptions-item>
      </el-descriptions>

      <p>这三者的关系可以直观地表示为：<strong>WGS-84 ➜ (加密) GCJ-02 ➜ (再加密) BD-09</strong></p>

      <h3 class="coord-subtitle">地图投影与平面坐标</h3>
      <p>
        经纬度坐标无法直接用于屏幕渲染，需要通过投影转换为平面坐标。最核心的是<strong>
          墨卡托投影（EPSG:3857）
        </strong>
      </p>
      <ul class="coord-list" style="margin-top: 6px">
        <li v-for="(p, i) in projectionList" :key="i">
          <strong>{{ p.title }}：</strong>{{ p.desc }}
        </li>
      </ul>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'

/** 四个对比的地图 */
const maps = [
  { key: 'mapbox', label: 'Mapbox GL JS', tag: '商业/开源', tagType: 'warning' },
  { key: 'openlayers', label: 'OpenLayers', tag: '开源', tagType: 'success' },
  { key: 'leaflet', label: 'Leaflet', tag: '开源', tagType: 'success' },
  { key: 'amap', label: '高德地图 JS API', tag: '商业', tagType: 'danger' }
]

/** 表头样式 */
const headerStyle = {
  background: '#f5f7fa',
  color: '#303133',
  fontWeight: '600',
  textAlign: 'center'
}

/** 维度行数据 */
const tableData = ref([
  {
    dimension: '核心定位',
    mapbox: '基于 WebGL 的矢量地图渲染，主打高颜值自定义样式与数据可视化',
    openlayers: '功能强大的开源 GIS 地图引擎，专注专业地图与空间数据展示',
    leaflet: '轻量、易用的移动端友好地图库，定位为简单交互地图',
    amap: '国内一站式 LBS 服务平台，提供地图、定位、导航等完整能力'
  },
  {
    dimension: '开源与授权',
    mapbox: 'JS 库 BSD 开源；地图样式/瓦片服务需 Mapbox 账号与商用授权',
    openlayers: 'BSD 2-Clause 开源协议，可自由商用，无需授权费用',
    leaflet: 'BSD 2-Clause 开源协议，完全免费，社区生态庞大',
    amap: '闭源商业产品，需申请 Key，按调用量计费（有免费额度）'
  },
  {
    dimension: '主要功能',
    mapbox: '矢量图层、3D 地形/建筑、自定义样式、热力图、轨迹动画',
    openlayers: '多投影支持、矢量/栅格图层、绘测、框选、OGC 标准服务',
    leaflet: '标记/弹窗、图层切换、简单绘测，功能靠插件扩展',
    amap: '地图显示、定位、路径规划、POI 检索、地理编码、周边搜索'
  },
  {
    dimension: '性能特点',
    mapbox: 'WebGL 渲染，大数据量流畅，GPU 加速，内存占用较高',
    openlayers: 'Canvas/WebGL 渲染，复杂场景稳定，学习成本偏高',
    leaflet: 'DOM/SVG 渲染，轻量流畅，极端大数据量性能一般',
    amap: '渲染由 SDK 托管，国内优化好，受限于官方服务稳定性'
  },
  {
    dimension: '国内适配性',
    mapbox: '服务器在境外，国内访问慢/需代理，坐标系需转换',
    openlayers: '无内置国内底图，需自行接入高德/天地图等瓦片',
    leaflet: '需自行接入国内瓦片源，GCJ-02 偏移需处理',
    amap: '原生支持 GCJ-02 坐标，国内底图/路况/行政区划最完整'
  },
  {
    dimension: '部署方式',
    mapbox: 'CDN 或 npm 引入，需配置 access token 与样式 URL',
    openlayers: 'npm 安装，构建打包，按需引入模块，无外部依赖',
    leaflet: 'CDN 或 npm 引入，零构建也可直接使用',
    amap: '异步加载官方 JS SDK（需联网），依赖高德服务'
  },
  {
    dimension: '包体积',
    mapbox: '约 1MB+（含 GL 渲染引擎，体积较大）',
    openlayers: '约 500KB–1MB（全量，按需引入可显著减小）',
    leaflet: '约 40KB（gzip 后极小，最轻量）',
    amap: '由官方托管，不计本地包体，但运行时需联网加载'
  },
  {
    dimension: '坐标系',
    mapbox: 'WGS-84（经纬度直接渲染，矢量瓦片基于 EPSG:3857）',
    openlayers: '默认 EPSG:3857，支持任意投影（含 EPSG:4326、CGCS2000）',
    leaflet: '默认 EPSG:3857，可扩展插件支持其他投影',
    amap: 'GCJ-02（火星坐标系），与 WGS-84 存在偏移，需转换'
  },
  {
    dimension: '典型应用',
    mapbox: '数据可视化大屏、出行/物流海外版、高颜值 C 端产品',
    openlayers: '政务 GIS、国土/规划系统、专业空间分析平台',
    leaflet: '活动地图、门店分布、简单位置展示类页面',
    amap: '外卖/出行/房产等国内业务系统的地图与导航功能'
  }
])

/** 核心坐标系科普数据 */
const coordList = [
  {
    name: 'WGS-84',
    alias: 'GPS 原始',
    tagType: 'success',
    desc: '国际通用大地坐标系，GPS、北斗等卫星定位直接输出的经纬度。OpenStreetMap、Google 海外地图、多数境外地图使用。国内合规地图不允许直接显示。'
  },
  {
    name: 'GCJ-02',
    alias: '火星坐标系',
    tagType: 'warning',
    desc: '中国国家标准规定的加密坐标系，对 WGS-84 做了非线性偏移。高德、腾讯、Google 中国地图均使用，与 WGS-84 存在约几十至几百米偏差。'
  },
  {
    name: 'BD-09',
    alias: '百度坐标系',
    tagType: 'danger',
    desc: '百度在 GCJ-02 基础上再次加密得到的坐标系，仅百度地图使用。与 WGS-84、GCJ-02 均不互通，需经 BD-09 ↔ GCJ-02 ↔ WGS-84 逐级转换。'
  }
]

/** 地图投影 / 平面坐标科普数据 */
const projectionList = [
  {
    title: 'EPSG:3857（Web 墨卡托）',
    desc: '将球面经纬度投影到平面米制坐标，是 Google/高德/OSM 等网络瓦片地图的事实标准，便于按层级切片与平移缩放。'
  },
  {
    title: 'EPSG:4326',
    desc: '即 WGS-84 经纬度坐标，用度(°)表示，是地理坐标系（球面），常用于存储与接口传输。'
  },

  {
    title: 'CGCS2000',
    desc: '2000 国家大地坐标系，我国官方测绘基准，与 WGS-84 在民用精度上几乎一致，常用于国土、规划等政务 GIS。'
  },
  {
    title: '平面坐标（投影坐标）',
    desc: '经纬度经投影换算为 x/y 平面米制坐标后，可直接做距离、面积等量算；OpenLayers 等引擎内部即用投影坐标进行渲染与几何计算。'
  }
]
</script>

<style scoped>
.compare-page {
  padding: 20px 24px;
  height: 100%;
  overflow-y: auto;
  box-sizing: border-box;
}

.page-header {
  margin-bottom: 16px;
}

.page-title {
  margin: 0 0 6px;
  font-size: 20px;
  font-weight: 600;
  color: #303133;
}

.table-card {
  border-radius: 8px;
}

.map-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  line-height: 1.3;
}

.map-name {
  font-weight: 600;
  font-size: 14px;
}

.dimension-label {
  font-weight: 600;
  color: #303133;
}

.summary-card {
  border-radius: 8px;
  margin-top: 16px;
}

.summary-title {
  font-weight: 600;
  font-size: 15px;
  color: #303133;
}

.summary-list {
  margin: 0;
  padding-left: 20px;
  line-height: 1.5;
}

.coord-desc {
  margin-bottom: 16px;
}

.coord-label {
  width: 140px;
  font-weight: 600;
  color: #303133;
}

.coord-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.coord-item .coord-text {
  line-height: 1.5;
}

.coord-subtitle {
  margin: 20px 0 6px;
  font-size: 15px;
  font-weight: 600;
}

.coord-list {
  margin: 0;
  padding-left: 20px;
  line-height: 1.5;
}
</style>
