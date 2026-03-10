<template>
  <PageLayout title="模板管理" toolbar>
    <template #toolbar>
      <el-button type="primary" @click="handleCreate">
        <el-icon><Plus /></el-icon> 新增模板
      </el-button>
      <el-button @click="handleExportTemplate">
        <el-icon><Download /></el-icon> 导出模板
      </el-button>
      <el-button @click="handleImportTemplate">
        <el-icon><Upload /></el-icon> 导入模板
      </el-button>
    </template>

    <el-table :data="templateStore.templates" v-loading="templateStore.isLoading" border>
      <el-table-column prop="templateName" label="模板名称" min-width="200" />
      <el-table-column prop="category" label="分类" width="150" />
      <el-table-column label="默认模板" width="100" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.isDefault" type="success">默认</el-tag>
          <el-button
            v-else
            link
            type="primary"
            @click="setAsDefault(row)"
          >
            设为默认
          </el-button>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="180">
        <template #default="{ row }">
          {{ formatDate(row.createdAt) }}
        </template>
      </el-table-column>
      <el-table-column prop="updatedAt" label="更新时间" width="180">
        <template #default="{ row }">
          {{ formatDate(row.updatedAt) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="280" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
          <el-button link type="success" @click="handleDuplicate(row)">导出为新模板</el-button>
          <el-popconfirm
            title="确定删除此模板吗？"
            @confirm="handleDelete(row)"
          >
            <template #reference>
              <el-button link type="danger">删除</el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>

    <!-- 创建/编辑模板对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEditing ? '编辑模板' : '新增模板'"
      width="900px"
      destroy-on-close
    >
      <el-form :model="form" label-position="left" label-width="100px">
        <el-form-item label="模板名称" required>
          <el-input v-model="form.templateName" placeholder="请输入模板名称" />
        </el-form-item>

        <el-form-item label="模板分类">
          <el-select v-model="form.category" placeholder="请选择模板分类">
            <el-option v-for="cat in templateCategories" :key="cat" :label="cat" :value="cat" />
            <el-option label="新建分类" value="新建分类" />
          </el-select>
          <el-input v-if="form.category === '新建分类'" v-model="newCategoryName" placeholder="请输入新分类名称" style="margin-top: 10px;" />
        </el-form-item>

        <el-form-item label="模板内容">
          <div class="template-editor">
            <div class="editor-toolbar">
              <!-- 插入工具栏 -->
              <div class="toolbar-section">
                <el-button-group>
                  <el-button @click="insertFixedText" size="small" title="插入固定文本">
                    <el-icon><Document /></el-icon>
                  </el-button>
                  <el-button @click="insertInputField" size="small" type="primary" title="插入填写项">
                    <el-icon><Edit /></el-icon>
                  </el-button>
                  <el-button @click="insertNewLine" size="small" title="插入换行">
                    <el-icon><ArrowDown /></el-icon>
                  </el-button>
                  <el-button @click="insertTable" size="small" title="插入表格">
                    <el-icon><Grid /></el-icon>
                  </el-button>
                </el-button-group>
              </div>
              
              <!-- 文字样式工具栏 -->
              <div class="toolbar-section" v-if="selectedFragmentIndex !== -1 && selectedFragment?.type === 'fixed'">
                <el-button-group>
                  <el-button 
                    @click="toggleBold" 
                    size="small" 
                    :type="selectedFragment?.style?.fontWeight === 'bold' ? 'primary' : 'default'"
                    title="加粗"
                  >
                    <el-icon><Operation /></el-icon>
                  </el-button>
                  <el-color-picker 
                    v-model="textColor" 
                    size="small" 
                    @change="changeTextColor"
                    title="文字颜色"
                  />
                  <el-select 
                    v-model="textAlign" 
                    size="small" 
                    @change="changeTextAlign" 
                    placeholder="对齐"
                    style="width: 100px;"
                  >
                    <el-option label="左对齐" value="left" />
                    <el-option label="居中" value="center" />
                    <el-option label="右对齐" value="right" />
                    <el-option label="两端对齐" value="justify" />
                  </el-select>
                  <el-select 
                    v-model="fontSize" 
                    size="small" 
                    @change="changeFontSize" 
                    placeholder="字号"
                    style="width: 80px;"
                  >
                    <el-option label="12px" value="12px" />
                    <el-option label="14px" value="14px" />
                    <el-option label="16px" value="16px" />
                    <el-option label="18px" value="18px" />
                    <el-option label="20px" value="20px" />
                    <el-option label="24px" value="24px" />
                  </el-select>
                  <el-button 
                    @click="changeBackgroundColor" 
                    size="small"
                    title="背景色"
                  >
                    <el-icon><Brush /></el-icon>
                  </el-button>
                </el-button-group>
              </div>
              
              <span class="toolbar-hint">提示：选中文本后可设置样式</span>
            </div>

            <div class="editor-content" ref="editorRef" @click="clearSelection">
              <div
                v-for="(fragment, index) in form.content"
                :key="fragment.fragmentId"
                class="fragment-item"
                :class="{ 'input-fragment': fragment.type === 'input', 'selected': selectedFragmentIndex === index, 'newline-fragment': fragment.type === 'fixed' && fragment.text === '\n', 'table-fragment': fragment.table }"
                @click="selectFragment(index)"
                @contextmenu.prevent="showContextMenu($event, index)"
              >
                <template v-if="fragment.type === 'fixed'">
                  <span v-if="fragment.text === '\n'" class="newline-indicator">↵</span>
                  <span v-else-if="fragment.table" class="table-indicator">
                    <el-icon><Grid /></el-icon> 表格 {{ fragment.table.rows }}x{{ fragment.table.columns }}
                  </span>
                  <span 
                    v-else 
                    class="fixed-text" 
                    :style="fragment.style"
                    contenteditable="true"
                    @input="updateFragmentText(index, $event)"
                    @focus="selectFragment(index)"
                  >{{ fragment.text }}</span>
                </template>
                <template v-else>
                  <span class="input-placeholder">——</span>
                  <span class="input-category">({{ fragment.wordCategory || '未分类' }})</span>
                </template>
                <el-button
                  class="delete-btn"
                  link
                  type="danger"
                  size="small"
                  @click.stop="removeFragment(index)"
                >
                  <el-icon><Delete /></el-icon>
                </el-button>
              </div>
            </div>

            <!-- 右键菜单 -->
            <el-dropdown-menu
              v-if="contextMenuVisible"
              :style="{ position: 'fixed', left: contextMenuPosition.x + 'px', top: contextMenuPosition.y + 'px' }"
              @visible-change="contextMenuVisible = $event"
            >
              <el-dropdown-item @click="toggleBold">
                <el-icon><Operation /></el-icon> 加粗
              </el-dropdown-item>
              <el-dropdown-item @click="showColorPicker">
                <el-icon><Brush /></el-icon> 颜色
              </el-dropdown-item>
              <el-dropdown-item @click="toggleInputType">
                <el-icon><Edit /></el-icon> {{ selectedFragment?.type === 'input' ? '设为固定文本' : '设为填写项' }}
              </el-dropdown-item>
            </el-dropdown-menu>

            <!-- 颜色选择器 -->
            <div 
              v-if="colorPickerVisible"
              :style="{ position: 'fixed', left: contextMenuPosition.x + 'px', top: contextMenuPosition.y + 40 + 'px' }"
            >
              <el-color-picker 
                v-model="textColor" 
                size="small" 
                @change="changeTextColor"
                @click.stop
              />
            </div>

            <div v-if="selectedFragmentIndex !== -1 && selectedFragment" class="fragment-editor">
              <el-divider />
              <h4>编辑片段</h4>
              <el-form-item label="类型">
                <el-radio-group v-model="selectedFragment.type">
                  <el-radio-button label="fixed">固定文本</el-radio-button>
                  <el-radio-button label="input">填写项</el-radio-button>
                </el-radio-group>
              </el-form-item>

              <el-form-item label="内容" v-if="selectedFragment.type === 'fixed'">
                <el-input
                  v-model="selectedFragment.text"
                  type="textarea"
                  :rows="8"
                  placeholder="请输入固定文本内容，支持换行"
                  :autosize="{ minRows: 3, maxRows: 15 }"
                />
              </el-form-item>

              <el-form-item label="关联词库分类" v-if="selectedFragment.type === 'input'">
                <el-select v-model="selectedFragment.wordCategory" placeholder="请选择词库分类">
                  <el-option
                    v-for="category in wordLibraryStore.categories"
                    :key="category.categoryId"
                    :label="category.categoryName"
                    :value="category.categoryName"
                  />
                </el-select>
              </el-form-item>
            </div>
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave" :loading="saving">保存</el-button>
      </template>
    </el-dialog>

    <!-- 导出模板对话框 -->
    <el-dialog
      v-model="duplicateDialogVisible"
      title="导出为新模板"
      width="400px"
    >
      <el-form :model="duplicateForm" label-position="top">
        <el-form-item label="新模板名称" required>
          <el-input v-model="duplicateForm.templateName" placeholder="请输入新模板名称" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="duplicateDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleDuplicateConfirm" :loading="duplicating">确定</el-button>
      </template>
    </el-dialog>
  </PageLayout>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useTemplateStore } from '@/stores/template'
import { useWordLibraryStore } from '@/stores/wordLibrary'
import PageLayout from '@/components/PageLayout.vue'
import type { Template, TemplateFragment } from '@/types'
import { Plus, Document, Edit, Delete, ArrowDown, Download, Upload, Grid, Operation, Brush } from '@element-plus/icons-vue'

const router = useRouter()
const templateStore = useTemplateStore()
const wordLibraryStore = useWordLibraryStore()

const dialogVisible = ref(false)
const duplicateDialogVisible = ref(false)
const isEditing = ref(false)
const saving = ref(false)
const duplicating = ref(false)
const selectedFragmentIndex = ref(-1)
const editingTemplateId = ref('')
const duplicatingTemplateId = ref('')

onMounted(async () => {
  await Promise.all([
    templateStore.loadTemplates(),
    wordLibraryStore.loadWordLibrary()
  ])
})

const form = reactive({
  templateName: '',
  category: '默认分类',
  content: [] as TemplateFragment[]
})

const newCategoryName = ref('')

const templateCategories = computed(() => {
  const categories = new Set<string>()
  templateStore.templates.forEach(template => {
    categories.add(template.category)
  })
  categories.add('默认分类')
  return Array.from(categories).sort()
})

const duplicateForm = reactive({
  templateName: ''
})

const textColor = ref('#000000')
const textAlign = ref('left')
const fontSize = ref('14px')
const backgroundColor = ref('#ffffff')

// 右键菜单相关状态
const contextMenuVisible = ref(false) // 右键菜单可见性
const colorPickerVisible = ref(false) // 颜色选择器可见性
const contextMenuPosition = ref({ x: 0, y: 0 }) // 右键菜单位置

// 计算属性：当前选中的片段
const selectedFragment = computed(() => {
  if (selectedFragmentIndex.value === -1) return null
  return form.content[selectedFragmentIndex.value]
})

const generateFragmentId = () => {
  return 'frag_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5)
}

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleString('zh-CN')
}

