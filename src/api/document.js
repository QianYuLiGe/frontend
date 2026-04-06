import request from '@/utils/request'

// 获取文档列表（分页）
export function getDocumentList(params) {
  return request({
    url: '/document/list',
    method: 'get',
    params
  })
}
//统计文档
export function getDocumentStats(kbId) {
  return request({
    url: `/document/stats/${kbId}`,
    method: 'get'
  })
}

// 上传文档
export function uploadDocument(data, onUploadProgress) {
  return request({
    url: '/document/upload',
    method: 'post',
    data,
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
    // 让 axios 不抛出异常，以便我们手动处理错误状态
    // eslint-disable-next-line no-unused-vars
    // validateStatus: status => true
    validateStatus: status => (status >= 200 && status < 300) || status === 409
  })
}

// 下载文档
export function downloadDocument(docId) {
  return request({
    url: `/document/download/${docId}`,
    method: 'get',
    responseType: 'blob',  // 重要：指定响应类型为 blob
    // 让 axios 不抛出异常，以便我们手动处理错误状态码
    validateStatus: status => status >= 200 && status < 300
  })
}

// 删除文档
export function deleteDocument(docId) {
  return request({
    url: `/document/${docId}`,
    method: 'delete'
  })
}

// 获取文档详情（用于预览）
export function getDocumentDetail(docId) {
  return request({
    url: `/document/${docId}`,
    method: 'get'
  })
}