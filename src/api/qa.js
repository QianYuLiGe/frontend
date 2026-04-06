import request from '@/utils/request'

export function askQuestion(data) {
  return request({
    url: '/qa/ask',
    method: 'post',
    data
  })
}