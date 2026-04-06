import axios from 'axios'
import { ElMessage } from 'element-plus'
import router from '@/router'

const request = axios.create({
  baseURL: '/api',      // 配合代理使用
  timeout: 30000
})

// 请求拦截器：添加 token
request.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers['Authorization'] = 'Bearer ' + token
    }
    return config
  },
  error => Promise.reject(error)
)

// 响应拦截器：统一处理错误
request.interceptors.response.use(
  response => {
    // 如果后端返回统一格式 { code, message, data }，可在此解构
    // 假设后端直接返回数据，此处直接返回 response.data
    return response.data
  },
  error => {
    console.error('请求错误:', error)
    if (error.response) {
      const status = error.response.status
      if (status === 401) {
        // 未授权，清除 token 并跳转登录
        localStorage.removeItem('token')
        localStorage.removeItem('username')
        localStorage.removeItem('role')
        router.push('/login')
        ElMessage.error('登录已过期，请重新登录')
      } else {
        ElMessage.error(error.response.data?.message || '请求失败')
      }
    } else {
      ElMessage.error('网络错误，请检查后端服务')
    }
    return Promise.reject(error)
  }
)

export default request