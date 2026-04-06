<template>
  <div class="qa-container">
    <div class="kb-selector">
      <el-select v-model="kbId" placeholder="选择知识库" clearable style="width: 200px">
        <el-option label="全部知识库" value=""></el-option>
        <el-option v-for="kb in kbList" :key="kb.kbId" :label="kb.kbName" :value="kb.kbId"></el-option>
      </el-select>
    </div>

    <div class="chat-history" ref="chatBox">
      <div v-for="(msg, index) in messages" :key="index" :class="'message ' + msg.role">
        <div class="avatar">{{ msg.role === 'user' ? '我' : '工具人' }}</div>
        <div class="content">
          <div v-if="msg.role === 'assistant' && msg.fromCache" class="cache-tag">⚡ 缓存命中</div>
<!--          <div class="feedback">-->
<!--            <el-button size="small" :type="msg.feedback === 1 ? 'primary' : ''" @click="feedback(msg, 1)">👍 有帮助</el-button>-->
<!--            <el-button size="small" :type="msg.feedback === -1 ? 'danger' : ''" @click="feedback(msg, -1)">👎 无帮助</el-button>-->
<!--          </div>-->
          <div v-html="highlight(msg.content, msg.question)"></div>
          <!-- 如果有多个答案片段，可折叠显示 -->
          <el-collapse v-if="msg.answers && msg.answers.length > 1" style="margin-top: 10px">
            <el-collapse-item v-for="(ans, idx) in msg.answers.slice(1)" :key="idx" :title="'相关片段 ' + (idx+1)">
              {{ ans.content }}
            </el-collapse-item>
          </el-collapse>
          <!-- 反馈按钮：仅助手消息且 logId 存在时显示 -->
          <div v-if="msg.role === 'assistant' && msg.logId" class="feedback">
            <el-button
              size="small"
              :type="msg.feedback === 1 ? 'primary' : ''"
              @click="feedback(msg, 1)"
              :disabled="msg.feedback !== 0"
            >👍 有帮助</el-button>
            <el-button
              size="small"
              :type="msg.feedback === -1 ? 'danger' : ''"
              @click="feedback(msg, -1)"
              :disabled="msg.feedback !== 0"
            >👎 无帮助</el-button>
          </div>

        </div>
      </div>
    </div>

    <div class="input-area">
      <el-input
        v-model="question"
        type="textarea"
        :rows="3"
        placeholder="请输入您的问题..."
        @keydown.enter.prevent="send"
      />
      <el-button type="primary" @click="send" :loading="loading">发送</el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { getKbList } from '@/api/kb'
import { askQuestion } from '@/api/qa'
import { submitFeedback } from '@/api/feedback'

const kbId = ref('')
const kbList = ref([])
const question = ref('')
// const messages = ref([])
const messages = ref([
  // 用户消息
  { role: 'user', content: '问题内容' },
  // 助手消息
  {
    role: 'assistant',
    content: '答案片段1',
    answers: [ /* 多个片段 */ ],
    fromCache: false,
    question: '原始问题',
    logId: null,   // 初始为 null，收到响应后赋值
    feedback: 0    // 默认未反馈
  }
])
const loading = ref(false)
const chatBox = ref(null)

// 加载知识库列表
onMounted(async () => {
  try {
    const res = await getKbList()
    kbList.value = res
  } catch (error) {
    console.error('加载知识库失败', error)
  }
})

// 发送问题
const send = async () => {
  if (!question.value.trim()) {
    ElMessage.warning('请输入问题')
    return
  }

  const userMsg = {
    role: 'user',
    content: question.value
  }
  messages.value.push(userMsg)
  const currentQuestion = question.value
  question.value = ''
  await scrollToBottom()

  loading.value = true
  try {
    const res = await askQuestion({
      kbId: kbId.value,
      question: currentQuestion
    })
    const answerMsg = {
      role: 'assistant',
      content: res.answers[0]?.content || '暂无相关答案',
      answers: res.answers,
      fromCache: res.fromCache,
      question: currentQuestion,
      logId: res.logId,      // 从响应中获取 logId
      feedback: 0
    }
    messages.value.push(answerMsg)
  } catch (error) {
    ElMessage.error('请求失败，请重试')
  } finally {
    loading.value = false
    scrollToBottom()
  }
}

// 关键词高亮（简单实现）
const highlight = (text, keywords) => {
  if (!text || !keywords) return text
  const words = keywords.split(/\s+/)
  let result = text
  words.forEach(word => {
    if (word.length < 2) return
    const reg = new RegExp(word, 'gi')
    result = result.replace(reg, `<span class="highlight">$&</span>`)
  })
  return result
}

const scrollToBottom = () => {
  nextTick(() => {
    if (chatBox.value) {
      chatBox.value.scrollTop = chatBox.value.scrollHeight
    }
  })
}


const feedback = async (msg, type) => {
  if (msg.feedback !== 0) {
    ElMessage.warning('您已经反馈过了')
    return
  }
  try {
    await submitFeedback(msg.logId, type)
    msg.feedback = type
    ElMessage.success('感谢您的反馈')
  } catch (error) {
    ElMessage.error('反馈失败')
  }
}
</script>

<style scoped>
.qa-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #f5f7fa;
}
.kb-selector {
  padding: 15px;
  background-color: #fff;
  border-bottom: 1px solid #e4e7ed;
}
.chat-history {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}
.message {
  display: flex;
  margin-bottom: 20px;
}
.message.user {
  flex-direction: row-reverse;
}
.avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: #409EFF;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 10px;
}
.message.user .avatar {
  background-color: #909399;
}
.content {
  max-width: 70%;
  background-color: #fff;
  padding: 12px 15px;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}
.message.user .content {
  background-color: #e1f3fb;
}
.cache-tag {
  display: inline-block;
  background-color: #f0f9eb;
  color: #67c23a;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
  margin-bottom: 5px;
}
.input-area {
  padding: 15px;
  background-color: #fff;
  border-top: 1px solid #e4e7ed;
  display: flex;
  align-items: center;
}
.input-area .el-textarea {
  flex: 1;
  margin-right: 15px;
}
.highlight {
  background-color: #fdf5d6;
  color: #e6a23c;
  padding: 0 2px;
}
.feedback {
  margin-top: 10px;
  text-align: right;
}
.feedback .el-button + .el-button {
  margin-left: 10px;
}
</style>