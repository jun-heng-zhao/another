<template>
  <PageLayout title="门诊系统" toolbar>
    <template #toolbar>
      <el-button type="primary" @click="openTemplateDialog">
        <el-icon><Plus /></el-icon> 新增门诊记录
      </el-button>
      <el-button type="success" @click="openCreateTemplateDialog">
        <el-icon><DocumentCopy /></el-icon> 创建模板
      </el-button>
    </template>

    <el-card class="outpatient-card">
      <template #header>
        <div class="card-header">
          <span>门诊信息管理</span>
        </div>
      </template>

      <!-- 模板选择 -->
      <div class="template-selector" v-if="!selectedTemplate">
        <div class="template-selector-header">
          <h3>选择模板</h3>
          <el-button type="success" @click="openCreateTemplateDialog">
            <el-icon><Plus /></el-icon> 创建模板
          </el-button>
        </div>
        <el-select v-model="selectedTemplateId" placeholder="请选择门诊模板" @change="loadTemplate" style="width: 100%; margin-bottom: 20px;">
          <el-option 
            v-for="template in templateStore.templates" 
            :key="template.templateId" 
            :label="template.templateName" 
            :value="template.templateId"
          />
        </el-select>
        <el-button type="primary" v-if="selectedTemplateId" @click="createRecord">创建门诊记录</el-button>
      </div>

      <!-- 记录编辑 -->
      <div v-else class="record-editor">
        <div class="editor-header">
          <h3>{{ selectedTemplate?.templateName }}</h3>
          <el-button @click="resetForm">重置</el-button>
          <el-button type="primary" @click="saveRecord">保存</el-button>
        </div>

        <div class="record-content">
          <div
            v-for="(fragment, index) in selectedTemplate?.content || []"
            :key="fragment.fragmentId"
            class="form-fragment"
          >
            <template v-if="fragment.type === 'fixed'">
              <span v-if="fragment.text === '\n'" class="newline"></span>
              <span v-else class="fixed-text" :style="fragment.style">{{ fragment.text }}</span>
            </template>
            <template v-else>
              <el-input
                v-model="formData[getFieldKey(fragment, index)]"
                class="input-field"
                :placeholder="'请输入' + (fragment.wordCategory || '内容')"
                :style="fragment.style"
              />
            </template>
          </div>
        </div>

        <div class="editor-actions">
          <el-button @click="goBack">取消</el-button>
          <el-button type="success" @click="completeRecord">完成</el-button>
          <el-button type="primary" @click="exportToWord">导出Word</el-button>
        </div>
      </div>
    </el-card>

    <!-- 模板选择对话框 -->
    <el-dialog
      v-model="templateDialogVisible"
      title="选择模板"
      width="500px"
    >
      <el-form :model="templateForm" label-position="left" label-width="100px">
        <el-form-item label="选择模板">
          <el-select v-model="templateForm.templateId" placeholder="请选择模板" style="width: 100%;">
            <el-option 
              v-for="template in templateStore.templates" 
              :key="template.templateId" 
              :label="template.templateName" 
              :value="template.templateId"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="templateDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmTemplateSelection">确定</el-button>
      </template>
    </el-dialog>

    <!-- 创建模板对话框 -->
    <el-dialog
      v-model="createTemplateDialogVisible"
      title="创建门诊模板"
      width="600px"
    >
      <el-form :model="newTemplateForm" label-position="left" label-width="100px">
        <el-form-item label="模板名称">
          <el-input v-model="newTemplateForm.templateName" placeholder="请输入模板名称" style="width: 100%;" />
        </el-form-item>
        <el-form-item label="模板内容">
          <el-input
            v-model="newTemplateForm.content"
            type="textarea"
            :rows="10"
            placeholder="请输入模板内容，使用 {{变量名}} 表示输入字段"
            style="width: 100%;"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createTemplateDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="createTemplate">确定</el-button>
      </template>
    </el-dialog>
  </PageLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useTemplateStore } from '@/stores/template'
