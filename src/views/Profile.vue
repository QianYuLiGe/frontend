<template>
  <div class="profile">
    <el-card class="profile-card">
      <template #header>
        <h2>个人信息</h2>
      </template>

      <el-form label-width="120px" :model="userInfo" :rules="rules" ref="formRef">
        <el-form-item label="用户名">
          <el-input v-model="userInfo.username" disabled />
        </el-form-item>

        <el-form-item label="角色">
          <el-input v-model="userInfo.role" disabled />
        </el-form-item>

        <el-form-item label="创建时间">
          <el-input :value="formatDate(userInfo.createTime)" disabled />
        </el-form-item>

        <el-divider>修改用户名</el-divider>

        <el-form-item label="新用户名" prop="userInfo.newUsername">
          <el-input v-model="newUsername" placeholder="请输入新用户名" />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleChangeUsername" :loading="loading">保存用户名</el-button>
        </el-form-item>
      </el-form>

      <el-divider>修改密码</el-divider>
      <el-button type="primary" @click="openPasswordDialog">修改密码</el-button>
    </el-card>

    <!-- 修改密码对话框 -->
    <el-dialog v-model="passwordDialogVisible" title="修改密码" width="400px">
      <el-form :model="passwordForm" :rules="passwordRules" ref="passwordFormRef" label-width="100px">
        <el-form-item label="原密码" prop="oldPassword">
          <el-input v-model="passwordForm.oldPassword" type="password" show-password />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input v-model="passwordForm.newPassword" type="password" show-password />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input v-model="passwordForm.confirmPassword" type="password" show-password />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="passwordDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleChangePassword" :loading="passwordLoading">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
// 1. 重命名导入的changeUsername，避免和自定义函数名冲突
import { getUserInfo, changeUsername as apiChangeUsername, changePassword as apiChangePassword } from '@/api/user'
import { useUserStore } from '@/store/user'
// 2. 导入router（修复changePassword中router未定义的问题）
import { useRouter } from 'vue-router'

const userStore = useUserStore()
const router = useRouter() // 初始化router
const formRef = ref()
// const userInfo = ref({})
// 1. 将 newUsername 合并到 userInfo 中，或创建一个专门的表单对象
const userInfo = ref({
  username: '',
  role: '',
  createTime: '',
  newUsername: '' // 新增字段
})

// 补充表单校验规则（修复模板中:rules="rules"未定义的问题）
const rules = {
  newUsername: [
    { required: true, message: '请输入新用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度需在3-20个字符之间', trigger: 'blur' }
  ]
}

// 获取用户信息
const fetchUserInfo = async () => {
  try {
    const res = await getUserInfo()
    userInfo.value = res
  } catch (error) {
    ElMessage.error('获取用户信息失败：' + (error.message || ''))
  }
}
onMounted(fetchUserInfo)

// 修改用户名（重命名函数，避免和导入的API名冲突）
const newUsername = ref('')
const loading = ref(false)
const handleChangeUsername = async () => {
  // 先校验表单
  try {
    await formRef.value.validateField('newUsername')
  } catch (error) {
    console.error('表单校验失败：', error); // 新增：打印校验错误
    ElMessage.warning('表单校验失败：' + error.message); // 新增：提示具体校验问题
    return // 校验失败则终止
  }

  loading.value = true
  // 关键：在使用前声明newName变量（提升作用域，确保后续都能访问）
  const newName = newUsername.value.trim()
  try {
    // console.log('调用修改用户名API，参数：', { newUsername: newName }); // 新增：打印请求参数
    // 调用重命名后的API函数
    // await apiChangeUsername({ newUsername: newUsername.value.trim() })
    // const res = await apiChangeUsername({ newUsername: newName }) // 新增：接收返回值
    // console.log('API返回结果：', res); // 新增：打印返回结果
    await apiChangeUsername({ newUsername: newName })
    ElMessage.success('用户名修改成功，请重新登录')
    // 更新 store 中的用户名
    // userStore.username = newUsername.value.trim()
    // 替换：调用action修改username（不再直接赋值）
    userStore.updateUsername(newName)
    // 清空输入
    newUsername.value = ''
    // 重新获取用户信息
    // fetchUserInfo()
    // 可选：提示用户重新登录
    await ElMessageBox.alert('用户名修改成功，请重新登录', '提示', {
      confirmButtonText: '确定'
    })
    userStore.logout()
    router.push('/login')
  } catch (error) {
    // 新增：打印完整错误信息（重点！）
    console.error('修改用户名失败详情：', error);
    console.error('后端返回数据：', error.response?.data);
    console.error('HTTP状态码：', error.response?.status);
    ElMessage.error(error.response?.data?.message || '修改失败')
  } finally {
    loading.value = false
  }
}

