<template>
  <PageLayout :title="isNewRecord ? '新建病历' : '编辑病历'">

    <!-- 门诊部门及信息模块 -->
    <el-card class="department-info-card">
      <template #header>
        <div class="card-header">
          <span>门诊信息</span>
          <div class="header-actions">
            <el-select
              v-model="selectedOutpatientTemplateId"
              placeholder="选择门诊模板"
              @change="onOutpatientTemplateChange"
              size="small"
              style="margin-right: 10px;"
            >
              <el-option
                v-for="template in outpatientTemplates"
                :key="template.templateId"
                :label="template.templateName"
                :value="template.templateId"
              />
            </el-select>
            <el-button type="primary" size="small" @click="editDepartmentInfo">
              <el-icon><EditPen /></el-icon> 编辑
            </el-button>
          </div>
        </div>
      </template>
      <div class="department-info-content">
        <div class="info-item">
          <span class="info-label">门诊部门：</span>
          <span class="info-value">{{ settingsStore.settings.department || '未设置' }}</span>
        </div>
        <div class="info-item" v-if="settingsStore.settings.userName">
          <span class="info-label">医生：</span>
          <span class="info-value">{{ settingsStore.settings.userName }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">日期：</span>
          <span class="info-value">{{ currentDate }}</span>
        </div>
      </div>
      <!-- 门诊模板内容 -->
      <div v-if="currentOutpatientTemplate" class="outpatient-template-content">
        <div
          v-for="(fragment, index) in currentOutpatientTemplate.content"
          :key="fragment.fragmentId"
          class="form-fragment"
        >
          <template v-if="fragment.type === 'fixed'">
            <span v-if="fragment.text === '\n'" class="newline"></span>
            <span v-else class="fixed-text" :style="fragment.style">{{ fragment.text }}</span>
          </template>
          <template v-else>
            <el-input
              v-model="outpatientFormData[getFieldKey(fragment, index)]"
              class="input-field"
              :placeholder="'请输入' + (fragment.wordCategory || '内容')"
              :style="fragment.style"
            />
          </template>
        </div>
      </div>
    </el-card>

    <!-- 编辑门诊信息对话框 -->
    <el-dialog
      v-model="editDepartmentDialogVisible"
      title="编辑门诊信息"
      width="500px"
    >
      <el-form :model="departmentForm" label-width="80px">
        <el-form-item label="门诊部门">
          <el-input v-model="departmentForm.department" placeholder="请输入门诊部门" style="width: 100%" />
        </el-form-item>
        <el-form-item label="医生姓名">
          <el-input v-model="departmentForm.userName" placeholder="请输入医生姓名" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="editDepartmentDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="saveDepartmentInfo">确定</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 病历信息区域 -->
    <el-card class="record-info-card">
      <template #header>
        <span>病历信息</span>
      </template>
      <el-form :model="recordInfo" label-width="80px">
        <el-form-item label="病历名称">
          <el-input v-model="recordInfo.recordName" placeholder="请输入病历名称" style="width: 100%" />
        </el-form-item>
        <el-form-item label="模板选择">
          <el-select
            v-model="selectedTemplateId"
            placeholder="选择模板"
            @change="onTemplateChange"
            style="width: 100%"
          >
            <el-option
              v-for="template in templateStore.templates"
              :key="template.templateId"
              :label="template.templateName"
              :value="template.templateId"
            />
          </el-select>
        </el-form-item>
      </el-form>
    </el-card>

    <div class="editor-content">
      <!-- 主内容区域 -->
      <div class="main-content">
        <div class="editor-toolbar">
          <el-radio-group v-model="inputMode">
            <el-radio-button label="voice">
              <el-icon><Microphone /></el-icon> 语音输入
            </el-radio-button>
            <el-radio-button label="selection">
              <el-icon><Mouse /></el-icon> 选择输入
            </el-radio-button>
          </el-radio-group>

          <el-button-group>
            <el-button type="primary" @click="saveRecord" :loading="saving">
              <el-icon><DocumentChecked /></el-icon> 保存
            </el-button>
            <el-button type="success" @click="completeRecord" :loading="completing">
              <el-icon><CircleCheck /></el-icon> 完成
            </el-button>
            <el-button @click="exportToWord" :loading="exporting">
              <el-icon><Download /></el-icon> 导出Word
            </el-button>
            <el-button @click="extractInfo" :loading="extracting">
              <el-icon><MagicStick /></el-icon> 信息抽取
            </el-button>
          </el-button-group>
        </div>

        <!-- 语音输入区域 -->
        <el-card v-if="inputMode === 'voice'" class="voice-input-card">
          <template #header>
            <div class="voice-header">
              <span>语音输入</span>
              <div class="voice-controls">
                <el-button
                  :type="isRecording ? 'danger' : 'primary'"
                  @click="toggleRecording"
                  :loading="isRecognizing"
                >
                  <el-icon v-if="!isRecording"><Microphone /></el-icon>
                  <el-icon v-else><VideoPause /></el-icon>
                  {{ isRecording ? '结束录音' : '开始录音' }}
                </el-button>
              </div>
            </div>
          </template>

          <div class="voice-prompts">
            <span class="prompt-label">提示词：</span>
            <el-tag
              v-for="prompt in voicePrompts"
              :key="prompt"
              class="prompt-tag"
              type="info"
            >
              {{ prompt }}
            </el-tag>
          </div>

          <el-input
            v-model="voiceText"
            type="textarea"
            :rows="4"
            placeholder="语音识别结果将显示在这里，您也可以直接粘贴文本..."
            class="voice-textarea"
          />

          <div class="voice-actions">
            <el-button type="primary" @click="parseVoiceText" :disabled="!voiceText.trim()">
              <el-icon><MagicStick /></el-icon> 解析并填充
            </el-button>
            <el-button @click="voiceText = ''">清空</el-button>
          </div>
        </el-card>

        <!-- 病历表单 -->
        <el-card class="record-form-card">
          <template #header>
            <div class="form-header">
              <span>病历内容</span>
              <el-tag v-if="recordStatus === 'completed'" type="success">已完成</el-tag>
              <el-tag v-else type="warning">草稿</el-tag>
            </div>
          </template>

          <div v-if="currentTemplate" class="record-form">
            <div
              v-for="(fragment, index) in currentTemplate.content"
              :key="fragment.fragmentId"
              class="form-fragment"
            >
              <template v-if="fragment.type === 'fixed'">
                <span v-if="fragment.text === '\n'" class="newline"></span>
                <span v-else-if="fragment.table" class="table-container">
                  <table class="record-table">
                    <tbody>
                      <tr v-for="row in fragment.table.rows" :key="row">
                        <td v-for="col in fragment.table.columns" :key="col"></td>
                      </tr>
                    </tbody>
                  </table>
                </span>
                <span v-else class="fixed-text" :style="fragment.style">{{ fragment.text }}</span>
              </template>
              <template v-else>
                <el-popover
                  v-if="inputMode === 'selection' && fragment.wordCategory"
                  placement="bottom"
                  :width="200"
                  trigger="click"
                >
                  <template #reference>
                    <el-input
                      v-model="formData[getFieldKey(fragment, index)]"
                      class="input-field"
                      :placeholder="'——'"
                      :class="{ 'has-value': formData[getFieldKey(fragment, index)] }"
                    />
                  </template>
                  <div class="word-selector">
                    <div class="selector-header">
                      <span>{{ fragment.wordCategory }}</span>
                      <el-button link type="primary" @click="showManualInput(fragment, index)">
                        手动输入
                      </el-button>
                    </div>
                    <el-divider />
                    <div class="selector-items">
                      <el-button
                        v-for="item in getWordItems(fragment.wordCategory)"
                        :key="item"
                        link
                        @click="selectWord(fragment, index, item)"
                      >
                        {{ item }}
                      </el-button>
                    </div>
                  </div>
                </el-popover>
                <el-input
                  v-else
                  v-model="formData[getFieldKey(fragment, index)]"
                  class="input-field"
                  :placeholder="'——'"
                  :class="{ 'has-value': formData[getFieldKey(fragment, index)] }"
                />
              </template>
            </div>
          </div>

          <el-empty v-else description="请选择模板" />
        </el-card>
      </div>
    </div>

    <!-- 手动输入对话框 -->
    <el-dialog
      v-model="manualInputVisible"
      title="手动输入"
      width="400px"
    >
      <el-input
        v-model="manualInputValue"
        type="textarea"
        :rows="3"
        placeholder="请输入内容"
      />
      <template #footer>
        <el-button @click="manualInputVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmManualInput">确定</el-button>
      </template>
    </el-dialog>

    <!-- 信息抽取对话框 -->
    <el-dialog
      v-model="extractDialogVisible"
      title="信息抽取"
      width="500px"
    >
      <div class="extracted-info">
        <el-table :data="Object.entries(extractedInfo)" border>
          <el-table-column prop="0" label="字段" width="150" />
          <el-table-column prop="1" label="值" />
        </el-table>
      </div>
      <template #footer>
        <el-button @click="extractDialogVisible = false">关闭</el-button>
        <el-button type="primary" @click="exportExtractedInfo">导出信息</el-button>
      </template>
    </el-dialog>
  </PageLayout>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useSettingsStore } from '@/stores/settings'
