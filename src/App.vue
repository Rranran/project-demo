<template>
  <div class="app-layout">
    <!-- 顶部菜单栏 -->
    <el-menu
      :default-active="activeIndex"
      mode="horizontal"
      :ellipsis="false"
      @select="handleSelect"
    >
      <div class="app-logo">
        <span class="app-title">项目demo</span>
      </div>
      <template v-for="(menu, index) in menus">
        <el-sub-menu v-if="menu.children" :key="`submenu-${index}`" :index="menu.path">
          <template #title>{{ menu.name }}</template>
          <el-menu-item
            v-for="(subMenu, subIndex) in menu.children"
            :key="`menu-${subIndex}`"
            :index="subMenu.path"
            >{{ subMenu.name }}
          </el-menu-item>
        </el-sub-menu>
        <el-menu-item v-else :key="`menu-${index}`" :index="menu.path">
          {{ menu.name }}
        </el-menu-item>
      </template>
    </el-menu>
    <!-- 主内容区 -->
    <main class="app-content">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { routes } from '@/router/index'
const route = useRoute()
const router = useRouter()

const menus = ref([])

function buildMenus(list) {
  return list
    .map(({ meta, children, name, redirect }) => {
      const { path } = router.resolve({ name })
      return {
        name: meta?.title,
        redirect,
        routeName: name,
        path,
        children: children && children.length ? buildMenus(children) : null
      }
    })
    .filter((item) => item.name)
}

onMounted(() => {
  menus.value = buildMenus(routes)
  console.log(menus.value, router)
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
  display: flex;
  flex-direction: column;
}

.app-layout {
  display: flex;
  height: 100%;
  flex-direction: column;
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