// 修改密码对话框
const passwordDialogVisible = ref(false)
const passwordFormRef = ref()
const passwordForm = ref({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})
const passwordRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '新密码长度不能少于6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (!value) {
          callback(new Error('请确认新密码'))
        } else if (value !== passwordForm.value.newPassword) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}
const passwordLoading = ref(false)

const openPasswordDialog = () => {
  passwordForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
  passwordDialogVisible.value = true
}

// 修改密码（重命名函数，统一命名规范）
const handleChangePassword = async () => {
  // 先校验表单
  try {
    await passwordFormRef.value.validate()
  } catch (error) {
    return // 校验失败则终止
  }

  passwordLoading.value = true
  try {
    // 调用重命名后的API函数
    await apiChangePassword({
      oldPassword: passwordForm.value.oldPassword,
      newPassword: passwordForm.value.newPassword
    })
    ElMessage.success('密码修改成功，请重新登录')
    passwordDialogVisible.value = false
    // 退出登录并跳转到登录页
    userStore.logout()
    router.push('/login')
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '修改失败')
  } finally {
    passwordLoading.value = false
  }
}

// 日期格式化
const formatDate = (dateStr) => {
  if (!dateStr) return ''
  try {
    const date = new Date(dateStr)
    return date.toLocaleString()
  } catch (error) {
    return dateStr // 格式化失败则返回原字符串
  }
}
</script>

<style scoped>
.profile {
  display: flex;
  justify-content: center;
  padding: 30px;
}
.profile-card {
  width: 600px;
}
</style>


























<!--<template>-->
<!--  <div class="profile">-->
<!--    <el-card class="profile-card">-->
<!--      <template #header>-->
<!--        <h2>个人信息</h2>-->
<!--      </template>-->

<!--      <el-form label-width="120px" :model="userInfo" :rules="rules" ref="formRef">-->
<!--        <el-form-item label="用户名">-->
<!--          <el-input v-model="userInfo.username" disabled />-->
<!--        </el-form-item>-->

<!--        <el-form-item label="角色">-->
<!--          <el-input v-model="userInfo.role" disabled />-->
<!--        </el-form-item>-->

<!--        <el-form-item label="创建时间">-->
<!--          <el-input :value="formatDate(userInfo.createTime)" disabled />-->
<!--        </el-form-item>-->

<!--        <el-divider>修改用户名</el-divider>-->

<!--        <el-form-item label="新用户名" prop="newUsername">-->
<!--          <el-input v-model="newUsername" placeholder="请输入新用户名" />-->
<!--        </el-form-item>-->

<!--        <el-form-item>-->
<!--          <el-button type="primary" @click="changeUsername" :loading="loading">保存用户名</el-button>-->
<!--        </el-form-item>-->
<!--      </el-form>-->

<!--      <el-divider>修改密码</el-divider>-->
<!--      <el-button type="primary" @click="openPasswordDialog">修改密码</el-button>-->
<!--    </el-card>-->

<!--    &lt;!&ndash; 修改密码对话框 &ndash;&gt;-->
<!--    <el-dialog v-model="passwordDialogVisible" title="修改密码" width="400px">-->
<!--      <el-form :model="passwordForm" :rules="passwordRules" ref="passwordFormRef" label-width="100px">-->
<!--        <el-form-item label="原密码" prop="oldPassword">-->
<!--          <el-input v-model="passwordForm.oldPassword" type="password" show-password />-->
<!--        </el-form-item>-->
<!--        <el-form-item label="新密码" prop="newPassword">-->
<!--          <el-input v-model="passwordForm.newPassword" type="password" show-password />-->
<!--        </el-form-item>-->
<!--        <el-form-item label="确认密码" prop="confirmPassword">-->
<!--          <el-input v-model="passwordForm.confirmPassword" type="password" show-password />-->
<!--        </el-form-item>-->
<!--      </el-form>-->
<!--      <template #footer>-->
<!--        <el-button @click="passwordDialogVisible = false">取消</el-button>-->
<!--        <el-button type="primary" @click="changePassword" :loading="passwordLoading">确定</el-button>-->
<!--      </template>-->
<!--    </el-dialog>-->
<!--  </div>-->
<!--</template>-->