const handleCreate = () => {
  isEditing.value = false
  editingTemplateId.value = ''
  form.templateName = ''
  form.content = []
  selectedFragmentIndex.value = -1
  dialogVisible.value = true
}

const handleEdit = (template: Template) => {
  isEditing.value = true
  editingTemplateId.value = template.templateId
  form.templateName = template.templateName
  form.category = template.category
  form.content = JSON.parse(JSON.stringify(template.content))
  selectedFragmentIndex.value = -1
  dialogVisible.value = true
}

const handleDuplicate = (template: Template) => {
  duplicatingTemplateId.value = template.templateId
  duplicateForm.templateName = template.templateName + '_副本'
  duplicateDialogVisible.value = true
}

const handleDuplicateConfirm = async () => {
  if (!duplicateForm.templateName.trim()) {
    ElMessage.warning('请输入新模板名称')
    return
  }

  duplicating.value = true
  try {
    const success = await templateStore.duplicateTemplate(
      duplicatingTemplateId.value,
      duplicateForm.templateName
    )
    if (success) {
      ElMessage.success('模板导出成功')
      duplicateDialogVisible.value = false
    } else {
      ElMessage.error('模板导出失败')
    }
  } catch (error) {
    ElMessage.error('导出模板时出错')
  } finally {
    duplicating.value = false
  }
}

