<template>
  <div class="document-manage">
    <!-- 知识库标题 -->
    <div class="header">
      <h2>{{ kbName }} - 文档管理</h2>
      <el-button type="primary" @click="uploadDialogVisible = true">上传文档</el-button>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-cards">
      <el-row :gutter="20">
        <el-col :span="8">
          <el-card shadow="hover" class="stat-card">
            <template #header>文档总数</template>
            <div class="stat-number">{{ stats.total }}</div>
          </el-card>
        </el-col>
        <el-col :span="16">
          <el-card shadow="hover" class="stat-card">
            <template #header>各类型文档</template>
            <div class="type-stats">
              <el-tag v-for="(count, type) in stats.typeStats" :key="type" class="type-tag">
                {{ type }}: {{ count }}
              </el-tag>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 搜索与筛选栏 -->
    <el-form :inline="true" :model="queryParams" class="search-form">
      <el-form-item label="文档类型">
        <el-select v-model="queryParams.type" placeholder="全部" clearable style="width: 120px">
          <el-option label="PDF" value="pdf" />
          <el-option label="Word" value="word" />
          <el-option label="TXT" value="txt" />
          <el-option label="其他" value="other" />
        </el-select>
      </el-form-item>
      <el-form-item label="关键词">
        <el-input v-model="queryParams.keyword" placeholder="文档名或关键词" clearable />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">搜索</el-button>
        <el-button @click="resetSearch">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 文档列表表格 -->
    <el-table :data="documentList" border stripe v-loading="loading">
      <el-table-column prop="name" label="文档名" min-width="200">
        <template #default="{ row }">
          <el-link type="primary" @click="previewDocument(row)">{{ row.name }}</el-link>
        </template>
      </el-table-column>
      <el-table-column prop="type" label="类型" width="80" />
      <el-table-column prop="size" label="大小" width="100">
        <template #default="{ row }">{{ formatSize(row.size) }}</template>
      </el-table-column>
      <el-table-column prop="keywords" label="关键词" min-width="150">
        <template #default="{ row }">
          <el-tag v-for="kw in row.keywords?.split(',')" :key="kw" size="small" style="margin-right: 5px">{{ kw }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="uploadTime" label="上传时间" width="160" />
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="downloadDocument(row)">下载</el-button>
          <el-button size="small" type="danger" @click="deleteDocument(row)" v-if="isAdmin">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <el-pagination
      background
      layout="prev, pager, next, total, sizes"
      :total="total"
      :page-sizes="[10, 20, 50]"
      v-model:current-page="queryParams.page"
      v-model:page-size="queryParams.size"
      @current-change="fetchDocuments"
      @size-change="fetchDocuments"
    />

    <!-- 上传文档对话框 -->
    <el-dialog v-model="uploadDialogVisible" title="上传文档" width="500px" @close="resetUpload">
      <el-upload
        drag
        action="#"
        :http-request="handleUpload"
        :on-success="handleUploadSuccess"
        :on-error="handleUploadError"
        :before-upload="beforeUpload"
        multiple
        :file-list="fileList"
      >
        <el-icon class="el-icon--upload"><upload-filled /></el-icon>
        <div class="el-upload__text">将文件拖到此处或<em>点击上传</em></div>
        <template #tip>
          <div class="el-upload__tip">
            支持 pdf / doc / docx / txt 格式，单个文件不超过 50MB
          </div>
        </template>
      </el-upload>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="uploadDialogVisible = false">关闭</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 文档预览对话框 -->
    <el-dialog v-model="previewVisible" :title="previewDoc?.name" width="70%" fullscreen>
      <div v-if="previewDoc?.type === 'pdf'">
        <iframe :src="previewUrl" style="width:100%; height:80vh;"></iframe>
      </div>
      <div v-else>
        <pre>{{ previewDoc?.plainText || '无预览内容' }}</pre>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { UploadFilled } from '@element-plus/icons-vue'
import { getDocumentList, uploadDocument, downloadDocument as downloadApi, deleteDocument as deleteApi, getDocumentDetail } from '@/api/document'
import { useUserStore } from '@/store/user'
import { getDocumentStats } from '@/api/document'
import { getKbDetail } from '@/api/kb'

const route = useRoute()
const kbId = route.params.kbId  // 从路由参数获取知识库ID
const kbName = ref('')           // 知识库名称（可由父组件传入或单独获取）

const userStore = useUserStore()
const isAdmin = computed(() => userStore.role === 'ADMIN')

// 查询参数
const queryParams = reactive({
  kbId: kbId,
  type: '',
  keyword: '',
  page: 0,
  size: 10
})

const documentList = ref([])
const total = ref(0)
const loading = ref(false)

// 上传相关
const uploadDialogVisible = ref(false)
const fileList = ref([])

// 预览相关
const previewVisible = ref(false)
const previewDoc = ref(null)
const previewUrl = ref('')

// 获取文档列表
const fetchDocuments = async () => {
  loading.value = true
  try {
    const res = await getDocumentList({
      kbId: queryParams.kbId,
      type: queryParams.type || undefined,
      keyword: queryParams.keyword || undefined,
      page: queryParams.page,
      size: queryParams.size
    })
    documentList.value = res.content
    total.value = res.total
  } catch (error) {
    console.error('获取文档列表失败', error)
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  queryParams.page = 0  // 重置到第一页
  fetchDocuments()
}

// 重置搜索
const resetSearch = () => {
  queryParams.type = ''
  queryParams.keyword = ''
  handleSearch()
}

// 文件大小格式化
const formatSize = (size) => {
  if (!size) return '0B'
  const units = ['B', 'KB', 'MB', 'GB']
  let index = 0
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024
    index++
  }
  return size.toFixed(2) + ' ' + units[index]
}

// 上传前校验
const beforeUpload = (file) => {
  const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain']
  if (!allowedTypes.includes(file.type)) {
    ElMessage.error('不支持的文件类型')
    return false
  }
  if (file.size > 50 * 1024 * 1024) {
    ElMessage.error('文件大小不能超过50MB')
    return false
  }
  return true
}

// 自定义上传
const handleUpload = async (options) => {
  const { file, onSuccess, onError, onProgress } = options
  const formData = new FormData()
  formData.append('file', file)
  formData.append('kbId', kbId)

  try {
    // 如果后端支持进度，可配置 onUploadProgress
    await uploadDocument(formData, (progressEvent) => {
      const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total)
      onProgress({ percent })
    })
    onSuccess('上传成功')
    ElMessage.success(`${file.name} 上传成功，后台处理中`)
    // 延迟刷新列表（等待后台处理完成）
    setTimeout(() => fetchDocuments(), 2000)
  } catch (error) {
    onError(error)
    ElMessage.error(`${file.name} 上传失败`)
  }
}