<!--<script setup>-->
<!--import { ref, onMounted } from 'vue'-->
<!--import { ElMessage } from 'element-plus'-->
<!--import { getUserInfo, changeUsername, changePassword } from '@/api/user'-->
<!--import { useUserStore } from '@/store/user'-->

<!--const userStore = useUserStore()-->
<!--const formRef = ref()-->
<!--const userInfo = ref({})-->

<!--// 获取用户信息-->
<!--const fetchUserInfo = async () => {-->
<!--  try {-->
<!--    const res = await getUserInfo()-->
<!--    userInfo.value = res-->
<!--  } catch (error) {-->
<!--    ElMessage.error('获取用户信息失败')-->
<!--  }-->
<!--}-->
<!--onMounted(fetchUserInfo)-->

<!--// 修改用户名-->
<!--const newUsername = ref('')-->
<!--const loading = ref(false)-->
<!--const changeUsername = async () => {-->
<!--  if (!newUsername.value) {-->
<!--    ElMessage.warning('请输入新用户名')-->
<!--    return-->
<!--  }-->
<!--  loading.value = true-->
<!--  try {-->
<!--    await changeUsername({ newUsername: newUsername.value })-->
<!--    ElMessage.success('用户名修改成功，请重新登录')-->
<!--    // 更新 store 中的用户名-->
<!--    userStore.username = newUsername.value-->
<!--    // 清空输入-->
<!--    newUsername.value = ''-->
<!--    // 重新获取用户信息-->
<!--    fetchUserInfo()-->
<!--  } catch (error) {-->
<!--    ElMessage.error(error.response?.data?.message || '修改失败')-->
<!--  } finally {-->
<!--    loading.value = false-->
<!--  }-->
<!--}-->

<!--// 修改密码对话框-->
<!--const passwordDialogVisible = ref(false)-->
<!--const passwordFormRef = ref()-->
<!--const passwordForm = ref({-->
<!--  oldPassword: '',-->
<!--  newPassword: '',-->
<!--  confirmPassword: ''-->
<!--})-->
<!--const passwordRules = {-->
<!--  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],-->
<!--  newPassword: [{ required: true, message: '请输入新密码', trigger: 'blur' }],-->
<!--  confirmPassword: [-->
<!--    { required: true, message: '请确认新密码', trigger: 'blur' },-->
<!--    {-->
<!--      validator: (rule, value, callback) => {-->
<!--        if (value !== passwordForm.value.newPassword) {-->
<!--          callback(new Error('两次输入的密码不一致'))-->
<!--        } else {-->
<!--          callback()-->
<!--        }-->
<!--      },-->
<!--      trigger: 'blur'-->
<!--    }-->
<!--  ]-->
<!--}-->
<!--const passwordLoading = ref(false)-->

<!--const openPasswordDialog = () => {-->
<!--  passwordForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }-->
<!--  passwordDialogVisible.value = true-->
<!--}-->

<!--const changePassword = async () => {-->
<!--  await passwordFormRef.value.validate()-->
<!--  passwordLoading.value = true-->
<!--  try {-->
<!--    await changePassword({-->
<!--      oldPassword: passwordForm.value.oldPassword,-->
<!--      newPassword: passwordForm.value.newPassword-->
<!--    })-->
<!--    ElMessage.success('密码修改成功，请重新登录')-->
<!--    passwordDialogVisible.value = false-->
<!--    // 可选：退出登录-->
<!--    userStore.logout()-->
<!--    router.push('/login')-->
<!--  } catch (error) {-->
<!--    ElMessage.error(error.response?.data?.message || '修改失败')-->
<!--  } finally {-->
<!--    passwordLoading.value = false-->
<!--  }-->
<!--}-->

<!--const formatDate = (dateStr) => {-->
<!--  if (!dateStr) return ''-->
<!--  const date = new Date(dateStr)-->
<!--  return date.toLocaleString()-->
<!--}-->
<!--</script>-->

<!--<style scoped>-->
<!--.profile {-->
<!--  display: flex;-->
<!--  justify-content: center;-->
<!--  padding: 30px;-->
<!--}-->
<!--.profile-card {-->
<!--  width: 600px;-->
<!--}-->
<!--</style>-->