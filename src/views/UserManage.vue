<template>
  <div class="user-manage">
    <div class="header">
      <h2>用户管理</h2>
      <el-button type="primary" @click="openCreateDialog">新建用户</el-button>
    </div>

    <el-row :gutter="20" class="search-bar">
      <el-col :span="8">
        <el-input v-model="keyword" placeholder="用户名搜索" clearable @clear="fetchData" @keyup.enter="fetchData">
          <template #append>
            <el-button @click="fetchData">搜索</el-button>
          </template>
        </el-input>
      </el-col>
    </el-row>

    <el-table :data="users" border stripe v-loading="loading">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="username" label="用户名" min-width="150" />
      <el-table-column prop="role" label="角色" width="100" />
      <el-table-column prop="createTime" label="创建时间" width="180" />
      <el-table-column label="操作" width="250" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="openEditDialog(row)">编辑</el-button>
          <el-button size="small" type="danger" @click="confirmDelete(row)" :disabled="row.role === 'ADMIN'">删除</el-button>
        </template>
      </el-table-column>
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

    <!-- 新建/编辑用户对话框 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="400px" @close="resetForm">
      <el-form :model="form" :rules="rules" ref="formRef" label-width="80px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" :disabled="isEdit && !isChangingUsername" />
          <el-checkbox v-if="isEdit" v-model="isChangingUsername" @change="handleChangeUsername">修改用户名</el-checkbox>
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="form.password" type="password" show-password :disabled="isEdit && !isChangingPassword" />
          <el-checkbox v-if="isEdit" v-model="isChangingPassword" @change="handleChangePassword">修改密码</el-checkbox>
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
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getUserList, createUser, updateUser, deleteUser } from '@/api/user'

const users = ref([])
const total = ref(0)
const page = ref(0)
const size = ref(10)
const keyword = ref('')
const loading = ref(false)

const fetchData = async () => {
  loading.value = true
  try {
    const params = {
      page: page.value,
      size: size.value,
      keyword: keyword.value || undefined
    }
    const res = await getUserList(params)
    users.value = res.content
    total.value = res.totalElements
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}
onMounted(fetchData)

// 新建/编辑对话框
const dialogVisible = ref(false)
const dialogTitle = ref('新建用户')
const isEdit = ref(false)
const currentUserId = ref(null)
const formRef = ref()
const form = ref({ username: '', password: '' })
const isChangingUsername = ref(false)
const isChangingPassword = ref(false)
const submitting = ref(false)

const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 50, message: '用户名长度3-50', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 100, message: '密码长度6-100', trigger: 'blur' }
  ]
}

const openCreateDialog = () => {
  isEdit.value = false
  dialogTitle.value = '新建用户'
  form.value = { username: '', password: '' }
  dialogVisible.value = true
}

const openEditDialog = (row) => {
  isEdit.value = true
  dialogTitle.value = '编辑用户'
  currentUserId.value = row.id
  form.value = { username: row.username, password: '' }
  isChangingUsername.value = false
  isChangingPassword.value = false
  dialogVisible.value = true
}

const handleChangeUsername = (val) => {
  if (!val) {
    form.value.username = users.value.find(u => u.id === currentUserId.value)?.username
  }
}

const handleChangePassword = (val) => {
  if (!val) {
    form.value.password = ''
  }
}

const submitForm = async () => {
  await formRef.value.validate()
  submitting.value = true
  try {
    if (isEdit.value) {
      const data = { userId: currentUserId.value }
      if (isChangingUsername.value && form.value.username) {
        data.newUsername = form.value.username
      }
      if (isChangingPassword.value && form.value.password) {
        data.newPassword = form.value.password
      }
      await updateUser(data)
      ElMessage.success('修改成功')
    } else {
      await createUser({ username: form.value.username, password: form.value.password })
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    fetchData()
  } catch (error) {
    // 错误已在拦截器处理
  } finally {
    submitting.value = false
  }
}

const resetForm = () => {
  formRef.value?.clearValidate()
}
//row.username === 'admin'
const confirmDelete = (row) => {
  if (row.role === 'ADMIN') {
    ElMessage.warning('不能删除管理员账号')
    return
  }
  ElMessageBox.confirm(`确定删除用户 ${row.username} 吗？`, '提示', {
    type: 'warning'
  }).then(async () => {
    await deleteUser(row.id)
    ElMessage.success('删除成功')
    fetchData()
  }).catch(() => {})
}
</script>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}
.search-bar {
  margin-bottom: 20px;
}
</style>