import { useTemplateStore } from '@/stores/template'
import { useRecordStore } from '@/stores/record'
import { useWordLibraryStore } from '@/stores/wordLibrary'
import PageLayout from '@/components/PageLayout.vue'
import type { Template, TemplateFragment, MedicalRecord } from '@/types'
import { Document, Packer, Paragraph, TextRun } from 'docx'
import { saveAs } from 'file-saver'
import {
  Microphone,
  Mouse,
  DocumentChecked,
  CircleCheck,
  Download,
  VideoPause,
  MagicStick
} from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const settingsStore = useSettingsStore()
const templateStore = useTemplateStore()
const recordStore = useRecordStore()
const wordLibraryStore = useWordLibraryStore()

const recordId = computed(() => route.params.id as string)
const isNewRecord = computed(() => route.path === '/record/new')
const category = computed(() => route.query.category as string)

const selectedTemplateId = ref('')
const currentTemplate = ref<Template | null>(null)
const inputMode = ref<'voice' | 'selection'>(settingsStore.settings.defaultInputMode || 'selection')
const formData = reactive<Record<string, string>>({})
const recordStatus = ref<'draft' | 'completed'>('draft')
const recordInfo = reactive({ recordName: '' })
const editDepartmentDialogVisible = ref(false)
const departmentForm = reactive({ department: '', userName: '' })