const handleDelete = async (template: Template) => {
  const success = await templateStore.deleteTemplate(template.templateId)
  if (success) {
    ElMessage.success('模板删除成功')
  } else {
    ElMessage.error('模板删除失败')
  }
}

const setAsDefault = async (template: Template) => {
  const success = await templateStore.setDefaultTemplate(template.templateId)
  if (success) {
    ElMessage.success('默认模板设置成功')
  } else {
    ElMessage.error('默认模板设置失败')
  }
}

/**
 * 插入固定文本
 * @description 在模板中插入一个固定文本片段
 */
const insertFixedText = () => {
  const newFragment: TemplateFragment = {
    fragmentId: generateFragmentId(),
    type: 'fixed',
    text: '',
    displayText: ''
  }
  form.content.push(newFragment)
  selectedFragmentIndex.value = form.content.length - 1
}

/**
 * 插入填写项
 * @description 在模板中插入一个填写项片段
 */
const insertInputField = () => {
  const newFragment: TemplateFragment = {
    fragmentId: generateFragmentId(),
    type: 'input',
    text: '',
    wordCategory: '',
    displayText: '——'
  }
  form.content.push(newFragment)
  selectedFragmentIndex.value = form.content.length - 1
}

/**
 * 选择片段
 * @param index 片段索引
 * @description 选择模板中的片段并更新样式控件的值
 */
