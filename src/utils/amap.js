let amapPromise = null

/**
 * 动态加载高德地图 JS API 2.0（含 Geolocation 插件）
 * @param {string} key 高德地图 Key
 * @returns {Promise<typeof AMap>}
 */
export function loadAMap(key) {
  if (window.AMap) return Promise.resolve(window.AMap)
  if (amapPromise) return amapPromise

  amapPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${key}&plugin=AMap.Geolocation`
    script.async = true
    script.onload = () => resolve(window.AMap)
    script.onerror = () => {
      amapPromise = null
      reject(new Error('高德地图脚本加载失败，请检查网络或 Key 是否正确'))
    }
    document.head.appendChild(script)
  })
  return amapPromise
}


/**
 * 坐标系转换工具
 * - WGS-84：GPS 原始经纬度（OpenLayers fromLonLat 默认假设的坐标系）
 * - GCJ-02：国测局火星坐标系（高德、腾讯、谷歌中国地图使用）
 *
 * 中国大陆范围内，GCJ-02 相对 WGS-84 存在几十~几百米的加密偏移，
 * 因此叠加在高德瓦片上的 WGS-84 点位需要转换到 GCJ-02 才能对齐。
 */

const PI = Math.PI
const AXIS = 6378245.0 // 长半轴
const EE = 0.00669342162296594323 // 偏心率平方

/** 判断是否在中国境外（境外不偏移） */
function outOfChina(lng, lat) {
  return !(lng > 73.66 && lng < 135.05 && lat > 3.86 && lat < 53.55)
}

function transformLat(lng, lat) {
  let ret =
    -100.0 +
    2.0 * lng +
    3.0 * lat +
    0.2 * lat * lat +
    0.1 * lng * lat +
    0.2 * Math.sqrt(Math.abs(lng))
  ret +=
    ((20.0 * Math.sin(6.0 * lng * PI) + 20.0 * Math.sin(2.0 * lng * PI)) *
      2.0) /
    3.0
  ret +=
    ((20.0 * Math.sin(lat * PI) + 40.0 * Math.sin((lat / 3.0) * PI)) * 2.0) /
    3.0
  ret +=
    ((160.0 * Math.sin((lat / 12.0) * PI) +
      320.0 * Math.sin((lat * PI) / 30.0)) *
      2.0) /
    3.0
  return ret
}

function transformLng(lng, lat) {
  let ret =
    300.0 +
    lng +
    2.0 * lat +
    0.1 * lng * lng +
    0.1 * lng * lat +
    0.1 * Math.sqrt(Math.abs(lng))
  ret +=
    ((20.0 * Math.sin(6.0 * lng * PI) + 20.0 * Math.sin(2.0 * lng * PI)) *
      2.0) /
    3.0
  ret +=
    ((20.0 * Math.sin(lng * PI) + 40.0 * Math.sin((lng / 3.0) * PI)) * 2.0) /
    3.0
  ret +=
    ((150.0 * Math.sin((lng / 12.0) * PI) +
      300.0 * Math.sin((lng / 30.0) * PI)) *
      2.0) /
    3.0
  return ret
}

/**
 * WGS-84 -> GCJ-02
 * @param {number} lng WGS-84 经度
 * @param {number} lat WGS-84 纬度
 * @returns {[number, number]} GCJ-02 经纬度 [lng, lat]
 */
export function wgs84ToGcj02(lng, lat) {
  if (outOfChina(lng, lat)) return [lng, lat]
  let dLat = transformLat(lng - 105.0, lat - 35.0)
  let dLng = transformLng(lng - 105.0, lat - 35.0)
  const radLat = (lat / 180.0) * PI
  let magic = Math.sin(radLat)
  magic = 1 - EE * magic * magic
  const sqrtMagic = Math.sqrt(magic)
  dLat = (dLat * 180.0) / (((AXIS * (1 - EE)) / (magic * sqrtMagic)) * PI)
  dLng = (dLng * 180.0) / ((AXIS / sqrtMagic) * Math.cos(radLat) * PI)
  return [lng + dLng, lat + dLat]
}

/**
 * GCJ-02 -> WGS-84（数值迭代反算，精度足够业务使用）
 * @param {number} lng GCJ-02 经度
 * @param {number} lat GCJ-02 纬度
 * @returns {[number, number]} WGS-84 经纬度 [lng, lat]
 */
export function gcj02ToWgs84(lng, lat) {
  if (outOfChina(lng, lat)) return [lng, lat]
  const [glng, glat] = wgs84ToGcj02(lng, lat)
  return [lng * 2 - glng, lat * 2 - glat]
}
