<template>
  <transition name="panel-fade">
    <div class="left-panel">
      <!-- 头部 -->
      <div class="panel-header">
        <div class="panel-title">
          <el-icon><MapLocation /></el-icon>
          点位列表
        </div>
        <div class="panel-count">{{ filteredPoints.length }} / {{ store.points.length }}</div>
      </div>

      <!-- 搜索框 -->
      <div class="panel-search">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索点位名称 / 地址"
          clearable
          size="default"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>

      <!-- 点位列表 -->
      <div class="point-list">
        <div
          v-for="p in filteredPoints"
          :key="p.id"
          class="point-item"
          :class="{ 'is-active': selectedId === p.id }"
          @click="handleSelect(p)"
        >
          <div class="point-main">
            <span class="point-name">{{ p.name }}</span>
            <el-tag v-if="selectedId === p.id" size="small" type="danger" effect="dark">
              已选中
            </el-tag>
          </div>
          <div class="point-coord">{{ p.lng.toFixed(5) }}, {{ p.lat.toFixed(5) }}</div>
        </div>

        <el-empty v-if="!filteredPoints.length" description="暂无匹配的点位" :image-size="80" />
      </div>
    </div>
  </transition>
</template>

<script setup>
import { useMapStore } from '../stores/map'
import { computed } from 'vue'
const store = useMapStore()

const selectedId = computed(() => store.activePoint?.id)

const searchKeyword = ref('')

const filteredPoints = computed(() => {
  const kw = searchKeyword.value.trim().toLowerCase()
  if (!kw) return store.points
  return store.points.filter((p) => p.name.toLowerCase().includes(kw))
})

/** 点击列表项 */
function handleSelect(p) {
  store.selectPoint(p)
}
</script>

<style scoped>
.left-panel {
  position: absolute;
  top: 24px;
  left: 12px;
  bottom: 24px;
  width: 320px;
  z-index: 900;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
  overflow: hidden;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid #ebeef5;
  background: linear-gradient(135deg, #409eff, #337ecc);
  color: #fff;
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 16px;
  font-weight: 600;
}

.panel-count {
  font-size: 12px;
  background: rgba(255, 255, 255, 0.25);
  padding: 2px 10px;
  border-radius: 12px;
}

.panel-search {
  padding: 12px;
  border-bottom: 1px solid #ebeef5;
}

.point-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.point-item {
  padding: 10px 12px;
  margin-bottom: 6px;
  border-radius: 8px;
  border: 1px solid #ebeef5;
  cursor: pointer;
  transition: all 0.2s ease;
  background: #fff;
}

.point-item:hover {
  border-color: #409eff;
  background: #f5f9ff;
}

.point-item.is-active {
  border-color: #f56c6c;
  background: #fef0f0;
}

.point-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.point-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.point-item.is-active .point-name {
  color: #f56c6c;
}

.point-coord {
  font-size: 12px;
  color: #909399;
  font-family: Consolas, Monaco, monospace;
}
</style>