// const handleUpload = async (options) => {
//   const { file, onSuccess, onError, onProgress } = options;
//
//   const uploadWithOverwrite = async (overwrite) => {
//     const formData = new FormData();
//     formData.append('file', file);
//     formData.append('kbId', kbId);
//     formData.append('overwrite', overwrite);
//
//     try {
//       const response = await uploadDocument(formData, (progressEvent) => {
//         const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
//         onProgress({ percent });
//       });
//
//       if (response.status === 409) {
//         // 冲突，询问用户是否覆盖
//         await ElMessageBox.confirm(
//           response.data.message || '同名文档已存在，是否覆盖？覆盖将删除原文档并上传新文档。',
//           '提示',
//           {
//             confirmButtonText: '覆盖',
//             cancelButtonText: '取消',
//             type: 'warning'
//           }
//         );
//         // 用户确认覆盖，重新上传
//         await uploadWithOverwrite(true);
//         return;
//       }
//
//       if (response.status !== 202 && response.status !== 200) {
//         throw new Error(response.data?.message || '上传失败');
//       }
//
//       onSuccess('上传成功');
//       ElMessage.success(`${file.name} 上传成功，后台处理中`);
//       setTimeout(() => fetchDocuments(), 2000);
//
//     } catch (error) {
//       // 如果是用户取消覆盖，不报错
//       if (error === 'cancel') return;
//       onError(error);
//       ElMessage.error(error.message || `${file.name} 上传失败`);
//     }
//   };
//
//   await uploadWithOverwrite(false);
// };

// 替换原 handleUpload 方法
// const handleUpload = async (options) => {
//   const { file, onSuccess, onError, onProgress } = options;
//
//   // 封装上传请求
//   const uploadRequest = async (overwrite) => {
//     const formData = new FormData();
//     formData.append('file', file);
//     formData.append('kbId', kbId);
//     formData.append('overwrite', overwrite);
//
//     try {
//       // 调用上传接口（此时 409 会被当作成功响应返回）
//       const response = await uploadDocument(formData, (progressEvent) => {
//         const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
//         onProgress({ percent });
//       });
//
//       // 手动判断状态码
//       if (response.status === 409) {
//         // 409 冲突：同名文件存在，弹出确认框
//         try {
//           await ElMessageBox.confirm(
//             response.data.message || '同名文档已存在，是否覆盖？',
//             '提示',
//             {
//               confirmButtonText: '覆盖',
//               cancelButtonText: '取消',
//               type: 'warning'
//             }
//           );
//           // 用户确认覆盖，重新上传（overwrite=true）
//           await uploadRequest(true);
//         } catch (confirmError) {
//           // 用户取消覆盖
//           if (confirmError !== 'cancel') {
//             onError(confirmError);
//             ElMessage.info('已取消上传');
//           }
//         }
//       } else if (response.status === 202 || response.status === 200) {
//         // 上传成功
//         onSuccess('上传成功');
//         ElMessage.success(`${file.name} 上传成功，后台处理中`);
//         setTimeout(() => fetchDocuments(), 2000);
//       } else {
//         // 其他错误（如 400/500）
//         onError(new Error(response.data.message || '上传失败'));
//         ElMessage.error(response.data.message || `${file.name} 上传失败`);
//       }
//
//     } catch (error) {
//       // 网络错误等（非状态码错误）
//       onError(error);
//       ElMessage.error(`网络异常，${file.name} 上传失败`);
//     }
//   };
//
//   // 首次上传：overwrite=false
//   await uploadRequest(false);
// };