// 门诊模板相关
const selectedOutpatientTemplateId = ref('')
const currentOutpatientTemplate = ref<Template | null>(null)
const outpatientFormData = reactive<Record<string, string>>({})

const currentDate = computed(() => {
  return new Date().toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
})

const saving = ref(false)
const completing = ref(false)
const exporting = ref(false)
const extracting = ref(false)

const isRecording = ref(false)
const isRecognizing = ref(false)
const voiceText = ref('')
const mediaRecorder = ref<MediaRecorder | null>(null)
const audioChunks = ref<Blob[]>([])

const manualInputVisible = ref(false)
const manualInputValue = ref('')
const manualInputTarget = ref<{ fragment: TemplateFragment; index: number } | null>(null)

const extractDialogVisible = ref(false)
const extractedInfo = ref<Record<string, string>>({})

const voicePrompts = computed(() => {
  if (!currentTemplate.value) return []
  const prompts: string[] = []
  currentTemplate.value.content.forEach(fragment => {
    if (fragment.type === 'input' && fragment.wordCategory && !prompts.includes(fragment.wordCategory)) {
      prompts.push(fragment.wordCategory)
    }
  })
  return prompts
})

// 门诊模板列表
const outpatientTemplates = computed(() => {
  return templateStore.templates.filter(template => 
    template.category === '门诊模板' || template.templateName.includes('门诊')
  )
})

