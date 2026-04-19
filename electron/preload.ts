import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  getAppDataPath: () => ipcRenderer.invoke('get-app-data-path'),

  saveRecord: (record: any) => ipcRenderer.invoke('save-record', record),
  loadRecord: (recordId: string) => ipcRenderer.invoke('load-record', recordId),
  getAllRecords: () => ipcRenderer.invoke('get-all-records'),
  deleteRecord: (recordId: string) => ipcRenderer.invoke('delete-record', recordId),

  saveTemplate: (template: any) => ipcRenderer.invoke('save-template', template),
  loadTemplate: (templateId: string) => ipcRenderer.invoke('load-template', templateId),
  getAllTemplates: () => ipcRenderer.invoke('get-all-templates'),
  deleteTemplate: (templateId: string) => ipcRenderer.invoke('delete-template', templateId),

  saveWordLibrary: (wordLibrary: any) => ipcRenderer.invoke('save-word-library', wordLibrary),
  loadWordLibrary: () => ipcRenderer.invoke('load-word-library'),

  saveSettings: (settings: any) => ipcRenderer.invoke('save-settings', settings),
  loadSettings: () => ipcRenderer.invoke('load-settings'),

  saveCategories: (categories: any, categoryDefaultTemplates: any) =>
    ipcRenderer.invoke('save-categories', { categories, categoryDefaultTemplates }),
  loadCategories: () => ipcRenderer.invoke('load-categories'),

  selectSavePath: () => ipcRenderer.invoke('select-save-path'),
  exportToWord: (params: { content: Buffer; fileName: string; savePath: string }) =>
    ipcRenderer.invoke('export-to-word', params)
})
