<template>
  <div class="cache-manage">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>缓存管理</span>
          <el-button type="danger" size="small" @click="clearAll" :loading="clearing">清空所有缓存</el-button>
        </div>
      </template>

      <!-- 筛选 -->
      <el-form :inline="true" :model="filter" class="filter-form">
        <el-form-item label="知识库ID">
          <el-input v-model="filter.kbId" placeholder="输入kbId筛选" clearable @keyup.enter="loadData" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadData">查询</el-button>
          <el-button @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 表格 -->
      <el-table :data="cacheList" border stripe v-loading="loading">
        <el-table-column prop="question" label="问题" min-width="250" show-overflow-tooltip />
        <el-table-column prop="answerPreview" label="答案预览" min-width="200" show-overflow-tooltip />
        <el-table-column prop="ttl" label="剩余时间(秒)" width="120" />
        <el-table-column prop="storedTime" label="存入时间" width="180">
          <template #default="{ row }">{{ formatTime(row.storedTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="viewDetail(row.key)">详情</el-button>
            <el-button size="small" type="danger" @click="deleteItem(row.key)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <el-pagination
        background
        layout="prev, pager, next, total, sizes"
        :total="total"
        :page-sizes="[10, 20, 50]"
        v-model:current-page="page"
        v-model:page-size="size"
        @current-change="loadData"
        @size-change="loadData"
      />
    </el-card>

    <!-- 详情对话框 -->
    <el-dialog v-model="detailVisible" title="缓存详情" width="60%" :before-close="closeDetail">
      <div v-if="currentDetail">
        <p><strong>问题：</strong>{{ currentDetail.question }}</p>
        <p><strong>存入时间：</strong>{{ formatTime(currentDetail.timestamp) }}</p>
        <el-divider />
        <h4>答案片段：</h4>
        <el-card v-for="(ans, idx) in currentDetail.answers" :key="idx" class="answer-card">
          <p><strong>文档ID：</strong>{{ ans.docId }}  <strong>位置：</strong>{{ ans.position }}</p>
          <p>{{ ans.content }}</p>
        </el-card>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
// 核心注释：禁用下一行的 no-unused-vars 检查
// eslint-disable-next-line no-unused-vars
import { getCacheList, getCacheDetail, deleteCache, deleteByKbId, clearAllCache } from '@/api/cache'

const filter = reactive({ kbId: '' })
const cacheList = ref([])
const total = ref(0)
const page = ref(0)
const size = ref(10)
const loading = ref(false)
const clearing = ref(false)

const detailVisible = ref(false)
const currentDetail = ref(null)

// 加载数据
const loadData = async () => {
  loading.value = true
  try {
    const res = await getCacheList({
      page: page.value,
      size: size.value,
      kbId: filter.kbId || undefined
    })
    cacheList.value = res.items
    total.value = res.total
  } catch (error) {
    ElMessage.error('加载缓存列表失败')
  } finally {
    loading.value = false
  }
}

// 重置筛选
const resetFilter = () => {
  filter.kbId = ''
  page.value = 0
  loadData()
}

// 查看详情
const viewDetail = async (key) => {
  try {
    const res = await getCacheDetail(key)
    currentDetail.value = res
    detailVisible.value = true
  } catch (error) {
    ElMessage.error('获取详情失败')
  }
}

// 删除单个
const deleteItem = async (key) => {
  try {
    await ElMessageBox.confirm('确定删除该缓存吗？', '提示', { type: 'warning' })
    await deleteCache(key)
    ElMessage.success('删除成功')
    loadData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

// 清空所有
const clearAll = async () => {
  try {
    await ElMessageBox.confirm('确定清空所有缓存吗？此操作不可恢复！', '警告', {
      type: 'error',
      confirmButtonText: '清空',
      confirmButtonClass: 'el-button--danger'
    })
    clearing.value = true
    const count = await clearAllCache()
    ElMessage.success(`已清空 ${count} 条缓存`)
    loadData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('操作失败')
    }
  } finally {
    clearing.value = false
  }
}

// 时间格式化
const formatTime = (ts) => {
  if (!ts) return ''
  const date = new Date(ts)
  return date.toLocaleString()
}

const closeDetail = () => {
  detailVisible.value = false
  currentDetail.value = null
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.cache-manage {
  padding: 20px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.filter-form {
  margin-bottom: 20px;
}
.answer-card {
  margin-bottom: 10px;
}
</style>