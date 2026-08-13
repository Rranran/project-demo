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
