<template>
  <transition name="slide-fade">
    <div v-if="store.activePoint" class="right-panel">
      <!-- 头部 -->
      <div class="panel-header">
        <div class="panel-title">
          <el-icon><LocationInformation /></el-icon>
          {{ store.activePoint.name }}
        </div>
        <el-icon class="close-btn" @click="store.closeActivePanel()"><Close /></el-icon>
      </div>

      <!-- 详情内容（具体信息待定，先展示基础字段） -->
      <div class="panel-body">
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="点位ID">
            {{ store.activePoint.id }}
          </el-descriptions-item>
          <el-descriptions-item label="经度">
            {{ store.activePoint.lng }}
          </el-descriptions-item>
          <el-descriptions-item label="纬度">
            {{ store.activePoint.lat }}
          </el-descriptions-item>
          <el-descriptions-item label="类型">
            <el-tag size="small">{{ store.activePoint.type }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag size="small" :type="statusTagType(store.activePoint.status)">
              {{ store.activePoint.status }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="地址">
            {{ store.activePoint.address }}
          </el-descriptions-item>
          <el-descriptions-item label="创建时间">
            {{ store.activePoint.createTime }}
          </el-descriptions-item>
        </el-descriptions>

        <div class="panel-actions">
          <el-button type="primary" plain size="small" @click="locateToPoint">
            <el-icon><Aim /></el-icon>&nbsp;定位到该点
          </el-button>
          <el-button size="small" @click="store.closeActivePanel()">关闭</el-button>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { useMapStore } from '../stores/map'

const store = useMapStore()

const STATUS_TAG = {
  正常: 'success',
  维护中: 'warning',
  建设中: 'info',
  已停用: 'danger'
}

function statusTagType(status) {
  return STATUS_TAG[status] || 'info'
}

/** 从详情面板定位到该点位 */
function locateToPoint() {
  const p = store.activePoint
  if (p && store.mapInstance) {
    store.mapInstance.panTo([p.lng, p.lat])
    store.selectPoint(p.id)
  }
}
</script>

<style scoped>
.right-panel {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  max-height: calc(100% - 48px);
  right: 12px;
  width: 340px;
  z-index: 900;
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
  background: linear-gradient(135deg, #f56c6c, #e6422f);
  color: #fff;
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
  font-weight: 600;
}

.close-btn {
  cursor: pointer;
  font-size: 16px;
}

.close-btn:hover {
  opacity: 0.8;
}

.panel-body {
  padding: 14px 16px;
}

.panel-actions {
  display: flex;
  justify-content: space-between;
  margin-top: 14px;
}
</style>