onMounted(async () => {
  // 加载设置信息，以便显示部门信息
  await settingsStore.loadSettings()
  await templateStore.loadTemplates()
  await wordLibraryStore.loadWordLibrary()

  console.log('模板加载完成，模板数量:', templateStore.templates.length)
  console.log('默认模板:', templateStore.defaultTemplate?.templateName)
  console.log('词库加载完成，分类数量:', wordLibraryStore.categories.length)

  if (!isNewRecord.value) {
    const record = await recordStore.loadRecord(recordId.value)
    if (record) {
      recordStatus.value = record.status
      // 分离门诊模板数据和主表单数据
      const mainFields: Record<string, string> = {}
      const outpatientFields: Record<string, string> = {}
      
      Object.keys(record.fields).forEach(key => {
        if (key.startsWith('outpatient_') && key !== 'outpatientTemplateId' && key !== 'outpatientTemplateName') {
          // 门诊字段，去除前缀
          const outpatientKey = key.replace('outpatient_', '')
          outpatientFields[outpatientKey] = record.fields[key] || ''
        } else if (key !== 'outpatientTemplateId' && key !== 'outpatientTemplateName') {
          // 主表单字段
          mainFields[key] = record.fields[key] || ''
        }
      })
      
      Object.assign(formData, mainFields)
      Object.assign(outpatientFormData, outpatientFields)
      
      // 加载门诊模板
      if (record.fields.outpatientTemplateId) {
        selectedOutpatientTemplateId.value = record.fields.outpatientTemplateId
        const outpatientTemplate = templateStore.getTemplateById(record.fields.outpatientTemplateId)
        if (outpatientTemplate) {
          currentOutpatientTemplate.value = outpatientTemplate
        }
      }
      
      selectedTemplateId.value = record.templateId
      recordInfo.recordName = record.recordName || ''
      const template = templateStore.getTemplateById(record.templateId)
      if (template) {
        currentTemplate.value = template
        console.log('编辑病历，加载模板:', template.templateName)
      } else {
        console.error('未找到模板:', record.templateId)
        ElMessage.error('未找到模板，请重新选择')
      }
    } else {
      ElMessage.error('病历不存在')
      router.push('/')
    }
  } else {
    // 检查是否有分类参数
    if (category.value) {
      // 使用分类的默认模板
      const categoryObj = recordStore.getCategoryByName(category.value)
      if (categoryObj) {
        const categoryDefaultTemplateId = recordStore.getCategoryDefaultTemplate(categoryObj.id)
        console.log('分类参数:', category.value)
        console.log('分类ID:', categoryObj.id)
        console.log('分类默认模板ID:', categoryDefaultTemplateId)
        if (categoryDefaultTemplateId) {
          const template = templateStore.getTemplateById(categoryDefaultTemplateId)
          if (template) {
            selectedTemplateId.value = template.templateId
            currentTemplate.value = template
            initFormData(template)
            console.log('使用分类默认模板:', template.templateName)
            return
          } else {
            console.error('未找到分类默认模板:', categoryDefaultTemplateId)
          }
        }
      } else {
        console.error('未找到分类:', category.value)
      }
    }
    
    // 如果没有分类或分类没有默认模板，使用系统默认模板
    const defaultTemplate = templateStore.defaultTemplate
    if (defaultTemplate) {
      selectedTemplateId.value = defaultTemplate.templateId
      currentTemplate.value = defaultTemplate
      initFormData(defaultTemplate)
      console.log('使用系统默认模板:', defaultTemplate.templateName)
    } else {
      console.error('没有可用的模板')
      ElMessage.error('没有可用的模板，请先创建模板')
      router.push('/templates')
    }
  }

  if (settingsStore.settings.autoSave) {
    recordStore.startAutoSave(autoSave, settingsStore.settings.autoSaveInterval)
  }
})

onUnmounted(() => {
  recordStore.stopAutoSave()
})

const initFormData = (template: Template) => {
  console.log('初始化表单数据，模板:', template.templateName)
  Object.keys(formData).forEach(key => delete formData[key])
  template.content.forEach((fragment, index) => {
    if (fragment.type === 'input') {
      const key = getFieldKey(fragment, index)
      formData[key] = fragment.text || ''
      console.log(`初始化字段: "${key}" = "${formData[key]}"`)
    }
  })
  console.log('表单数据初始化完成:', formData)
}

const onTemplateChange = (templateId: string) => {
  // 直接从 templates 数组中查找模板，确保能找到
  const template = templateStore.templates.find(t => t.templateId === templateId)
  if (template) {
    currentTemplate.value = template
    initFormData(template)
    console.log('模板选择成功:', template.templateName)
  } else {
    console.error('未找到模板:', templateId)
    ElMessage.error('未找到模板，请重新选择')
  }
}

