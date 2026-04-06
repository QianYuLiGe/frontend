const { defineConfig } = require('@vue/cli-service')

module.exports = defineConfig({
  transpileDependencies: true,
  devServer: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:8080', // 后端服务地址
        changeOrigin: true,
        // 如果后端接口没有 /api 前缀，则重写路径
        // pathRewrite: { '^/api': '/api' }
      }
    }
  }
})