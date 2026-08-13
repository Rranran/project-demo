const POINT_TYPES = ['停车场', '充电站', '快递驿站', '便利店', '加油站', '公交站', '地铁口', '药店']
const POINT_STATUSES = ['正常', '维护中', '建设中', '已停用']

/**
 * 以中心点为中心，随机模拟生成 count 个点位（半径约 5km 内）
 * @param {number} centerLng 中心经度
 * @param {number} centerLat 中心纬度
 * @param {number} count 点位数量，默认 100
 */
export function generatePoints(centerLng, centerLat, count = 100) {
  const points = []
  const used = new Set()
  let i = 0

  while (points.length < count) {
    // 与中心点距离 300m ~ 5km
    const distance = 300 + Math.random() * 4700
    const angle = Math.random() * Math.PI * 2

    const dLat = (distance / 111320) * Math.cos(angle)
    const dLng =
      (distance / (111320 * Math.cos((centerLat * Math.PI) / 180))) *
      Math.sin(angle)

    const lng = Number((centerLng + dLng).toFixed(6))
    const lat = Number((centerLat + dLat).toFixed(6))
    const key = `${lng},${lat}`
    if (used.has(key)) continue
    used.add(key)

    const index = points.length + 1
    points.push({
      id: `p${String(index).padStart(3, '0')}`,
      name: `点位${String(index).padStart(3, '0')}`,
      lng,
      lat,
      type: POINT_TYPES[Math.floor(Math.random() * POINT_TYPES.length)],
      status: POINT_STATUSES[Math.floor(Math.random() * POINT_STATUSES.length)],
      address: `模拟路${index}号`,
      createTime: '2026-08-12 10:30:00'
    })
    i++
  }
  return points
}