// 门诊模板选择变化处理
const onOutpatientTemplateChange = (templateId: string) => {
  const template = templateStore.templates.find(t => t.templateId === templateId)
  if (template) {
    currentOutpatientTemplate.value = template
    initOutpatientFormData(template)
    console.log('门诊模板选择成功:', template.templateName)
  } else {
    console.error('未找到门诊模板:', templateId)
    ElMessage.error('未找到门诊模板，请重新选择')
  }
}

// 初始化门诊模板表单数据
const initOutpatientFormData = (template: Template) => {
  console.log('初始化门诊表单数据，模板:', template.templateName)
  Object.keys(outpatientFormData).forEach(key => delete outpatientFormData[key])
  template.content.forEach((fragment, index) => {
    if (fragment.type === 'input') {
      const key = getFieldKey(fragment, index)
      outpatientFormData[key] = fragment.text || ''
      console.log(`初始化门诊字段: "${key}" = "${outpatientFormData[key]}"`)
    }
  })
  console.log('门诊表单数据初始化完成:', outpatientFormData)
}

const getFieldKey = (fragment: TemplateFragment, index: number) => {
  return fragment.fragmentId || `field_${index}`
}

const getWordItems = (categoryName: string): string[] => {
  return wordLibraryStore.getItemsByCategory(categoryName)
}

const selectWord = (fragment: TemplateFragment, index: number, value: string) => {
  const key = getFieldKey(fragment, index)
  formData[key] = value
}

const showManualInput = (fragment: TemplateFragment, index: number) => {
  manualInputTarget.value = { fragment, index }
  const key = getFieldKey(fragment, index)
  manualInputValue.value = formData[key] || ''
  manualInputVisible.value = true
}

const confirmManualInput = () => {
  if (manualInputTarget.value) {
    const { fragment, index } = manualInputTarget.value
    const key = getFieldKey(fragment, index)
    formData[key] = manualInputValue.value
  }
  manualInputVisible.value = false
}

const toggleRecording = async () => {
  if (!isRecording.value) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      mediaRecorder.value = new MediaRecorder(stream)
      audioChunks.value = []

      mediaRecorder.value.ondataavailable = (event) => {
        audioChunks.value.push(event.data)
      }

      mediaRecorder.value.onstop = async () => {
        const audioBlob = new Blob(audioChunks.value, { type: 'audio/wav' })
        await recognizeSpeech(audioBlob)
      }

      mediaRecorder.value.start()
      isRecording.value = true
    } catch (error) {
      ElMessage.error('无法访问麦克风，请检查权限设置')
    }
  } else {
    if (mediaRecorder.value) {
      mediaRecorder.value.stop()
      isRecording.value = false
      mediaRecorder.value.stream.getTracks().forEach(track => track.stop())
    }
  }
}

const recognizeSpeech = async (audioBlob: Blob) => {
  isRecognizing.value = true
  try {
    const formData = new FormData()
    formData.append('audio', audioBlob)

    const response = await fetch('http://localhost:3000/api/speech/recognize', {
      method: 'POST',
      body: formData
    })

    if (response.ok) {
      const result = await response.json()
      if (result.success) {
        voiceText.value = result.text
        ElMessage.success('语音识别成功')
      } else {
        ElMessage.error(result.error || '语音识别失败')
      }
    } else {
      ElMessage.error('语音识别服务异常')
    }
  } catch (error) {
    ElMessage.error('语音识别请求失败，请检查网络连接')
  } finally {
    isRecognizing.value = false
  }
}

