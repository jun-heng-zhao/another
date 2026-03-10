import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { UserSettings } from '@/types'

const defaultSettings: UserSettings = {
  userId: '',
  userName: '',
  department: '',
  defaultTemplateId: null,
  defaultInputMode: 'selection',
  autoSave: true,
  autoSaveInterval: 10,
  savePath: ''
}

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<UserSettings>({ ...defaultSettings })
  const isInitialized = ref(false)
  const isLoading = ref(false)

  const isUserConfigured = computed(() => {
    return !!settings.value.userId && !!settings.value.userName
  })

  const loadSettings = async () => {
    isLoading.value = true
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.loadSettings()
        if (result.success && result.data) {
          settings.value = { ...defaultSettings, ...result.data }
          isInitialized.value = true
        }
      } else {
        const savedSettings = localStorage.getItem('userSettings')
        if (savedSettings) {
          settings.value = { ...defaultSettings, ...JSON.parse(savedSettings) }
          isInitialized.value = true
        } else {
          console.warn('Electron API 不可用，使用默认设置')
        }
      }
    } catch (error) {
      console.error('加载设置失败:', error)
    } finally {
      isLoading.value = false
    }
  }

  const saveSettings = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.saveSettings(settings.value)
        if (result.success) {
          isInitialized.value = true
          return true
        }
        return false
      } else {
        localStorage.setItem('userSettings', JSON.stringify(settings.value))
        isInitialized.value = true
        return true
      }
    } catch (error) {
      console.error('保存设置失败:', error)
      return false
    }
  }

  const updateSettings = (newSettings: Partial<UserSettings>) => {
    settings.value = { ...settings.value, ...newSettings }
    return saveSettings()
  }

  const setDefaultTemplate = (templateId: string) => {
    settings.value.defaultTemplateId = templateId
    return saveSettings()
  }

  const setInputMode = (mode: 'voice' | 'selection') => {
    settings.value.defaultInputMode = mode
    return saveSettings()
  }

  const selectSavePath = async () => {
    if (window.electronAPI) {
      const result = await window.electronAPI.selectSavePath()
      if (result.success && result.path) {
        settings.value.savePath = result.path
        await saveSettings()
        return result.path
      }
      return null
    } else {
      const path = prompt('请输入保存路径（浏览器环境）', settings.value.savePath || 'C:\\MedicalRecords')
      if (path) {
        settings.value.savePath = path
        await saveSettings()
        return path
      }
      return null
    }
  }

  return {
    settings,
    isInitialized,
    isLoading,
    isUserConfigured,
    loadSettings,
    saveSettings,
    updateSettings,
    setDefaultTemplate,
    setInputMode,
    selectSavePath
  }
})
