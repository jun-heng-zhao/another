<template>
  <div class="user-setup">
    <el-card class="setup-card">
      <template #header>
        <div class="card-header">
          <h2>欢迎使用病历书写系统</h2>
          <p class="subtitle">首次使用，请设置您的基本信息</p>
        </div>
      </template>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        class="setup-form"
      >
        <el-form-item label="用户ID" prop="userId">
          <el-input
            v-model="form.userId"
            placeholder="请输入用户ID"
            prefix-icon="User"
          />
        </el-form-item>

        <el-form-item label="姓名" prop="userName">
          <el-input
            v-model="form.userName"
            placeholder="请输入您的姓名"
            prefix-icon="UserFilled"
          />
        </el-form-item>

        <el-form-item label="科室" prop="department">
          <el-input
            v-model="form.department"
            placeholder="请输入所在科室"
            prefix-icon="OfficeBuilding"
          />
        </el-form-item>

        <el-form-item label="默认输入方式" prop="defaultInputMode">
          <el-radio-group v-model="form.defaultInputMode">
            <el-radio-button label="voice">
              <el-icon><Microphone /></el-icon> 语音输入
            </el-radio-button>
            <el-radio-button label="selection">
              <el-icon><Mouse /></el-icon> 选择输入
            </el-radio-button>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="自动保存">
          <el-switch
            v-model="form.autoSave"
            active-text="开启"
            inactive-text="关闭"
          />
        </el-form-item>

        <el-form-item v-if="form.autoSave" label="自动保存间隔（秒）">
          <el-slider
            v-model="form.autoSaveInterval"
            :min="5"
            :max="60"
            :step="5"
            show-stops
            show-input
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button
          type="primary"
          size="large"
          class="submit-btn"
          @click="handleSubmit"
          :loading="loading"
        >
          开始使用
        </el-button>
      </template>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useSettingsStore } from '@/stores/settings'
import { User, UserFilled, OfficeBuilding, Microphone, Mouse } from '@element-plus/icons-vue'

const router = useRouter()
const settingsStore = useSettingsStore()
const formRef = ref()
const loading = ref(false)

const form = reactive({
  userId: '',
  userName: '',
  department: '',
  defaultInputMode: 'voice' as 'voice' | 'selection',
  autoSave: true,
  autoSaveInterval: 10
})

const rules = {
  userId: [{ required: true, message: '请输入用户ID', trigger: 'blur' }],
  userName: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  department: [{ required: true, message: '请输入科室', trigger: 'blur' }]
}

const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid: boolean) => {
    if (valid) {
      loading.value = true
      try {
        const success = await settingsStore.updateSettings({
          userId: form.userId,
          userName: form.userName,
          department: form.department,
          defaultInputMode: form.defaultInputMode,
          autoSave: form.autoSave,
          autoSaveInterval: form.autoSaveInterval
        })

        if (success) {
          ElMessage.success('设置保存成功')
          router.push('/')
        } else {
          ElMessage.error('设置保存失败')
        }
      } catch (error) {
        ElMessage.error('保存设置时出错')
      } finally {
        loading.value = false
      }
    }
  })
}
</script>

<style scoped>
.user-setup {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.setup-card {
  width: 100%;
  max-width: 500px;
}

.card-header {
  text-align: center;
}

.card-header h2 {
  margin: 0 0 10px 0;
  color: #303133;
}

.subtitle {
  color: #909399;
  margin: 0;
}

.setup-form {
  padding: 20px 0;
}

.submit-btn {
  width: 100%;
}
</style>
