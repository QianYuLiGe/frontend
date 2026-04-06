import request from '@/utils/request'

// 获取缓存列表
export function getCacheList(params) {
  return request({
    url: '/cache/list',
    method: 'get',
    params
  })
}

// 获取缓存详情
export function getCacheDetail(key) {
  return request({
    url: `/cache/${encodeURIComponent(key)}`,
    method: 'get'
  })
}

// 删除单个缓存
// export function deleteCache(key) {
//   return request({
//     url: '/cache/${encodeURIComponent(key)}',
//     method: 'delete',
//     params: { key }
//   })
// }
export function deleteCache(key) {
  return request({
    url: '/cache/delete',
    method: 'delete',
    params: { key }  // axios 会自动编码
  })
}

// 按知识库删除缓存
export function deleteByKbId(kbId) {
  return request({
    url: `/cache/kb/${kbId}`,
    method: 'delete'
  })
}

// 清空所有缓存
export function clearAllCache() {
  return request({
    url: '/cache/clear',
    method: 'delete'
  })
}