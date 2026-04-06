<template>
  <div>
    <div style="margin-bottom: 20px">
      <el-button v-if="isAdmin" type="primary" @click="handleAdd">新建知识库</el-button>
    </div>
    <el-table :data="kbList" border stripe>
      <el-table-column prop="kbName" label="名称" width="200"></el-table-column>
      <el-table-column prop="description" label="描述" show-overflow-tooltip></el-table-column>
      <el-table-column prop="owner.username" label="创建者" width="120"></el-table-column>
      <el-table-column prop="createTime" label="创建时间" width="180">
        <template #default="{ row }">
          {{ formatDate(row.createTime) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="220" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" size="small" @click="viewDocs(row.kbId)">文档管理</el-button>
          <el-button v-if="isAdmin || row.owner?.id === userId" type="warning" size="small" @click="handleEdit(row)">编辑</el-button>
          <el-button v-if="isAdmin || row.owner?.id === userId" type="danger" size="small" @click="handleDelete(row)">删除</el-button>
<!--          <el-button type="primary" size="small" @click="$router.push(`/doc/${row.kbId}`)">查看文档</el-button>-->
        </template>
      </el-table-column>
    </el-table>

    <!-- 新建/编辑对话框 -->
    <el-dialog :title="dialogTitle" v-model="dialogVisible" width="500px">
      <el-form :model="form" :rules="rules" ref="formRef" label-width="80px">
        <el-form-item label="名称" prop="kbName">
          <el-input v-model="form.kbName" placeholder="请输入知识库名称" />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入描述" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitForm" :loading="submitting">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
// import {createRouter as $router, useRouter} from 'vue-router'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getKbList, createKb, updateKb, deleteKb } from '@/api/kb'
import { useUserStore } from '@/store/user'
import dayjs from 'dayjs'

const router = useRouter()
const userStore = useUserStore()
const kbList = ref([])
const dialogVisible = ref(false)
const dialogTitle = ref('新建知识库')
const submitting = ref(false)
const formRef = ref()
const form = ref({
  kbName: '',
  description: ''
})
const currentKbId = ref('')

const isAdmin = computed(() => userStore.role === 'ADMIN')
const userId = computed(() => userStore.userId) // 需要 store 中有 userId，建议在 setUserInfo 时存储

const formatDate = (date) => {
  return dayjs(date).format('YYYY-MM-DD HH:mm')
}

const fetchList = async () => {
  const res = await getKbList()
  kbList.value = res
}

const handleAdd = () => {
  dialogTitle.value = '新建知识库'
  form.value = { kbName: '', description: '' }
  currentKbId.value = ''
  dialogVisible.value = true
}

const handleEdit = (row) => {
  dialogTitle.value = '编辑知识库'
  form.value = { kbName: row.kbName, description: row.description }
  currentKbId.value = row.kbId
  dialogVisible.value = true
}

const handleDelete = (row) => {
  ElMessageBox.confirm(`确定删除知识库 "${row.kbName}" 吗？`, '提示', {
    type: 'warning'
  }).then(async () => {
    await deleteKb(row.kbId)
    ElMessage.success('删除成功')
    fetchList()
  }).catch(() => {})
}

const viewDocs = (kbId) => {
  router.push(`/doc/${kbId}`)
}

const rules = {
  kbName: [{ required: true, message: '请输入知识库名称', trigger: 'blur' }]
}

const submitForm = async () => {
  await formRef.value.validate()
  submitting.value = true
  try {
    if (currentKbId.value) {
      await updateKb(currentKbId.value, form.value)
      ElMessage.success('修改成功')
    } else {
      await createKb(form.value)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    fetchList()
  } catch (error) {
    console.error(error)
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  fetchList()
})
</script>
<!--<template>-->
<!--  <div>-->
<!--    <div style="margin-bottom: 20px; display: flex; justify-content: space-between">-->
<!--      <el-input v-model="searchKeyword" placeholder="搜索知识库" style="width: 300px" @input="handleSearch" />-->
<!--      <el-button v-if="isAdmin" type="primary" @click="handleCreate">新建知识库</el-button>-->
<!--    </div>-->

<!--    <el-table :data="filteredList" border style="width: 100%">-->
<!--      <el-table-column prop="kbName" label="知识库名称" width="200" />-->
<!--      <el-table-column prop="description" label="描述" />-->
<!--      <el-table-column prop="docCount" label="文档数量" width="100" />-->
<!--      <el-table-column prop="ownerName" label="创建者" width="120" />-->
<!--      <el-table-column prop="createTime" label="创建时间" width="180">-->
<!--        <template #default="scope">-->
<!--          {{ formatDate(scope.row.createTime) }}-->
<!--        </template>-->
<!--      </el-table-column>-->
<!--      <el-table-column label="操作" width="200">-->
<!--        <template #default="scope">-->
<!--          <el-button size="small" @click="viewDocs(scope.row)">查看文档</el-button>-->
<!--          <el-button v-if="isAdmin" size="small" type="primary" @click="handleEdit(scope.row)">编辑</el-button>-->
<!--          <el-button v-if="isAdmin" size="small" type="danger" @click="handleDelete(scope.row)">删除</el-button>-->
<!--        </template>-->
<!--      </el-table-column>-->
<!--    </el-table>-->

<!--    &lt;!&ndash; 新建/编辑知识库弹窗 &ndash;&gt;-->
<!--    <el-dialog :title="dialogTitle" v-model="dialogVisible" width="500px">-->
<!--      <el-form :model="kbForm" :rules="rules" ref="formRef" label-width="100px">-->
<!--        <el-form-item label="知识库名称" prop="kbName">-->
<!--          <el-input v-model="kbForm.kbName" />-->
<!--        </el-form-item>-->
<!--        <el-form-item label="描述" prop="description">-->
<!--          <el-input v-model="kbForm.description" type="textarea" :rows="3" />-->
<!--        </el-form-item>-->
<!--      </el-form>-->
<!--      <template #footer>-->
<!--        <span>-->
<!--          <el-button @click="dialogVisible = false">取消</el-button>-->
<!--          <el-button type="primary" @click="submitForm" :loading="submitting">确定</el-button>-->
<!--        </span>-->
<!--      </template>-->
<!--    </el-dialog>-->
<!--  </div>-->
<!--</template>-->

<!--<script setup>-->
<!--import { ref, computed, onMounted } from 'vue'-->
<!--import { ElMessage, ElMessageBox } from 'element-plus'-->
<!--import { getKbList, createKb, updateKb, deleteKb } from '@/api/kb'-->
<!--import { useUserStore } from '@/store/user'-->
<!--import { useRouter } from 'vue-router'-->

<!--const userStore = useUserStore()-->
<!--const router = useRouter()-->
<!--const isAdmin = computed(() => userStore.role === 'ADMIN')-->

<!--const kbList = ref([])-->
<!--const searchKeyword = ref('')-->
<!--const filteredList = computed(() => {-->
<!--  if (!searchKeyword.value) return kbList.value-->
<!--  return kbList.value.filter(item =>-->
<!--    item.kbName.includes(searchKeyword.value) ||-->
<!--    (item.description && item.description.includes(searchKeyword.value))-->
<!--  )-->
<!--})-->

<!--// 弹窗相关-->
<!--const dialogVisible = ref(false)-->
<!--const dialogTitle = ref('')-->
<!--const kbForm = ref({ kbName: '', description: '' })-->
<!--const editingId = ref(null)-->
<!--const submitting = ref(false)-->
<!--const formRef = ref()-->

<!--const rules = {-->
<!--  kbName: [{ required: true, message: '请输入知识库名称', trigger: 'blur' }]-->
<!--}-->

<!--const fetchList = async () => {-->
<!--  try {-->
<!--    const res = await getKbList()-->
<!--    kbList.value = res-->
<!--  } catch (error) {-->
<!--    console.error(error)-->
<!--  }-->
<!--}-->

<!--onMounted(() => {-->
<!--  fetchList()-->
<!--})-->

<!--const formatDate = (dateStr) => {-->
<!--  if (!dateStr) return ''-->
<!--  const date = new Date(dateStr)-->
<!--  return `${date.getFullYear()}-${date.getMonth()+1}-${date.getDate()} ${date.getHours()}:${date.getMinutes()}`-->
<!--}-->

<!--const handleCreate = () => {-->
<!--  dialogTitle.value = '新建知识库'-->
<!--  kbForm.value = { kbName: '', description: '' }-->
<!--  editingId.value = null-->
<!--  dialogVisible.value = true-->
<!--}-->

<!--const handleEdit = (row) => {-->
<!--  dialogTitle.value = '编辑知识库'-->
<!--  kbForm.value = { kbName: row.kbName, description: row.description || '' }-->
<!--  editingId.value = row.kbId-->
<!--  dialogVisible.value = true-->
<!--}-->

<!--const submitForm = async () => {-->
<!--  await formRef.value.validate()-->
<!--  submitting.value = true-->
<!--  try {-->
<!--    if (editingId.value) {-->
<!--      await updateKb({ kbId: editingId.value, ...kbForm.value })-->
<!--      ElMessage.success('修改成功')-->
<!--    } else {-->
<!--      await createKb(kbForm.value)-->
<!--      ElMessage.success('创建成功')-->
<!--    }-->
<!--    dialogVisible.value = false-->
<!--    fetchList()-->
<!--  } catch (error) {-->
<!--    console.error(error)-->
<!--  } finally {-->
<!--    submitting.value = false-->
<!--  }-->
<!--}-->

<!--const handleDelete = (row) => {-->
<!--  ElMessageBox.confirm(`确定删除知识库 "${row.kbName}" 吗？`, '提示', {-->
<!--    confirmButtonText: '确定',-->
<!--    cancelButtonText: '取消',-->
<!--    type: 'warning'-->
<!--  }).then(async () => {-->
<!--    try {-->
<!--      await deleteKb(row.kbId)-->
<!--      ElMessage.success('删除成功')-->
<!--      fetchList()-->
<!--    } catch (error) {-->
<!--      console.error(error)-->
<!--    }-->
<!--  }).catch(() => {})-->
<!--}-->

<!--const handleSearch = () => {-->
<!--  // 搜索已通过计算属性实现-->
<!--}-->

<!--const viewDocs = (row) => {-->
<!--  router.push(`/doc/${row.kbId}`)-->
<!--}-->
<!--</script>-->