import { useRecordStore } from '@/stores/record'
import { useSettingsStore } from '@/stores/settings'
import PageLayout from '@/components/PageLayout.vue'
import type { Template, TemplateFragment, MedicalRecord } from '@/types'
import { Plus } from '@element-plus/icons-vue'

// 路由实例
const router = useRouter()
// 模板存储实例
const templateStore = useTemplateStore()
// 病历存储实例
const recordStore = useRecordStore()
// 设置存储实例
const settingsStore = useSettingsStore()

// 选中的模板ID
const selectedTemplateId = ref('')
// 选中的模板对象
const selectedTemplate = ref<Template | null>(null)
// 表单数据
const formData = ref<Record<string, string>>({})
// 模板选择对话框可见性
const templateDialogVisible = ref(false)
// 创建模板对话框可见性
const createTemplateDialogVisible = ref(false)

// 模板表单数据
const templateForm = ref({
  templateId: ''
})

// 新模板表单数据
const newTemplateForm = ref({
  templateName: '',
  content: ''
})

// 所有模板列表
const templates = computed(() => templateStore.templates)



// 组件挂载时加载模板和设置
onMounted(async () => {
  await Promise.all([
    templateStore.loadTemplates(),
    settingsStore.loadSettings()
  ])
})

/**
 * 获取字段键名
 * @param fragment 模板片段
 * @param index 片段索引
 * @returns 字段键名
 */
const getFieldKey = (fragment: TemplateFragment, index: number) => {
  return fragment.fragmentId || `field_${index}`
}

/**
 * 加载模板
 * @description 根据选中的模板ID加载模板信息并初始化表单数据
 */
const loadTemplate = async () => {
  if (selectedTemplateId.value) {
    const template = templateStore.getTemplateById(selectedTemplateId.value)
    if (template) {
      selectedTemplate.value = template
      // 初始化表单数据
      formData.value = {}
      template.content.forEach((fragment, index) => {
        if (fragment.type === 'input') {
          formData.value[getFieldKey(fragment, index)] = fragment.text || ''
        }
      })
    }
  }
}

/**
 * 创建记录
 * @description 验证模板选择并加载模板数据
 */
const createRecord = () => {
  if (!selectedTemplate.value) {
    ElMessage.warning('请先选择模板')
    return
  }
  loadTemplate()
}

/**
 * 保存记录
 * @description 保存门诊记录到本地存储
 */
const saveRecord = async () => {
  if (!selectedTemplate.value) return

  const record = createMedicalRecord()
  const success = await recordStore.saveRecord(record)
  if (success) {
    ElMessage.success('门诊记录保存成功')
  } else {
    ElMessage.error('门诊记录保存失败')
  }
}

/**
 * 完成记录
 * @description 标记门诊记录为已完成并保存
 */
const completeRecord = async () => {
  if (!selectedTemplate.value) return

  const record = createMedicalRecord()
  record.status = 'completed'
  const success = await recordStore.saveRecord(record)
  if (success) {
    ElMessage.success('门诊记录已完成')
    goBack()
  } else {
    ElMessage.error('操作失败')
  }
}

/**
 * 创建医疗记录对象
 * @returns 医疗记录对象
 */
const createMedicalRecord = (): MedicalRecord => {
  const now = new Date().toISOString()
  const record: MedicalRecord = {
    recordId: `REC${Date.now()}${Math.floor(Math.random() * 1000)}`,
    templateId: selectedTemplate.value!.templateId,
    templateName: selectedTemplate.value!.templateName,
    fields: { ...formData.value },
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    createdBy: settingsStore.settings.userName || '未知',
    modifiedBy: settingsStore.settings.userName || '未知',
    category: '门诊记录'
  }
  return record
}

/**
 * 导出Word
 * @description 导出门诊记录为Word文档（功能开发中）
 */
const exportToWord = () => {
  // 实现导出Word功能
  ElMessage.info('导出功能开发中')
}

