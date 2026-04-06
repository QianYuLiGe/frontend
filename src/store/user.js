import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || '')
  const username = ref(localStorage.getItem('username') || '')
  const role = ref(localStorage.getItem('role') || '')
  const userId = ref(localStorage.getItem('userId') ? Number(localStorage.getItem('userId')) : null)
  function setUserInfo(userInfo) {
    token.value = userInfo.token
    username.value = userInfo.username
    role.value = userInfo.role
    userId.value = userInfo.userId // 补充：之前漏了userId的赋值
    localStorage.setItem('token', userInfo.token)
    localStorage.setItem('username', userInfo.username)
    localStorage.setItem('role', userInfo.role)
    localStorage.setItem('userId', userInfo.userId)
  }

   // 新增：专门修改用户名的方法（封装逻辑，统一管理）
  function updateUsername(newName) {
    username.value = newName
    localStorage.setItem('username', newName) // 同步localStorage
  }

  function logout() {
    token.value = ''
    username.value = ''
    role.value = ''
    userId.value = null // 补充：重置userId
    localStorage.removeItem('token')
    localStorage.removeItem('username')
    localStorage.removeItem('role')
    localStorage.removeItem('userId')
  }

  return { token, username, role, userId,setUserInfo, updateUsername,logout }
})