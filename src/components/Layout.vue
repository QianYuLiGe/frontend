<template>
  <el-container style="height: 100vh">
    <el-aside width="200px" style="background-color: #304156">
      <el-menu
        :router="true"
        :default-active="$route.path"
        background-color="#304156"
        text-color="#bfcbd9"
        active-text-color="#409EFF"
        style="border: none"
      >
        <el-menu-item index="/kb">
          <el-icon><Folder /></el-icon>
          <span>知识库</span>
        </el-menu-item>
        <el-menu-item index="/qa">
          <el-icon><ChatDotRound /></el-icon>
          <span>智能问答</span>
        </el-menu-item>
        <el-menu-item v-if="isAdmin" index="/cache">
          <el-icon><Collection /></el-icon>
          <span>缓存管理</span>
        </el-menu-item>
        <el-menu-item v-if="isAdmin" index="/logs">
          <el-icon><Document /></el-icon>
          <span>日志管理</span>
        </el-menu-item>
        <el-menu-item v-if="isAdmin" index="/users">
          <el-icon><User /></el-icon>
          <span>用户管理</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header style="background-color: #fff; border-bottom: 1px solid #e6e6e6">
        <div style="float: right; line-height: 60px">
          <el-dropdown @command="handleCommand">
            <span class="el-dropdown-link">
              {{ username }}
              <el-icon class="el-icon--right"><arrow-down /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人信息</el-dropdown-item>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      <el-main style="background-color: #f0f2f5">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useUserStore } from '@/store/user'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Folder, ChatDotRound, Collection, Document, ArrowDown , User } from '@element-plus/icons-vue'

const userStore = useUserStore()
const router = useRouter()
const username = computed(() => userStore.username)
const isAdmin = computed(() => userStore.role === 'ADMIN')

const handleCommand = (cmd) => {
  if (cmd === 'logout') {
    userStore.logout()
    router.push('/login')
    ElMessage.success('已退出登录')
  } else if (cmd === 'profile') {
    // 跳转个人信息页（可后续实现）
    // ElMessage.info('功能开发中')
    router.push('/profile')
  }
}
</script>

<style scoped>
.el-dropdown-link {
  cursor: pointer;
  color: #333;
}
</style>