/**
 * 重置表单
 * @description 重置表单数据为模板默认值
 */
const resetForm = () => {
  if (selectedTemplate.value) {
    formData.value = {}
    selectedTemplate.value.content.forEach((fragment, index) => {
      if (fragment.type === 'input') {
        formData.value[getFieldKey(fragment, index)] = fragment.text || ''
      }
    })
  }
}

/**
 * 打开模板选择对话框
 * @description 显示模板选择对话框
 */
const openTemplateDialog = () => {
  templateDialogVisible.value = true
}

/**
 * 确认模板选择
 * @description 确认选择模板并加载模板数据
 */
const confirmTemplateSelection = () => {
  if (templateForm.value.templateId) {
    selectedTemplateId.value = templateForm.value.templateId
    loadTemplate()
    templateDialogVisible.value = false
  } else {
    ElMessage.warning('请选择模板')
  }
}

/**
 * 返回上一页
 * @description 导航回上一页
 */
const goBack = () => {
  router.back()
}

/**
 * 打开创建模板对话框
 * @description 显示创建模板对话框
 */
const openCreateTemplateDialog = () => {
  createTemplateDialogVisible.value = true
}

/**
 * 解析模板内容
 * @param content 模板内容字符串
 * @returns 解析后的模板片段数组
 */
const parseTemplateContent = (content: string): TemplateFragment[] => {
  const fragments: TemplateFragment[] = []
  const parts = content.split(/\{\{([^}]+)\}\}/g)
  
  parts.forEach((part, index) => {
    if (index % 2 === 0) {
      // 固定文本部分
      if (part) {
        fragments.push({
          fragmentId: `frag_${Date.now()}_${index}`,
          type: 'fixed',
          text: part
        })
      }
    } else {
      // 输入字段部分
      const fieldName = part.trim()
      fragments.push({
        fragmentId: `frag_${Date.now()}_${index}`,
        type: 'input',
        text: '',
        wordCategory: fieldName,
        displayText: `{{${fieldName}}}`
      })
    }
  })
  
  return fragments
}

/**
 * 创建模板
 * @description 创建新的门诊模板
 */
const createTemplate = async () => {
  if (!newTemplateForm.value.templateName.trim()) {
    ElMessage.warning('请输入模板名称')
    return
  }
  
  if (!newTemplateForm.value.content.trim()) {
    ElMessage.warning('请输入模板内容')
    return
  }
  
  const content = parseTemplateContent(newTemplateForm.value.content)
  
  const template = await templateStore.createTemplate(
    newTemplateForm.value.templateName.trim(),
    content,
    '门诊模板'
  )
  
  if (template) {
    ElMessage.success('模板创建成功')
    createTemplateDialogVisible.value = false
    // 重置表单
    newTemplateForm.value = {
      templateName: '',
      content: ''
    }
  } else {
    ElMessage.error('模板创建失败')
  }
}
</script>

<style scoped>
.outpatient-system {
  padding: 20px;
}

.outpatient-card {
  margin-top: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.template-selector {
  padding: 20px;
  text-align: center;
}

.template-selector-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.template-selector-header h3 {
  margin: 0;
  color: #303133;
}

.template-selector h3 {
  margin-bottom: 20px;
  color: #303133;
}

.template-selector .el-select {
  width: 400px;
  margin-right: 20px;
}

.record-editor {
  padding: 20px;
}

.editor-header {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid #ebeef5;
}

.editor-header h3 {
  flex: 1;
  margin: 0;
  color: #303133;
}

.record-content {
  background: #f9f9f9;
  padding: 20px;
  border-radius: 4px;
  margin-bottom: 20px;
}

.form-fragment {
  margin-bottom: 15px;
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
}

.fixed-text {
  white-space: pre-wrap;
  word-wrap: break-word;
  line-height: 1.6;
  margin-right: 10px;
}

.input-field {
  flex: 1;
  min-width: 200px;
}

.newline {
  display: block;
  width: 100%;
  height: 20px;
}

.editor-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
