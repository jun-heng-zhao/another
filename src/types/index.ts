// 分类接口
export interface Category {
  id: string
  name: string
  parentId: string | null
  children: Category[]
}

export interface UserSettings {
  userId: string
  userName: string
  department: string
  defaultTemplateId: string | null
  defaultInputMode: 'voice' | 'selection'
  autoSave: boolean
  autoSaveInterval: number
  savePath: string
}

export interface WordCategory {
  categoryId: string
  categoryName: string
  items: WordItem[]
}

export interface WordItem {
  itemId: string
  itemName: string
}

export interface WordLibrary {
  categories: WordCategory[]
}

export interface TemplateFragment {
  fragmentId: string
  type: 'fixed' | 'input'
  text: string
  wordCategory?: string
  displayText?: string
  style?: {
    color?: string
    fontWeight?: 'normal' | 'bold'
    fontSize?: string
    backgroundColor?: string
    textAlign?: 'left' | 'center' | 'right' | 'justify'
  }
  table?: {
    rows: number
    columns: number
  }
}

export interface Template {
  templateId: string
  templateName: string
  category: string
  content: TemplateFragment[]
  isDefault: boolean
  createdAt: string
  updatedAt: string
}

export interface RecordField {
  fieldId: string
  fieldName: string
  value: string
  wordCategory?: string
}

export interface MedicalRecord {
  recordId: string
  templateId: string
  templateName: string
  recordName?: string
  fields: Record<string, string>
  status: 'draft' | 'completed'
  createdAt: string
  updatedAt: string
  createdBy: string
  modifiedBy: string
  category?: string
}

export interface ParsedVoiceData {
  [key: string]: string
}

export interface SpeechRecognitionResult {
  success: boolean
  text?: string
  error?: string
}

export interface ExportResult {
  success: boolean
  path?: string
  error?: string
}

declare global {
  interface Window {
    electronAPI?: {
      getAppDataPath: () => Promise<string>
      saveRecord: (record: MedicalRecord) => Promise<{ success: boolean; path?: string; error?: string }>
      loadRecord: (recordId: string) => Promise<{ success: boolean; data?: MedicalRecord; error?: string }>
      getAllRecords: () => Promise<{ success: boolean; records?: MedicalRecord[]; error?: string }>
      deleteRecord: (recordId: string) => Promise<{ success: boolean; error?: string }>
      saveTemplate: (template: Template) => Promise<{ success: boolean; path?: string; error?: string }>
      loadTemplate: (templateId: string) => Promise<{ success: boolean; data?: Template; error?: string }>
      getAllTemplates: () => Promise<{ success: boolean; templates?: Template[]; error?: string }>
      deleteTemplate: (templateId: string) => Promise<{ success: boolean; error?: string }>
      saveWordLibrary: (wordLibrary: WordLibrary) => Promise<{ success: boolean; error?: string }>
      loadWordLibrary: () => Promise<{ success: boolean; data?: WordLibrary; error?: string }>
      saveSettings: (settings: UserSettings) => Promise<{ success: boolean; error?: string }>
      loadSettings: () => Promise<{ success: boolean; data?: UserSettings | null; error?: string }>
      saveCategories: (categories: Category[], categoryDefaultTemplates: Record<string, string>) => Promise<{ success: boolean; error?: string }>
      loadCategories: () => Promise<{ success: boolean; categories?: Category[]; categoryDefaultTemplates?: Record<string, string>; error?: string }>
      selectSavePath: () => Promise<{ success: boolean; path?: string; canceled?: boolean }>
      exportToWord: (params: { content: Uint8Array; fileName: string; savePath: string }) => Promise<{ success: boolean; path?: string; error?: string }>
    }
  }
}