const selectFragment = (index: number) => {
  selectedFragmentIndex.value = index
  
  // 更新样式控件的值
  if (selectedFragment.value) {
    if (selectedFragment.value.style) {
      textColor.value = selectedFragment.value.style.color || '#000000'
      textAlign.value = selectedFragment.value.style.textAlign || 'left'
      fontSize.value = selectedFragment.value.style.fontSize || '14px'
      backgroundColor.value = selectedFragment.value.style.backgroundColor || '#ffffff'
    } else {
      textColor.value = '#000000'
      textAlign.value = 'left'
      fontSize.value = '14px'
      backgroundColor.value = '#ffffff'
    }
  }
}

/**
 * 删除片段
 * @param index 片段索引
 * @description 从模板中删除指定索引的片段
 */
const removeFragment = (index: number) => {
  form.content.splice(index, 1)
  if (selectedFragmentIndex.value === index) {
    selectedFragmentIndex.value = -1
  } else if (selectedFragmentIndex.value > index) {
    selectedFragmentIndex.value--
  }
}

/**
 * 插入换行
 * @description 在模板中插入一个换行片段
 */
const insertNewLine = () => {
  const newFragment: TemplateFragment = {
    fragmentId: generateFragmentId(),
    type: 'fixed',
    text: '\n',
    displayText: '↵'
  }
  form.content.push(newFragment)
  selectedFragmentIndex.value = form.content.length - 1
}

/**
 * 切换加粗
 * @description 切换选中片段的加粗状态
 */
const toggleBold = () => {
  if (!selectedFragment.value) return
  
  if (!selectedFragment.value.style) {
    selectedFragment.value.style = {}
  }
  
  selectedFragment.value.style.fontWeight = selectedFragment.value.style.fontWeight === 'bold' ? 'normal' : 'bold'
}

/**
 * 修改文字颜色
 * @param color 颜色值
 * @description 修改选中片段的文字颜色
 */
const changeTextColor = (color: string) => {
  if (!selectedFragment.value) return
  
  if (!selectedFragment.value.style) {
    selectedFragment.value.style = {}
  }
  
  selectedFragment.value.style.color = color
}

/**
 * 修改文字对齐方式
 * @param align 对齐方式
 * @description 修改选中片段的文字对齐方式
 */
const changeTextAlign = (align: string) => {
  if (!selectedFragment.value) return
  
  if (!selectedFragment.value.style) {
    selectedFragment.value.style = {}
  }
  
  selectedFragment.value.style.textAlign = align as 'left' | 'center' | 'right' | 'justify'
}

/**
 * 修改字体大小
 * @param size 字体大小
 * @description 修改选中片段的字体大小
 */
const changeFontSize = (size: string) => {
  if (!selectedFragment.value) return
  
  if (!selectedFragment.value.style) {
    selectedFragment.value.style = {}
  }
  
  selectedFragment.value.style.fontSize = size
}

/**
 * 修改背景色
 * @description 通过弹窗设置选中片段的背景色
 */
const changeBackgroundColor = () => {
  if (!selectedFragment.value) return
  
  // 弹出颜色选择器
  ElMessageBox.prompt(
    '请输入背景色（十六进制）：',
    '设置背景色',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputValue: backgroundColor.value,
      inputPattern: /^#[0-9A-Fa-f]{6}$/,
      inputErrorMessage: '请输入有效的十六进制颜色值'
    }
  ).then(({ value }: { value: string }) => {
    if (!selectedFragment.value) return
    
    if (!selectedFragment.value.style) {
      selectedFragment.value.style = {}
    }
    
    selectedFragment.value.style.backgroundColor = value
    backgroundColor.value = value
  }).catch(() => {
    // 取消操作
  })
}