const parseVoiceText = () => {
  if (!voiceText.value.trim() || !currentTemplate.value) return

  const text = voiceText.value
  const prompts = voicePrompts.value

  console.log('语音文本:', text)
  console.log('提示词列表:', prompts)

  const parsedData: Record<string, string> = {}

  for (let i = 0; i < prompts.length; i++) {
    const currentPrompt = prompts[i]
    if (!currentPrompt) continue

    const nextPrompt = prompts[i + 1]

    const currentIndex = text.indexOf(currentPrompt)
    if (currentIndex === -1) {
      console.log(`未找到提示词: "${currentPrompt}"`)
      continue
    }

    const startIndex = currentIndex + currentPrompt.length
    let endIndex = text.length

    if (nextPrompt) {
      const nextIndex = text.indexOf(nextPrompt, startIndex)
      if (nextIndex !== -1) {
        endIndex = nextIndex
      }
    }

    const value = text.substring(startIndex, endIndex).trim()
    console.log(`提示词 "${currentPrompt}" 的值: "${value}"`)
    if (value) {
      parsedData[currentPrompt] = value
    }
  }

  console.log('解析结果:', parsedData)
  console.log('当前表单数据:', formData)

  // 遍历模板片段，将wordCategory映射到fragmentId
  currentTemplate.value.content.forEach((fragment, index) => {
    if (fragment.type === 'input' && fragment.wordCategory) {
      const wordCategory = fragment.wordCategory
      if (wordCategory in parsedData) {
        const key = getFieldKey(fragment, index)
        const value = parsedData[wordCategory]
        if (value !== undefined) {
          console.log(`设置表单字段 "${key}" = "${value}"`)
          formData[key] = value
        }
      }
    }
  })

  console.log('更新后的表单数据:', formData)
  ElMessage.success('文本解析完成')
}

const autoSave = async () => {
  if (!currentTemplate.value) return

  // 如果是编辑现有病历，获取原有记录以保留recordName和category
  let existingRecord = null
  if (!isNewRecord.value) {
    existingRecord = recordStore.records.find(r => r.recordId === recordId.value)
  }

  // 合并门诊模板数据到主表单数据
  const combinedFields = { ...formData }
  if (currentOutpatientTemplate.value) {
    // 为门诊字段添加前缀，避免冲突
    Object.keys(outpatientFormData).forEach(key => {
      combinedFields[`outpatient_${key}`] = outpatientFormData[key] || ''
    })
    // 保存门诊模板信息
    combinedFields.outpatientTemplateId = selectedOutpatientTemplateId.value
    combinedFields.outpatientTemplateName = currentOutpatientTemplate.value.templateName
  }

  const record: MedicalRecord = {
    recordId: isNewRecord.value ? `REC${Date.now()}` : recordId.value,
    templateId: currentTemplate.value.templateId,
    templateName: currentTemplate.value.templateName,
    recordName: recordInfo.recordName || existingRecord?.recordName,
    fields: combinedFields,
    status: recordStatus.value,
    createdAt: existingRecord?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: existingRecord?.createdBy || settingsStore.settings.userName,
    modifiedBy: settingsStore.settings.userName,
    category: existingRecord?.category || category.value
  }

  await recordStore.saveRecord(record)
}

const saveRecord = async () => {
    if (!currentTemplate.value) {
      ElMessage.warning('请选择模板')
      return
    }

    saving.value = true
    try {
      // 如果是编辑现有病历，获取原有记录以保留recordName
      let existingRecord = null
      if (!isNewRecord.value) {
        existingRecord = recordStore.records.find(r => r.recordId === recordId.value)
      }

      // 合并门诊模板数据到主表单数据
      const combinedFields = { ...formData }
      if (currentOutpatientTemplate.value) {
        // 为门诊字段添加前缀，避免冲突
        Object.keys(outpatientFormData).forEach(key => {
          combinedFields[`outpatient_${key}`] = outpatientFormData[key] || ''     
        })
        // 保存门诊模板信息
        combinedFields.outpatientTemplateId = selectedOutpatientTemplateId.value
        combinedFields.outpatientTemplateName = currentOutpatientTemplate.value.templateName
      }

      const record: MedicalRecord = {
        recordId: isNewRecord.value ? `REC${Date.now()}` : recordId.value,
        templateId: currentTemplate.value.templateId,
        templateName: currentTemplate.value.templateName,
        recordName: recordInfo.recordName || existingRecord?.recordName,
        fields: combinedFields,
        status: recordStatus.value,
        createdAt: existingRecord?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: existingRecord?.createdBy || settingsStore.settings.userName,
        modifiedBy: settingsStore.settings.userName,
        category: existingRecord?.category || category.value
      }

      const success = await recordStore.saveRecord(record)
      if (success) {
        ElMessage.success('病历保存成功')
        if (isNewRecord.value) {
          router.replace(`/record/${record.recordId}`)
        }
      } else {
        ElMessage.error('病历保存失败')
      }
    } catch (error) {
      ElMessage.error('保存病历时出错')
    } finally {
      saving.value = false
    }
  }

