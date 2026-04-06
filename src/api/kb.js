import request from '@/utils/request'

export function getKbList() {
  return request({
    url: '/kb/list',
    method: 'get'
  })
}

//获取知识库详情
export function getKbDetail(kbId) {
  return request({
    url: `/kb/${kbId}`,
    method: 'get'
  })
}

// export function getKbDetail(kbId) {
//   return request({
//     url: `/kb/${kbId}`,
//     method: 'get'
//   })
// }

export function createKb(data) {
  return request({
    url: '/kb',
    method: 'post',
    data
  })
}

export function updateKb(kbId, data) {
  return request({
    url: `/kb/${kbId}`,
    method: 'put',
    data
  })
}

export function deleteKb(kbId) {
  return request({
    url: `/kb/${kbId}`,
    method: 'delete'
  })
}

// import request from '@/utils/request'
//
// // 获取知识库列表
// export function getKbList() {
//   return request({
//     url: '/kb/list',
//     method: 'get'
//   })
// }
//
// // 获取单个知识库
// export function getKb(kbId) {
//   return request({
//     url: `/kb/${kbId}`,
//     method: 'get'
//   })
// }
//
// // 创建知识库
// export function createKb(data) {
//   return request({
//     url: '/kb',
//     method: 'post',
//     data
//   })
// }
//
// // 更新知识库
// // export function updateKb(data) {
// //   return request({
// //     url: '/kb',
// //     method: 'put',
// //     data
// //   })
// // }
// export function updateKb(kbId, data) {
//   return request({
//     url: `/kb/${kbId}`,
//     method: 'put',
//     data
//   })
// }
//
// // 删除知识库
// export function deleteKb(kbId) {
//   return request({
//     url: `/kb/${kbId}`,
//     method: 'delete'
//   })
// }