<template>
  <PageLayout title="系统设置">
    <el-card class="settings-card">
      <template #header>
        <div class="card-header">
          <span>用户设置</span>
        </div>
      </template>

      <div v-loading="loading" class="settings-content">
        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
        >
        <el-form-item label="用户ID" prop="userId">
          <el-input v-model="form.userId" placeholder="请输入用户ID" />
        </el-form-item>

        <el-form-item label="姓名" prop="userName">
          <el-input v-model="form.userName" placeholder="请输入您的姓名" />
        </el-form-item>

        <el-form-item label="科室" prop="department">
          <el-input v-model="form.department" placeholder="请输入所在科室" />
        </el-form-item>

        <el-divider />

        <el-form-item label="默认输入方式" prop="defaultInputMode">
          <el-radio-group v-model="form.defaultInputMode">
            <el-radio-button label="voice">语音输入</el-radio-button>
            <el-radio-button label="selection">选择输入</el-radio-button>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="默认模板">
          <el-select v-model="form.defaultTemplateId" placeholder="请选择默认模板" clearable>
            <el-option
              v-for="template in templateStore.templates"
              :key="template.templateId"
              :label="template.templateName"
              :value="template.templateId"
            />
          </el-select>
        </el-form-item>

        <el-divider />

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

        <el-form-item label="病历保存路径">
          <el-input v-model="form.savePath" placeholder="默认保存路径" :readonly="isElectron">
            <template #append>
              <el-button @click="selectSavePath">
                {{ isElectron ? '选择路径' : '输入路径' }}
              </el-button>
            </template>
          </el-input>
          <div class="form-hint" v-if="!isElectron">
            浏览器环境：可以直接输入或粘贴保存路径
          </div>
        </el-form-item>
      </el-form>
      </div>

      <template #footer>
        <el-button type="primary" @click="handleSave" :loading="saving">
          保存设置
        </el-button>
        <el-button @click="goBack">取消</el-button>
      </template>
    </el-card>
  </PageLayout>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useTemplateStore } from '@/stores/template'
import { useSettingsStore } from '@/stores/settings'
import PageLayout from '@/components/PageLayout.vue'

const router = useRouter()
const settingsStore = useSettingsStore()
const templateStore = useTemplateStore()
const formRef = ref()
const saving = ref(false)
const loading = ref(false)

const isElectron = computed(() => !!window.electronAPI)

const form = reactive({
  userId: '',
  userName: '',
  department: '',
  defaultTemplateId: null as string | null,
  defaultInputMode: 'voice' as 'voice' | 'selection',
  autoSave: true,
  autoSaveInterval: 10,
  savePath: ''
})

const rules = {
  userId: [{ required: true, message: '请输入用户ID', trigger: 'blur' }],
  userName: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  department: [{ required: true, message: '请输入科室', trigger: 'blur' }]
}

onMounted(async () => {
  console.log('Settings页面开始加载')
  loading.value = true
  try {
    console.log('开始加载设置和模板数据')
    await Promise.all([
      settingsStore.loadSettings(),
      templateStore.loadTemplates()
    ])
    console.log('数据加载完成')
    console.log('设置数据:', settingsStore.settings)
    console.log('模板数据:', templateStore.templates)
    
    const settings = settingsStore.settings
    form.userId = settings.userId
    form.userName = settings.userName
    form.department = settings.department
    form.defaultTemplateId = settings.defaultTemplateId
    form.defaultInputMode = settings.defaultInputMode
    form.autoSave = settings.autoSave
    form.autoSaveInterval = settings.autoSaveInterval
    form.savePath = settings.savePath
    
    console.log('表单数据已填充:', form)
  } catch (error) {
    console.error('加载设置失败:', error)
    ElMessage.error('加载设置失败')
  } finally {
    loading.value = false
    console.log('Settings页面加载完成')
  }
})

const selectSavePath = async () => {
  const path = await settingsStore.selectSavePath()
  if (path) {
    form.savePath = path
    ElMessage.success('路径选择成功')
  }
}

const handleSave = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid: boolean) => {
    if (valid) {
      saving.value = true
      try {
        const success = await settingsStore.updateSettings({
          userId: form.userId,
          userName: form.userName,
          department: form.department,
          defaultTemplateId: form.defaultTemplateId,
          defaultInputMode: form.defaultInputMode,
          autoSave: form.autoSave,
          autoSaveInterval: form.autoSaveInterval,
          savePath: form.savePath
        })

        if (success) {
          ElMessage.success('设置保存成功')
        } else {
          ElMessage.error('设置保存失败')
        }
      } catch (error) {
        ElMessage.error('保存设置时出错')
      } finally {
        saving.value = false
      }
    }
  })
}

const goBack = () => {
  router.back()
}
</script>

<style scoped>
.settings-page {
  padding: 20px;
  max-width: 800px;
  margin: 0 auto;
}

.settings-card {
  margin-top: 20px;
}

.card-header {
  font-weight: bold;
}

.settings-content {
  min-height: 200px;
}

.form-hint {
  margin-top: 5px;
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
}
</style>
