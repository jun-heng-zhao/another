import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { MedicalRecord, Template, TemplateFragment, Category } from '@/types'
import { useSettingsStore } from './settings'

const generateRecordId = () => {
  const now = new Date()
  const timestamp = now.getFullYear().toString() +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0') +
    String(now.getHours()).padStart(2, '0') +
    String(now.getMinutes()).padStart(2, '0') +
    String(now.getSeconds()).padStart(2, '0')
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
  return `REC${timestamp}${random}`
}

export const useRecordStore = defineStore('record', () => {
  const records = ref<MedicalRecord[]>([])
  const currentRecord = ref<MedicalRecord | null>(null)
  const isLoading = ref(false)
  const autoSaveTimer = ref<number | null>(null)
  const categoriesList = ref<Category[]>([]) // 存储分类树
  const categoryDefaultTemplates = ref<Record<string, string>>({}) // 存储分类默认模板

  const draftRecords = computed(() => {
    return records.value.filter(r => r.status === 'draft')
  })

  const completedRecords = computed(() => {
    return records.value.filter(r => r.status === 'completed')
  })

  // 生成分类ID
  const generateCategoryId = () => {
    return 'cat_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5)
  }

  // 获取所有分类（平铺）
  const getAllCategories = (): Category[] => {
    const allCategories: Category[] = []
    
    const traverse = (categories: Category[]) => {
      categories.forEach(category => {
        allCategories.push(category)
        if (category.children && category.children.length > 0) {
          traverse(category.children)
        }
      })
    }
    
    traverse(categoriesList.value)
    return allCategories
  }

  // 根据ID获取分类
  const getCategoryById = (categoryId: string): Category | null => {
    const traverse = (categories: Category[]): Category | null => {
      for (const category of categories) {
        if (category.id === categoryId) {
          return category
        }
        if (category.children && category.children.length > 0) {
          const result = traverse(category.children)
          if (result) {
            return result
          }
        }
      }
      return null
    }
    return traverse(categoriesList.value)
  }

  // 根据名称获取分类
  const getCategoryByName = (categoryName: string): Category | null => {
    const traverse = (categories: Category[]): Category | null => {
      for (const category of categories) {
        if (category.name === categoryName) {
          return category
        }
        if (category.children && category.children.length > 0) {
          const result = traverse(category.children)
          if (result) {
            return result
          }
        }
      }
      return null
    }
    return traverse(categoriesList.value)
  }

  // 分类树形结构
  const categories = computed(() => {
    return categoriesList.value
  })

  // 添加分类
  const addCategory = (name: string, parentId: string | null = null) => {
    if (!name) return false
    
    const newCategory: Category = {
      id: generateCategoryId(),
      name,
      parentId,
      children: []
    }
    
    if (parentId) {
      const parentCategory = getCategoryById(parentId)
      if (parentCategory) {
        parentCategory.children.push(newCategory)
      } else {
        return false
      }
    } else {
      categoriesList.value.push(newCategory)
    }
    
    saveCategories()
    return true
  }

  // 重命名分类
  const renameCategory = (categoryId: string, newName: string) => {
    if (!categoryId || !newName) return false
    
    const category = getCategoryById(categoryId)
    if (!category) return false
    
    const oldName = category.name
    category.name = newName
    
    // 更新分类默认模板的键
    if (categoryDefaultTemplates.value[oldName]) {
      categoryDefaultTemplates.value[newName] = categoryDefaultTemplates.value[oldName]
      delete categoryDefaultTemplates.value[oldName]
    }
    
    saveCategories()
    
    // 更新病历中的分类名称
    records.value.forEach(record => {
      if (record.category === oldName) {
        record.category = newName
      }
    })
    saveRecords()
    return true
  }

  // 设置分类默认模板
  const setCategoryDefaultTemplate = (categoryId: string, templateId: string) => {
    categoryDefaultTemplates.value[categoryId] = templateId
    saveCategories()
  }

  // 获取分类默认模板
  const getCategoryDefaultTemplate = (categoryId: string): string | undefined => {
    return categoryDefaultTemplates.value[categoryId]
  }

  // 删除分类
  const deleteCategory = (categoryId: string) => {
    const category = getCategoryById(categoryId)
    if (!category) return false
    
    // 递归删除子分类
    const deleteChildCategories = (cat: Category) => {
      // 删除子分类
      cat.children.forEach(child => {
        deleteChildCategories(child)
        delete categoryDefaultTemplates.value[child.id]
      })
      
      // 将该分类下的病历设为未分类
      records.value.forEach(record => {
        if (record.category === cat.name) {
          record.category = ''
        }
      })
    }
    
    // 删除子分类和相关病历
    deleteChildCategories(category)
    
    // 从父分类中删除该分类
    if (category.parentId) {
      const parentCategory = getCategoryById(category.parentId)
      if (parentCategory) {
        const childIndex = parentCategory.children.findIndex(c => c.id === categoryId)
        if (childIndex !== -1) {
          parentCategory.children.splice(childIndex, 1)
        }
      }
    } else {
      // 顶级分类
      const index = categoriesList.value.findIndex(c => c.id === categoryId)
      if (index !== -1) {
        categoriesList.value.splice(index, 1)
      }
    }
    
    // 删除分类的默认模板设置
    delete categoryDefaultTemplates.value[categoryId]
    saveCategories()
    saveRecords()
    return true
  }

  const saveRecords = () => {
    if (window.electronAPI) {
      // 注意：Electron API 可能没有 saveRecords 方法，这里使用 saveRecord 逐个保存
      // 实际项目中可能需要在 Electron 主进程中实现批量保存
    } else {
      localStorage.setItem('records', JSON.stringify(records.value))
    }
  }

  const saveCategories = () => {
    if (window.electronAPI) {
      // 注意：Electron API 可能没有 saveCategories 方法，这里使用本地存储
      localStorage.setItem('categories', JSON.stringify(categoriesList.value))
      localStorage.setItem('categoryDefaultTemplates', JSON.stringify(categoryDefaultTemplates.value))
    } else {
      localStorage.setItem('categories', JSON.stringify(categoriesList.value))
      localStorage.setItem('categoryDefaultTemplates', JSON.stringify(categoryDefaultTemplates.value))
    }
  }

  // 加载分类
  const loadCategories = () => {
    try {
      if (window.electronAPI) {
        // 这里需要在 Electron 主进程中实现 loadCategories 方法
        // 暂时从本地存储加载
        const stored = localStorage.getItem('categories')
        if (stored) {
          try {
            const parsed = JSON.parse(stored)
            // 检查是否是树形结构
            if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].id) {
              categoriesList.value = parsed
            } else {
              // 旧格式，转换为树形结构
              const oldCategories = parsed
              categoriesList.value = oldCategories.map((name: string) => ({
                id: generateCategoryId(),
                name,
                parentId: null,
                children: []
              }))
              saveCategories()
            }
          } catch {
            categoriesList.value = []
          }
        }
        const storedTemplates = localStorage.getItem('categoryDefaultTemplates')
        if (storedTemplates) {
          categoryDefaultTemplates.value = JSON.parse(storedTemplates)
        }
      } else {
        const stored = localStorage.getItem('categories')
        if (stored) {
          try {
            const parsed = JSON.parse(stored)
            // 检查是否是树形结构
            if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].id) {
              categoriesList.value = parsed
            } else {
              // 旧格式，转换为树形结构
              const oldCategories = parsed
              categoriesList.value = oldCategories.map((name: string) => ({
                id: generateCategoryId(),
                name,
                parentId: null,
                children: []
              }))
              saveCategories()
            }
          } catch {
            categoriesList.value = []
          }
        }
        const storedTemplates = localStorage.getItem('categoryDefaultTemplates')
        if (storedTemplates) {
          categoryDefaultTemplates.value = JSON.parse(storedTemplates)
        }
      }
      
      // 从病历数据中提取分类信息，确保所有分类都被加载
      const recordCategories = new Set<string>()
      records.value.forEach(record => {
        if (record.category) {
          recordCategories.add(record.category)
        }
      })
      
      // 将病历中的分类添加到categoriesList中（只添加不存在的分类）
      recordCategories.forEach(categoryName => {
        if (!getCategoryByName(categoryName)) {
          addCategory(categoryName)
        }
      })
      
    } catch (error) {
      console.error('加载分类失败:', error)
    }
  }

  // 根据分类名称获取病历
  const getRecordsByCategory = (categoryName: string) => {
    return records.value.filter(r => r.category === categoryName)
  }

  // 获取未分类病历
  const getUncategorizedRecords = () => {
    return records.value.filter(r => !r.category || r.category === '')
  }

  const createRecord = (template: Template, userName: string, category?: string): MedicalRecord => {
    const now = new Date().toISOString()
    const fields: Record<string, string> = {}

    template.content.forEach((fragment, index) => {
      if (fragment.type === 'input') {
        const key = fragment.wordCategory || `field_${index}`
        fields[key] = fragment.text || ''
      }
    })

    const record: MedicalRecord = {
      recordId: generateRecordId(),
      templateId: template.templateId,
      templateName: template.templateName,
      recordName: '',
      fields,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
      createdBy: userName,
      modifiedBy: userName,
      category
    }

    return record
  }

  const updateRecordCategory = async (recordId: string, category: string) => {
    try {
      const record = records.value.find(r => r.recordId === recordId)
      if (record) {
        record.category = category
        record.updatedAt = new Date().toISOString()
        return await saveRecord(record)
      }
      return false
    } catch (error) {
      console.error('更新病历分类失败:', error)
      return false
    }
  }

  const loadRecords = async () => {
    isLoading.value = true
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.getAllRecords()
        if (result.success && result.records) {
          records.value = result.records.sort((a, b) => {
            return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          })
        }
      } else {
        const stored = localStorage.getItem('records')
        if (stored) {
          records.value = JSON.parse(stored).sort((a: MedicalRecord, b: MedicalRecord) => {
            return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          })
        }
      }
      // 加载分类
      loadCategories()
    } catch (error) {
      console.error('加载病历列表失败:', error)
    } finally {
      isLoading.value = false
    }
  }

  const clearAllRecords = () => {
    records.value = []
    categoriesList.value = []
    categoryDefaultTemplates.value = {}
    
    // 无论是否在 Electron 环境中，都使用本地存储来清除数据
    localStorage.setItem('records', JSON.stringify([]))
    localStorage.setItem('categories', JSON.stringify([]))
    localStorage.setItem('categoryDefaultTemplates', JSON.stringify({}))
  }

  const loadRecord = async (recordId: string) => {
    isLoading.value = true
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.loadRecord(recordId)
        if (result.success && result.data) {
          currentRecord.value = result.data
          return result.data
        }
        return null
      } else {
        const record = records.value.find(r => r.recordId === recordId)
        if (record) {
          currentRecord.value = record
          return record
        }
        return null
      }
    } catch (error) {
      console.error('加载病历失败:', error)
      return null
    } finally {
      isLoading.value = false
    }
  }

  const saveRecord = async (record: MedicalRecord) => {
    try {
      record.updatedAt = new Date().toISOString()
      if (window.electronAPI) {
        const result = await window.electronAPI.saveRecord(record)
        if (result.success) {
          const index = records.value.findIndex(r => r.recordId === record.recordId)
          if (index !== -1) {
            records.value[index] = record
          } else {
            records.value.unshift(record)
          }
        }
        return result.success
      } else {
        const index = records.value.findIndex(r => r.recordId === record.recordId)
        if (index !== -1) {
          records.value[index] = record
        } else {
          records.value.unshift(record)
        }
        localStorage.setItem('records', JSON.stringify(records.value))
        return true
      }
    } catch (error) {
      console.error('保存病历失败:', error)
      return false
    }
  }

  const deleteRecord = async (recordId: string) => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.deleteRecord(recordId)
        if (result.success) {
          const index = records.value.findIndex(r => r.recordId === recordId)
          if (index !== -1) {
            records.value.splice(index, 1)
          }
          if (currentRecord.value?.recordId === recordId) {
            currentRecord.value = null
          }
        }
        return result.success
      } else {
        const index = records.value.findIndex(r => r.recordId === recordId)
        if (index !== -1) {
          records.value.splice(index, 1)
        }
        if (currentRecord.value?.recordId === recordId) {
          currentRecord.value = null
        }
        localStorage.setItem('records', JSON.stringify(records.value))
        return true
      }
    } catch (error) {
      console.error('删除病历失败:', error)
      return false
    }
  }

  const updateRecordField = (fieldKey: string, value: string) => {
    if (!currentRecord.value) return
    currentRecord.value.fields[fieldKey] = value
    currentRecord.value.updatedAt = new Date().toISOString()
  }

  const completeRecord = async () => {
    if (!currentRecord.value) return false
    currentRecord.value.status = 'completed'
    return saveRecord(currentRecord.value)
  }

  const startAutoSave = (callback: () => void, intervalSeconds: number = 10) => {
    stopAutoSave()
    autoSaveTimer.value = window.setInterval(() => {
      callback()
    }, intervalSeconds * 1000)
  }

  const stopAutoSave = () => {
    if (autoSaveTimer.value) {
      clearInterval(autoSaveTimer.value)
      autoSaveTimer.value = null
    }
  }

  const setCurrentRecord = (record: MedicalRecord | null) => {
    currentRecord.value = record
  }

  const generateRecordText = (template: Template, record: MedicalRecord): string => {
    let text = ''
    let fieldIndex = 0

    template.content.forEach(fragment => {
      if (fragment.type === 'fixed') {
        text += fragment.text
      } else {
        const key = fragment.wordCategory || `field_${fieldIndex}`
        text += record.fields[key] || ''
        fieldIndex++
      }
    })

    return text
  }

  return {
    records,
    currentRecord,
    draftRecords,
    completedRecords,
    categories,
    isLoading,
    createRecord,
    loadRecords,
    loadRecord,
    saveRecord,
    deleteRecord,
    updateRecordField,
    completeRecord,
    startAutoSave,
    stopAutoSave,
    setCurrentRecord,
    generateRecordText,
    getRecordsByCategory,
    getUncategorizedRecords,
    updateRecordCategory,
    addCategory,
    renameCategory,
    deleteCategory,
    loadCategories,
    clearAllRecords,
    setCategoryDefaultTemplate,
    getCategoryDefaultTemplate,
    getCategoryById,
    getCategoryByName,
    getAllCategories
  }
})
