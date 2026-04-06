import request from '@/utils/request'

export function submitFeedback(logId, feedback) {
  return request({
    url: `/feedback/${logId}`,
    method: 'post',
    data: { feedback }
  })
}