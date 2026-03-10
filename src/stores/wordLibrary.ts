import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { WordLibrary, WordCategory, WordItem } from '@/types'

const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

const defaultWordLibrary: WordLibrary = {
  categories: [
    {
      categoryId: 'cat_1',
      categoryName: '症状',
      items: [
        { itemId: 'item_1', itemName: '头痛' },
        { itemId: 'item_2', itemName: '头晕' },
        { itemId: 'item_3', itemName: '发热' },
        { itemId: 'item_4', itemName: '咳嗽' },
        { itemId: 'item_5', itemName: '恶心' },
        { itemId: 'item_6', itemName: '呕吐' },
        { itemId: 'item_7', itemName: '腹痛' },
        { itemId: 'item_8', itemName: '腹泻' }
      ]
    },
    {
      categoryId: 'cat_2',
      categoryName: '性别',
      items: [
        { itemId: 'item_9', itemName: '男' },
        { itemId: 'item_10', itemName: '女' }
      ]
    },
    {
      categoryId: 'cat_3',
      categoryName: '民族',
      items: [
        { itemId: 'item_11', itemName: '汉族' },
        { itemId: 'item_12', itemName: '回族' },
        { itemId: 'item_13', itemName: '藏族' },
        { itemId: 'item_14', itemName: '维吾尔族' },
        { itemId: 'item_15', itemName: '苗族' },
        { itemId: 'item_16', itemName: '彝族' },
        { itemId: 'item_17', itemName: '壮族' },
        { itemId: 'item_18', itemName: '满族' }
      ]
    },
    {
      categoryId: 'cat_4',
      categoryName: '药品',
      items: [
        { itemId: 'item_19', itemName: '阿莫西林' },
        { itemId: 'item_20', itemName: '头孢克肟' },
        { itemId: 'item_21', itemName: '布洛芬' },
        { itemId: 'item_22', itemName: '对乙酰氨基酚' },
        { itemId: 'item_23', itemName: '奥美拉唑' },
        { itemId: 'item_24', itemName: '二甲双胍' }
      ]
    },
    {
      categoryId: 'cat_5',
      categoryName: '诊断',
      items: [
        { itemId: 'item_25', itemName: '上呼吸道感染' },
        { itemId: 'item_26', itemName: '急性支气管炎' },
        { itemId: 'item_27', itemName: '肺炎' },
        { itemId: 'item_28', itemName: '高血压病' },
        { itemId: 'item_29', itemName: '2型糖尿病' },
        { itemId: 'item_30', itemName: '冠心病' },
        { itemId: 'item_31', itemName: '急性胃肠炎' },
        { itemId: 'item_32', itemName: '消化性溃疡' }
      ]
    }
  ]
}

export const useWordLibraryStore = defineStore('wordLibrary', () => {
  const wordLibrary = ref<WordLibrary>({ categories: [] })
  const isLoading = ref(false)

  const categories = computed(() => wordLibrary.value.categories)

  const getCategoryByName = (name: string) => {
    return wordLibrary.value.categories.find(c => c.categoryName === name)
  }

  const getItemsByCategory = (categoryName: string): string[] => {
    const category = getCategoryByName(categoryName)
    return category ? category.items.map(item => item.itemName) : []
  }

  const loadWordLibrary = async () => {
    isLoading.value = true
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.loadWordLibrary()
        if (result.success && result.data) {
          if (result.data.categories && result.data.categories.length > 0) {
            wordLibrary.value = result.data
          } else {
            wordLibrary.value = defaultWordLibrary
            await saveWordLibrary()
          }
        } else {
          wordLibrary.value = defaultWordLibrary
          await saveWordLibrary()
        }
      } else {
        const stored = localStorage.getItem('wordLibrary')
        if (stored) {
          wordLibrary.value = JSON.parse(stored)
        } else {
          wordLibrary.value = defaultWordLibrary
          localStorage.setItem('wordLibrary', JSON.stringify(wordLibrary.value))
        }
      }
    } catch (error) {
      console.error('加载词库失败:', error)
      wordLibrary.value = defaultWordLibrary
    } finally {
      isLoading.value = false
    }
  }

  const saveWordLibrary = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.saveWordLibrary(wordLibrary.value)
        return result.success
      } else {
        localStorage.setItem('wordLibrary', JSON.stringify(wordLibrary.value))
        return true
      }
    } catch (error) {
      console.error('保存词库失败:', error)
      return false
    }
  }

  const addCategory = async (categoryName: string) => {
    const existing = getCategoryByName(categoryName)
    if (existing) return false

    const newCategory: WordCategory = {
      categoryId: generateId(),
      categoryName,
      items: []
    }
    wordLibrary.value.categories.push(newCategory)
    return saveWordLibrary()
  }

  const deleteCategory = async (categoryId: string) => {
    const index = wordLibrary.value.categories.findIndex(c => c.categoryId === categoryId)
    if (index === -1) return false

    wordLibrary.value.categories.splice(index, 1)
    return saveWordLibrary()
  }

  const addItem = async (categoryId: string, itemName: string) => {
    const category = wordLibrary.value.categories.find(c => c.categoryId === categoryId)
    if (!category) return false

    const existing = category.items.find(item => item.itemName === itemName)
    if (existing) return false

    const newItem: WordItem = {
      itemId: generateId(),
      itemName
    }
    category.items.push(newItem)
    return saveWordLibrary()
  }

  const deleteItem = async (categoryId: string, itemId: string) => {
    const category = wordLibrary.value.categories.find(c => c.categoryId === categoryId)
    if (!category) return false

    const index = category.items.findIndex(item => item.itemId === itemId)
    if (index === -1) return false

    category.items.splice(index, 1)
    return saveWordLibrary()
  }

  const updateCategoryName = async (categoryId: string, newName: string) => {
    const category = wordLibrary.value.categories.find(c => c.categoryId === categoryId)
    if (!category) return false

    category.categoryName = newName
    return saveWordLibrary()
  }

  const updateItemName = async (categoryId: string, itemId: string, newName: string) => {
    const category = wordLibrary.value.categories.find(c => c.categoryId === categoryId)
    if (!category) return false

    const item = category.items.find(i => i.itemId === itemId)
    if (!item) return false

    item.itemName = newName
    return saveWordLibrary()
  }

  return {
    wordLibrary,
    categories,
    isLoading,
    getCategoryByName,
    getItemsByCategory,
    loadWordLibrary,
    saveWordLibrary,
    addCategory,
    deleteCategory,
    addItem,
    deleteItem,
    updateCategoryName,
    updateItemName
  }
})
