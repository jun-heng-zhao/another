import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Template, TemplateFragment } from '@/types'

const generateId = () => {
  return 'tpl_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5)
}

const generateFragmentId = () => {
  return 'frag_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5)
}

const createDefaultTemplate = (): Template => {
  const now = new Date().toISOString()
  return {
    templateId: generateId(),
    templateName: '门诊病历模板',
    category: '默认分类',
    isDefault: true,
    createdAt: now,
    updatedAt: now,
    content: [
      { fragmentId: generateFragmentId(), type: 'fixed', text: '【基本信息】\n姓名：', displayText: '【基本信息】\n姓名：' },
      { fragmentId: generateFragmentId(), type: 'input', text: '', wordCategory: '姓名', displayText: '——' },
      { fragmentId: generateFragmentId(), type: 'fixed', text: '  性别：', displayText: '  性别：' },
      { fragmentId: generateFragmentId(), type: 'input', text: '', wordCategory: '性别', displayText: '——' },
      { fragmentId: generateFragmentId(), type: 'fixed', text: '  年龄：', displayText: '  年龄：' },
      { fragmentId: generateFragmentId(), type: 'input', text: '', wordCategory: '年龄', displayText: '——' },
      { fragmentId: generateFragmentId(), type: 'fixed', text: '  民族：', displayText: '  民族：' },
      { fragmentId: generateFragmentId(), type: 'input', text: '', wordCategory: '民族', displayText: '——' },
      { fragmentId: generateFragmentId(), type: 'fixed', text: '\n\n【主诉】\n', displayText: '\n\n【主诉】\n' },
      { fragmentId: generateFragmentId(), type: 'input', text: '', wordCategory: '症状', displayText: '——' },
      { fragmentId: generateFragmentId(), type: 'fixed', text: '\n\n【现病史】\n', displayText: '\n\n【现病史】\n' },
      { fragmentId: generateFragmentId(), type: 'input', text: '', wordCategory: '现病史', displayText: '——' },
      { fragmentId: generateFragmentId(), type: 'fixed', text: '\n\n【既往史】\n', displayText: '\n\n【既往史】\n' },
      { fragmentId: generateFragmentId(), type: 'input', text: '', wordCategory: '既往史', displayText: '——' },
      { fragmentId: generateFragmentId(), type: 'fixed', text: '\n\n【体格检查】\n体温：', displayText: '\n\n【体格检查】\n体温：' },
      { fragmentId: generateFragmentId(), type: 'input', text: '', wordCategory: '体温', displayText: '——' },
      { fragmentId: generateFragmentId(), type: 'fixed', text: '℃  脉搏：', displayText: '℃  脉搏：' },
      { fragmentId: generateFragmentId(), type: 'input', text: '', wordCategory: '脉搏', displayText: '——' },
      { fragmentId: generateFragmentId(), type: 'fixed', text: '次/分\n\n【诊断】\n', displayText: '次/分\n\n【诊断】\n' },
      { fragmentId: generateFragmentId(), type: 'input', text: '', wordCategory: '诊断', displayText: '——' },
      { fragmentId: generateFragmentId(), type: 'fixed', text: '\n\n【处理意见】\n', displayText: '\n\n【处理意见】\n' },
      { fragmentId: generateFragmentId(), type: 'input', text: '', wordCategory: '处理意见', displayText: '——' }
    ]
  }
}