// const handleUploadSuccess = (response, file) => {
//   // 可做额外处理
// }

// const handleUploadError = (error, file) => {
//   console.error('上传失败', error)
// }
const handleUploadError = (error) => {
  console.error('上传失败', error)
}

const resetUpload = () => {
  fileList.value = []
}

// 预览文档
const previewDocument = async (row) => {
  if (row.type === 'pdf') {
    // PDF 直接通过后端下载接口预览
    // previewUrl.value = `/api/document/download/${row.docId}`
    // 对可预览类型使用预览接口
    previewUrl.value = `/api/document/preview/${row.docId}`;
    previewDoc.value = row
    // const detail1 = await getDocumentDetail(row.docId)
    // previewDoc.value = detail1
    previewVisible.value = true
  } else {
    // 非 PDF 获取详细内容（plainText）
    try {
      const detail = await getDocumentDetail(row.docId)
      previewDoc.value = detail
      previewVisible.value = true
    } catch (error) {
      ElMessage.error('获取文档详情失败')
    }
  }
}

// 下载文档
// const downloadDocument = async (row) => {
//   try {
//     const res = await downloadApi(row.docId)
//     // 创建 blob 链接并触发下载
//     const blob = new Blob([res.data])
//     const link = document.createElement('a')
//     link.href = URL.createObjectURL(blob)
//     link.download = row.name
//     link.click()
//     URL.revokeObjectURL(link.href)
//   } catch (error) {
//     ElMessage.error('下载失败')
//   }
// }
const downloadDocument = async (row) => {
  try {
    const response = await downloadApi(row.docId)
    // 状态码 200，正常处理 blob
    const blob = new Blob([response.data])
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = row.name
    link.click()
    URL.revokeObjectURL(link.href)
  } catch (error) {
    // 状态码非 2xx，且后端返回了错误信息（可能是 JSON）
    if (error.response) {
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const errData = JSON.parse(reader.result)
          ElMessage.error(errData.message || '下载失败')
        } catch (e) {
          ElMessage.error('下载失败')
        }
      }
      reader.readAsText(error.response.data)
    } else {
      ElMessage.error('下载失败')
    }
  }
}

// 删除文档
const deleteDocument = async (row) => {
  try {
    await ElMessageBox.confirm(`确定删除文档 "${row.name}" 吗？`, '提示', {
      type: 'warning'
    })
    await deleteApi(row.docId)
    ElMessage.success('删除成功')
    fetchDocuments()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}
const stats = ref({})
const fetchStats = async () => {
  try {
    const res = await getDocumentStats(kbId)
    stats.value = res
  } catch (error) {
    console.error('获取文档统计失败', error)
  }
}

const fetchKbName = async () => {
  try {
    const res = await getKbDetail(kbId)
    kbName.value = res.kbName
  } catch (error) {
    console.error('获取知识库名称失败', error)
  }
}

onMounted(() => {
  fetchDocuments()
  // 可选：获取知识库名称
  // getKbDetail(kbId).then(res => kbName.value = res.kbName)
  fetchStats()
  fetchKbName()
})
</script>

<style scoped>
.document-manage {
  padding: 20px;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}
.search-form {
  margin-bottom: 20px;
}
.stats-cards {
  margin-bottom: 20px;
}
.stat-card {
  text-align: center;
  /* 核心：缩小卡片内边距（上下内边距从默认16px→8px） */
  --el-card-padding: 8px 16px;
  /* 缩小卡片头部内边距（标题区域更紧凑） */
  --el-card-header-padding: 6px 16px;
  /* 可选：限制最大高度（防止内容过多时撑高，根据需求调整） */
  max-height: 100px;
  height: 80px;
  /* 让卡片内容垂直居中，避免高度缩小时内容偏移 */
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.stat-number {
  font-size: 28px; /* 从36px略缩，不影响可读性 */
  font-weight: bold;
  color: #409EFF;
  /* 缩小数值上下间距（关键：减少高度占用） */
  margin: 5px 0;
  line-height: 1.2; /* 行高紧凑，避免文字占过多高度 */
}
.type-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 8px; /* 标签间距略缩 */
  justify-content: center;
  /* 缩小标签区域上下间距 */
  margin: 3px 0;
}
.type-tag {
  font-size: 12px; /* 略缩标签字体 */
  /* 缩小标签内边距，减少高度 */
  --el-tag-padding: 2px 8px;
}

</style>