// 显示右键菜单
const showContextMenu = (event: MouseEvent, index: number) => {
  // 选择当前片段
  selectFragment(index)
  // 设置右键菜单位置
  contextMenuPosition.value = { x: event.clientX, y: event.clientY }
  // 显示右键菜单
  contextMenuVisible.value = true
  // 隐藏颜色选择器
  colorPickerVisible.value = false
}

// 清除选择
const clearSelection = () => {
  // 点击编辑器空白区域时清除选择
  // 这里可以添加逻辑来处理
}

// 更新片段文本
const updateFragmentText = (index: number, event: Event) => {
  // 获取输入目标元素
  const target = event.target as HTMLElement
  // 确保片段存在
  if (form.content[index]) {
    // 更新片段文本内容
    form.content[index].text = target.textContent || ''
  }
}

// 显示颜色选择器
const showColorPicker = () => {
  // 显示颜色选择器
  colorPickerVisible.value = true
  // 隐藏右键菜单
  contextMenuVisible.value = false
}

// 切换输入类型
const toggleInputType = () => {
  if (!selectedFragment.value) return
  
  if (selectedFragment.value.type === 'fixed') {
    // 从固定文本切换为填写项
    selectedFragment.value.type = 'input'
    // 使用文本内容作为词库分类
    selectedFragment.value.wordCategory = selectedFragment.value.text || '未分类'
  } else {
    // 从填写项切换为固定文本
    selectedFragment.value.type = 'fixed'
  }
}

const insertTable = () => {
  // 弹出对话框让用户选择表格行数和列数
  ElMessageBox.prompt(
    '请输入表格行数和列数，格式：行数x列数（如 3x2）',
    '插入表格',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPattern: /^\d+x\d+$/,
      inputErrorMessage: '格式错误，请输入正确的行数x列数格式'
    }
  ).then(({ value }: { value: string }) => {
    const [rows, columns] = value.split('x').map(Number)
    if (rows && columns && rows > 0 && columns > 0) {
      const newFragment: TemplateFragment = {
        fragmentId: generateFragmentId(),
        type: 'fixed',
        text: `表格 ${rows}x${columns}`,
        table: {
          rows,
          columns
        }
      }
      form.content.push(newFragment)
      selectedFragmentIndex.value = form.content.length - 1
    }
  }).catch(() => {
    // 取消操作
  })
}

const handleSave = async () => {
  if (!form.templateName.trim()) {
    ElMessage.warning('请输入模板名称')
    return
  }

  if (form.content.length === 0) {
    ElMessage.warning('模板内容不能为空')
    return
  }

  let category = form.category
  if (category === '新建分类') {
    if (!newCategoryName.value.trim()) {
      ElMessage.warning('请输入新分类名称')
      return
    }
    category = newCategoryName.value.trim()
  }

  saving.value = true
  try {
    if (isEditing.value) {
      const template = templateStore.getTemplateById(editingTemplateId.value)
      if (template) {
        const updatedTemplate = {
          ...template,
          templateName: form.templateName,
          category: category,
          content: form.content,
          updatedAt: new Date().toISOString()
        }
        const success = await templateStore.saveTemplate(updatedTemplate)
        if (success) {
          ElMessage.success('模板保存成功')
          dialogVisible.value = false
        } else {
          ElMessage.error('模板保存失败')
        }
      }
    } else {
      const success = await templateStore.createTemplate(form.templateName, form.content, category)
      if (success) {
        ElMessage.success('模板创建成功')
        dialogVisible.value = false
      } else {
        ElMessage.error('模板创建失败')
      }
    }
  } catch (error) {
    ElMessage.error('保存模板时出错')
  } finally {
    saving.value = false
  }
}

const goBack = () => {
  router.back()
}

