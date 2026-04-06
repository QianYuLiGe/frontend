<template>
  <div class="log-view">
    <h2>问答日志管理</h2>

    <el-form :inline="true" :model="filters" class="filter-form">
      <el-form-item label="用户ID">
        <el-input v-model="filters.userId" placeholder="用户ID" clearable style="width:120px" />
      </el-form-item>
      <el-form-item label="知识库">
        <el-input v-model="filters.kbId" placeholder="知识库ID" clearable style="width:120px" />
      </el-form-item>
      <el-form-item label="开始日期">
        <el-date-picker v-model="filters.startDate" type="date" placeholder="选择日期" format="YYYY-MM-DD" clearable />
      </el-form-item>
      <el-form-item label="结束日期">
        <el-date-picker v-model="filters.endDate" type="date" placeholder="选择日期" format="YYYY-MM-DD" clearable />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="fetchData">查询</el-button>
        <el-button @click="resetFilters">重置</el-button>
        <el-button type="success" @click="exportLogs" :loading="exporting">导出CSV</el-button>
      </el-form-item>
    </el-form>

    <el-table :data="logs" border stripe v-loading="loading">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="userId" label="用户ID" width="80" />
      <el-table-column prop="kbId" label="知识库" width="100" />
      <el-table-column prop="question" label="问题" min-width="200" show-overflow-tooltip />
      <el-table-column prop="answer" label="答案预览" min-width="200" show-overflow-tooltip />
      <el-table-column prop="feedback" label="反馈" width="80">
        <template #default="{ row }">
          <el-tag :type="row.feedback === 1 ? 'success' : (row.feedback === -1 ? 'danger' : 'info')">
            {{ row.feedback === 1 ? '👍' : (row.feedback === -1 ? '👎' : '无') }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="responseTimeMs" label="响应时间(ms)" width="100" />
      <el-table-column prop="fromCache" label="缓存命中" width="80">
        <template #default="{ row }">{{ row.fromCache ? '是' : '否' }}</template>
      </el-table-column>
      <el-table-column prop="createTime" label="创建时间" width="160" />
    </el-table>

    <el-pagination
      background
      layout="prev, pager, next, total, sizes"
      :total="total"
      :page-sizes="[10, 20, 50]"
      v-model:current-page="page"
      v-model:page-size="size"
      @current-change="fetchData"
      @size-change="fetchData"
    />
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { getLogList, exportLogs as exportApi } from '@/api/log'

const logs = ref([])
const total = ref(0)
const page = ref(0)
const size = ref(10)
const loading = ref(false)
const exporting = ref(false)

const filters = reactive({
  userId: '',
  kbId: '',
  startDate: null,
  endDate: null
})

const fetchData = async () => {
  loading.value = true
  try {
    const params = {
      page: page.value,
      size: size.value,
      sort: 'createTime',
      direction: 'desc'
    }
    if (filters.userId) params.userId = filters.userId
    if (filters.kbId) params.kbId = filters.kbId
    if (filters.startDate) params.startDate = formatDate(filters.startDate)
    if (filters.endDate) params.endDate = formatDate(filters.endDate)

    const res = await getLogList(params)
    logs.value = res.content
    total.value = res.totalElements
  } catch (error) {
    ElMessage.error('获取日志失败')
  } finally {
    loading.value = false
  }
}

const resetFilters = () => {
  filters.userId = ''
  filters.kbId = ''
  filters.startDate = null
  filters.endDate = null
  page.value = 0
  fetchData()
}

const formatDate = (date) => {
  if (!date) return null
  const d = new Date(date)
  return d.toISOString().split('T')[0]
}

const exportLogs = async () => {
  exporting.value = true
  try {
    const blob = await exportApi()
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `qa_logs_${new Date().toISOString().slice(0,10)}.csv`
    link.click()
    URL.revokeObjectURL(link.href)
  } catch (error) {
    ElMessage.error('导出失败')
  } finally {
    exporting.value = false
  }
}

// 初始加载
fetchData()
</script>