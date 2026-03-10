import { contextBridge, ipcRenderer } from "electron";
contextBridge.exposeInMainWorld("electronAPI", {
  getAppDataPath: () => ipcRenderer.invoke("get-app-data-path"),
  saveRecord: (record) => ipcRenderer.invoke("save-record", record),
  loadRecord: (recordId) => ipcRenderer.invoke("load-record", recordId),
  getAllRecords: () => ipcRenderer.invoke("get-all-records"),
  deleteRecord: (recordId) => ipcRenderer.invoke("delete-record", recordId),
  saveTemplate: (template) => ipcRenderer.invoke("save-template", template),
  loadTemplate: (templateId) => ipcRenderer.invoke("load-template", templateId),
  getAllTemplates: () => ipcRenderer.invoke("get-all-templates"),
  deleteTemplate: (templateId) => ipcRenderer.invoke("delete-template", templateId),
  saveWordLibrary: (wordLibrary) => ipcRenderer.invoke("save-word-library", wordLibrary),
  loadWordLibrary: () => ipcRenderer.invoke("load-word-library"),
  saveSettings: (settings) => ipcRenderer.invoke("save-settings", settings),
  loadSettings: () => ipcRenderer.invoke("load-settings"),
  selectSavePath: () => ipcRenderer.invoke("select-save-path"),
  exportToWord: (params) => ipcRenderer.invoke("export-to-word", params)
});
//# sourceMappingURL=preload.js.map