const handleExportTemplate = async () => {
  try {
    if (window.electronAPI) {
      const result = await window.electronAPI.selectSavePath()
      if (result.success && result.path) {
        const templates = templateStore.templates
        const exportData = JSON.stringify(templates, null, 2)
        const filePath = result.path + '\templates_export.json'
        const fs = require('fs')
        fs.writeFileSync(filePath, exportData, 'utf-8')
        ElMessage.success(`模板导出成功，保存到：${filePath}`)
      }
    } else {
      // 在浏览器环境中，使用下载功能
      const templates = templateStore.templates
      const exportData = JSON.stringify(templates, null, 2)
      const blob = new Blob([exportData], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'templates_export.json'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      ElMessage.success('模板导出成功')
    }
  } catch (error) {
    ElMessage.error('导出模板失败')
  }
}

const handleImportTemplate = async () => {
  try {
    if (window.electronAPI) {
      const { dialog } = require('electron')
      const fs = require('fs')
      
      const result = await dialog.showOpenDialog({
        properties: ['openFile'],
        filters: [
          { name: 'JSON Files', extensions: ['json'] }
        ]
      })
      
      if (!result.canceled && result.filePaths.length > 0) {
        const filePath = result.filePaths[0]
        const importData = fs.readFileSync(filePath, 'utf-8')
        const importedTemplates = JSON.parse(importData)
        
        if (Array.isArray(importedTemplates)) {
          let successCount = 0
          for (const template of importedTemplates) {
            // 生成新的模板ID，避免冲突
            template.templateId = 'tpl_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5)
            template.isDefault = false
            const success = await templateStore.saveTemplate(template)
            if (success) successCount++
          }
          ElMessage.success(`成功导入 ${successCount} 个模板`)
        } else {
          ElMessage.error('导入文件格式错误')
        }
      }
    } else {
      // 在浏览器环境中，使用文件选择器
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.json'
      input.onchange = async (e) => {
        const target = e.target as HTMLInputElement
        if (target.files && target.files[0]) {
          const file = target.files[0]
          const reader = new FileReader()
          reader.onload = async (event) => {
            try {
              const importData = event.target?.result as string
              const importedTemplates = JSON.parse(importData)
              
              if (Array.isArray(importedTemplates)) {
                let successCount = 0
                for (const template of importedTemplates) {
                  // 生成新的模板ID，避免冲突
                  template.templateId = 'tpl_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5)
                  template.isDefault = false
                  const success = await templateStore.saveTemplate(template)
                  if (success) successCount++
                }
                ElMessage.success(`成功导入 ${successCount} 个模板`)
              } else {
                ElMessage.error('导入文件格式错误')
              }
            } catch (error) {
              ElMessage.error('导入模板失败')
            }
          }
          reader.readAsText(file)
        }
      }
      input.click()
    }
  } catch (error) {
    ElMessage.error('导入模板失败')
  }
}
</script>

<style scoped>
.template-manager {
  padding: 20px;
}

.toolbar {
  margin: 20px 0;
}

.template-editor {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 15px;
}

.editor-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  padding: 10px;
  background: #f5f7fa;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.toolbar-section {
  display: flex;
  align-items: center;
  gap: 10px;
}

.toolbar-hint {
  color: #909399;
  font-size: 12px;
  margin-left: 20px;
}

/* 编辑器内容区域样式 */
.editor-content {
  min-height: 300px;
  padding: 20px;
  background: #ffffff;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.1);
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
}

.fixed-text {
  white-space: pre-wrap;
  word-wrap: break-word;
  line-height: 1.8;
  font-size: 14px;
  min-width: 100px;
}

.fragment-item {
  display: inline-flex;
  align-items: flex-start;
  margin: 2px;
  padding: 4px 8px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s;
  vertical-align: top;
}

.fragment-item:hover {
  background: #e4e7ed;
}

.fragment-item.selected {
  background: #ecf5ff;
  border: 1px solid #409eff;
}

.fixed-text {
  white-space: pre-wrap;
  word-wrap: break-word;
  line-height: 1.6;
}

.newline-indicator {
  color: #909399;
  font-size: 14px;
  font-weight: bold;
  padding: 0 4px;
  background: #f0f0f0;
  border-radius: 2px;
  display: inline-block;
  min-width: 20px;
  text-align: center;
}

.newline-fragment {
  background: #fafafa;
  border: 1px dashed #dcdfe6;
}

.input-fragment {
  background: #f0f9ff;
  border: 1px dashed #409eff;
}

.input-placeholder {
  color: #409eff;
  font-weight: bold;
  margin-right: 4px;
}

.input-category {
  color: #909399;
  font-size: 12px;
}

.table-fragment {
  background: #f0f9ff;
  border: 1px dashed #409eff;
}

.table-indicator {
  color: #409eff;
  font-weight: bold;
  display: flex;
  align-items: center;
  gap: 4px;
}

.delete-btn {
  margin-left: 4px;
  opacity: 0;
  transition: opacity 0.3s;
}

.fragment-item:hover .delete-btn {
  opacity: 1;
}

.fragment-editor {
  margin-top: 15px;
}
</style>
