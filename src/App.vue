<template>
  <div class="app-layout">
    <!-- 顶部菜单栏 -->
    <el-menu
      :default-active="activeIndex"
      mode="horizontal"
      :ellipsis="false"
      class="app-header"
      @select="handleSelect"
    >
      <div class="app-logo">
        <el-icon><MapLocation /></el-icon>
        <span class="app-title">地图点位管理</span>
      </div>
      <el-menu-item v-for="(menu, idnex) in menus" :key="index" :index="menu.path">
        {{ menu.name }}
      </el-menu-item>
    </el-menu>
    <!-- 主内容区 -->
    <main class="app-content">
      <router-view />
    </main>
  </div>
</template>

<script setup>
const route = useRoute()
const router = useRouter()

const menus = ref([])

onMounted(() => {
  const routers = router.getRoutes()
  menus.value = routers.map(({ path, meta }) => ({
    name: meta.title,
    path
  }))
})

/** 当前激活菜单项 = 当前路由路径 */
const activeIndex = computed(() => route.path)

/** 菜单点击：路由跳转 */
function handleSelect(index) {
  if (index !== route.path) router.push(index)
}
</script>

<style>
html,
body,
#app {
  height: 100%;
  margin: 0;
}

.app-layout {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.app-header {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
}

.app-logo {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 24px 0 8px;
  font-weight: 600;
  color: #409eff;
}

.app-logo .app-title {
  font-size: 16px;
}

.app-content {
  flex: 1 1 auto;
  position: relative;
  overflow: hidden;
  min-height: 0;
}
</style>