const completeRecord = async () => {
  const confirmed = await ElMessageBox.confirm(
    '确定要完成此病历吗？完成后将标记为已完成状态。',
    '确认完成',
    { type: 'warning' }
  ).catch(() => false)

  if (!confirmed) return

  completing.value = true
  try {
    recordStatus.value = 'completed'
    await saveRecord()
    ElMessage.success('病历已完成')
  } finally {
    completing.value = false
  }
}

const exportToWord = async () => {
  if (!currentTemplate.value) {
    ElMessage.warning('请选择模板')
    return
  }

  exporting.value = true
  try {
    let recordText = ''
    let fieldIndex = 0

    currentTemplate.value.content.forEach(fragment => {
      if (fragment.type === 'fixed') {
        recordText += fragment.text
      } else {
        const key = fragment.wordCategory || `field_${fieldIndex}`
        recordText += formData[key] || ''
        fieldIndex++
      }
    })

    const doc = new Document({
      sections: [{
        properties: {},
        children: recordText.split('\n').map(line =>
          new Paragraph({
            children: [new TextRun(line)]
          })
        )
      }]
    })

    const blob = await Packer.toBlob(doc)
    const fileName = `病历_${new Date().toISOString().slice(0, 10)}.docx`

    if (window.electronAPI) {
      const savePath = settingsStore.settings.savePath || 'C:\\MedicalRecords'
      const arrayBuffer = await blob.arrayBuffer()
      const uint8Array = new Uint8Array(arrayBuffer)
      
      const result = await window.electronAPI.exportToWord({
        content: uint8Array,
        fileName: fileName,
        savePath: savePath
      })

      if (result.success) {
        ElMessage.success(`Word导出成功，保存路径：${result.path}`)
      } else {
        ElMessage.error(`Word导出失败：${result.error}`)
      }
    } else {
      saveAs(blob, fileName)
      ElMessage.success('Word导出成功')
    }
  } catch (error) {
    console.error('导出错误:', error)
    ElMessage.error('Word导出失败')
  } finally {
    exporting.value = false
  }
}

const goBack = () => {
  router.back()
}