export const useTemplateStore = defineStore('template', () => {
  const templates = ref<Template[]>([])
  const currentTemplate = ref<Template | null>(null)
  const isLoading = ref(false)

  const defaultTemplate = computed(() => {
    return templates.value.find(t => t.isDefault) || templates.value[0] || null
  })

  const getTemplateById = (templateId: string) => {
    return templates.value.find(t => t.templateId === templateId)
  }

  const loadTemplates = async () => {
    isLoading.value = true
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.getAllTemplates()
        if (result.success && result.templates) {
          if (result.templates.length > 0) {
            templates.value = result.templates
          } else {
            const defaultTpl = createDefaultTemplate()
            templates.value = [defaultTpl]
            await window.electronAPI.saveTemplate(defaultTpl)
          }
        } else {
          const defaultTpl = createDefaultTemplate()
          templates.value = [defaultTpl]
          await window.electronAPI.saveTemplate(defaultTpl)
        }
      } else {
        const stored = localStorage.getItem('templates')
        if (stored) {
          templates.value = JSON.parse(stored)
        } else {
          const defaultTpl = createDefaultTemplate()
          templates.value = [defaultTpl]
          localStorage.setItem('templates', JSON.stringify(templates.value))
        }
      }
    } catch (error) {
      console.error('加载模板失败:', error)
      const defaultTpl = createDefaultTemplate()
      templates.value = [defaultTpl]
    } finally {
      isLoading.value = false
    }
  }

  const saveTemplate = async (template: Template) => {
    try {
      template.updatedAt = new Date().toISOString()
      if (window.electronAPI) {
        const result = await window.electronAPI.saveTemplate(template)
        if (result.success) {
          const index = templates.value.findIndex(t => t.templateId === template.templateId)
          if (index !== -1) {
            templates.value[index] = template
          } else {
            templates.value.push(template)
          }
        }
        return result.success
      } else {
        const index = templates.value.findIndex(t => t.templateId === template.templateId)
        if (index !== -1) {
          templates.value[index] = template
        } else {
          templates.value.push(template)
        }
        const templatesToSave = JSON.stringify(templates.value)
        localStorage.setItem('templates', templatesToSave)
        console.log('模板已保存到 localStorage:', templatesToSave)
        return true
      }
    } catch (error) {
      console.error('保存模板失败:', error)
      return false
    }
  }

  const createTemplate = async (name: string, content?: TemplateFragment[], category: string = '默认分类') => {
    const now = new Date().toISOString()
    const newTemplate: Template = {
      templateId: generateId(),
      templateName: name,
      category: category,
      content: content || [],
      isDefault: templates.value.length === 0,
      createdAt: now,
      updatedAt: now
    }
    const success = await saveTemplate(newTemplate)
    if (success) {
      return newTemplate
    }
    return null
  }

  const deleteTemplate = async (templateId: string) => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.deleteTemplate(templateId)
        if (result.success) {
          const index = templates.value.findIndex(t => t.templateId === templateId)
          if (index !== -1) {
            const templateToDelete = templates.value[index]
            const wasDefault = templateToDelete?.isDefault ?? false
            templates.value.splice(index, 1)
            if (wasDefault && templates.value.length > 0) {
              const firstTemplate = templates.value[0]
              if (firstTemplate) {
                firstTemplate.isDefault = true
                await window.electronAPI.saveTemplate(firstTemplate)
              }
            }
          }
        }
        return result.success
      } else {
        const index = templates.value.findIndex(t => t.templateId === templateId)
        if (index !== -1) {
          const templateToDelete = templates.value[index]
          const wasDefault = templateToDelete?.isDefault ?? false
          templates.value.splice(index, 1)
          if (wasDefault && templates.value.length > 0) {
            const firstTemplate = templates.value[0]
            if (firstTemplate) {
              firstTemplate.isDefault = true
            }
          }
          localStorage.setItem('templates', JSON.stringify(templates.value))
        }
        return true
      }
    } catch (error) {
      console.error('删除模板失败:', error)
      return false
    }
  }

  const setDefaultTemplate = async (templateId: string) => {
    const template = templates.value.find(t => t.templateId === templateId)
    if (!template) return false

    for (const t of templates.value) {
      t.isDefault = t.templateId === templateId
      if (window.electronAPI) {
        await window.electronAPI.saveTemplate(t)
      }
    }
    if (!window.electronAPI) {
      localStorage.setItem('templates', JSON.stringify(templates.value))
    }
    return true
  }

  const setCurrentTemplate = (template: Template | null) => {
    currentTemplate.value = template
  }

  const updateTemplateContent = async (templateId: string, content: TemplateFragment[]) => {
    const template = templates.value.find(t => t.templateId === templateId)
    if (!template) return false

    template.content = content
    return saveTemplate(template)
  }

  const duplicateTemplate = async (templateId: string, newName: string) => {
    const template = templates.value.find(t => t.templateId === templateId)
    if (!template) return false

    const now = new Date().toISOString()
    const newTemplate: Template = {
      templateId: generateId(),
      templateName: newName,
      category: template.category,
      content: JSON.parse(JSON.stringify(template.content)),
      isDefault: false,
      createdAt: now,
      updatedAt: now
    }
    return saveTemplate(newTemplate)
  }

  return {
    templates,
    currentTemplate,
    defaultTemplate,
    isLoading,
    getTemplateById,
    loadTemplates,
    saveTemplate,
    createTemplate,
    deleteTemplate,
    setDefaultTemplate,
    setCurrentTemplate,
    updateTemplateContent,
    duplicateTemplate
  }
})