const formatDate = (dateString: string) => {
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const extractInfo = async () => {
  if (!currentTemplate.value) {
    ElMessage.warning('请选择模板')
    return
  }

  extracting.value = true
  try {
    // 提取关键信息
    const info: Record<string, string> = {}
    
    // 从模板片段中提取信息
    currentTemplate.value.content.forEach((fragment, index) => {
      if (fragment.type === 'input' && fragment.wordCategory) {
        const key = fragment.wordCategory
        const value = formData[getFieldKey(fragment, index)] || ''
        if (value) {
          info[key] = value
        }
      }
    })

    // 添加基本信息
    info['部门'] = settingsStore.settings.department || ''
    info['医生'] = settingsStore.settings.userName || ''
    info['日期'] = currentDate.value
    info['模板名称'] = currentTemplate.value.templateName

    extractedInfo.value = info
    extractDialogVisible.value = true
  } catch (error) {
    ElMessage.error('信息抽取失败')
  } finally {
    extracting.value = false
  }
}

// 编辑门诊信息
const editDepartmentInfo = () => {
  departmentForm.department = settingsStore.settings.department || ''
  departmentForm.userName = settingsStore.settings.userName || ''
  editDepartmentDialogVisible.value = true
}

// 保存门诊信息
const saveDepartmentInfo = async () => {
  if (!departmentForm.department) {
    ElMessage.error('请输入门诊部门')
    return
  }
  
  const success = await settingsStore.updateSettings({
    ...settingsStore.settings,
    department: departmentForm.department,
    userName: departmentForm.userName
  })
  
  if (success) {
    ElMessage.success('门诊信息保存成功')
    editDepartmentDialogVisible.value = false
  } else {
    ElMessage.error('门诊信息保存失败')
  }
}

const exportExtractedInfo = async () => {
  try {
    const exportData = JSON.stringify(extractedInfo.value, null, 2)
    const blob = new Blob([exportData], { type: 'application/json' })
    
    if (window.electronAPI) {
      const savePath = settingsStore.settings.savePath || 'C:/MedicalRecords'
      const arrayBuffer = await blob.arrayBuffer()
      const uint8Array = new Uint8Array(arrayBuffer)
      
      const result = await window.electronAPI.exportToWord({
        content: uint8Array,
        fileName: `病历信息_${new Date().toISOString().slice(0, 10)}.json`,
        savePath: savePath
      })

      if (result.success) {
        ElMessage.success(`信息导出成功，保存路径：${result.path}`)
      } else {
        ElMessage.error(`信息导出失败：${result.error}`)
      }
    } else {
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `病历信息_${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      ElMessage.success('信息导出成功')
    }
  } catch (error) {
    ElMessage.error('信息导出失败')
  }
}
</script>

<style scoped>
.record-editor {
  padding: 20px;
  max-width: 1400px;
  margin: 0 auto;
}

.department-info-card {
  margin-bottom: 20px;
  border-left: 4px solid #409eff;
}

.department-info-content {
  display: flex;
  gap: 30px;
  flex-wrap: wrap;
  align-items: center;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.info-label {
  font-weight: bold;
  color: #606266;
  white-space: nowrap;
}

.info-value {
  color: #303133;
  font-size: 14px;
}

@media (max-width: 768px) {
  .department-info-content {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
}

.editor-content {
  display: flex;
  gap: 20px;
  margin-top: 20px;
}

.main-content {
  flex: 1;
  min-width: 0;
}

.sidebar {
  width: 300px;
  min-width: 300px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.editor-toolbar {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
  flex-wrap: wrap;
  align-items: center;
}

.voice-input-card {
  margin-bottom: 20px;
}

.voice-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.voice-prompts {
  margin-bottom: 15px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.prompt-label {
  color: #606266;
  font-weight: bold;
}

.prompt-tag {
  margin: 0;
}

.voice-textarea {
  margin-bottom: 15px;
}

.voice-actions {
  display: flex;
  gap: 10px;
}

.record-form-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  align-items: center;
}

.outpatient-template-content {
  margin-top: 20px;
  padding: 15px;
  background: #f9f9f9;
  border-radius: 4px;
  border: 1px solid #e4e7ed;
}

.record-form {
  line-height: 2;
  font-size: 14px;
  padding: 20px;
  background: #fafafa;
  border-radius: 8px;
  min-height: 400px;
}

.form-fragment {
  display: inline;
}

.fixed-text {
  white-space: pre-wrap;
}

.newline {
  display: block;
  height: 20px;
}

.table-container {
  display: block;
  margin: 10px 0;
}

.record-table {
  border-collapse: collapse;
  width: 100%;
  margin: 10px 0;
}

.record-table td {
  border: 1px solid #dcdfe6;
  padding: 8px;
  min-width: 100px;
  height: 30px;
}

.extracted-info {
  max-height: 400px;
  overflow-y: auto;
}

.extracted-info :deep(.el-table) {
  width: 100%;
}

.input-field {
  display: inline-block;
  width: 120px;
  margin: 0 4px;
}

.input-field :deep(.el-input__wrapper) {
  background: #f0f9ff;
  border-bottom: 2px solid #409eff;
  border-radius: 0;
  box-shadow: none;
}

.input-field.has-value :deep(.el-input__wrapper) {
  background: #f0f9ff;
  border-bottom-color: #67c23a;
}

.word-selector {
  max-height: 300px;
  overflow-y: auto;
}

.selector-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
}

.selector-items {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.template-selector-card,
.template-info-card {
  margin-bottom: 15px;
}

.template-info-item {
  display: flex;
  margin-bottom: 10px;
  align-items: flex-start;
}

.template-info-item .label {
  width: 80px;
  font-weight: bold;
  color: #606266;
}

.template-info-item span {
  flex: 1;
  word-break: break-word;
}

@media (max-width: 1024px) {
  .editor-content {
    flex-direction: column;
  }
  
  .sidebar {
    width: 100%;
    min-width: 100%;
    flex-direction: row;
  }
  
  .template-selector-card,
  .template-info-card {
    flex: 1;
    margin-bottom: 0;
  }
  
  .record-form {
    min-height: 300px;
  }
}

@media (max-width: 768px) {
  .record-editor {
    padding: 10px;
  }
  
  .editor-toolbar {
    flex-direction: column;
    align-items: stretch;
  }
  
  .sidebar {
    flex-direction: column;
  }
  
  .record-form {
    padding: 15px;
  }
}
</style>
