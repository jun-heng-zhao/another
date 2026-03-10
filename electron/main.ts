import electron from 'electron'
const { app, BrowserWindow, ipcMain, dialog } = electron
import path from 'path'
import fs from 'fs'
import os from 'os'
import { fileURLToPath } from 'url'

// 获取当前目录路径
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 添加日志文件
const logFile = path.join(os.tmpdir(), 'medical-record-system.log')
const log = (message: string) => {
  const timestamp = new Date().toISOString()
  const logMessage = `[${timestamp}] ${message}\n`
  fs.appendFileSync(logFile, logMessage)
  console.log(logMessage)
}

log('Application starting...')
log(`Current directory: ${__dirname}`)
log(`App data path: ${app.getPath('userData')}`)

const createWindow = () => {
  log('Creating window...')
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    },
    title: "病历书写系统"
  });
  
  log(`Window created. Width: ${win.getSize()[0]}, Height: ${win.getSize()[1]}`)
  
  if (process.env.VITE_DEV_SERVER_URL) {
    log(`Loading dev server URL: ${process.env.VITE_DEV_SERVER_URL}`)
    win.loadURL(process.env.VITE_DEV_SERVER_URL)
    win.webContents.openDevTools()
  } else {
    // 正确的路径计算：从 dist-electron/main 向上两级到 resources/app，然后进入 dist 目录
    const indexPath = path.join(__dirname, '../../dist/index.html')
    log(`Loading index.html from: ${indexPath}`)
    log(`File exists: ${fs.existsSync(indexPath)}`)
    win.loadFile(indexPath)
  }
  
  win.on('closed', () => {
    log('Window closed')
  })
  
  // 错误处理
  win.on('unresponsive', () => {
    log('Window became unresponsive')
  })
  
  win.on('responsive', () => {
    log('Window became responsive')
  })
  
  // 主进程错误处理
  process.on('uncaughtException', (error) => {
    log(`Uncaught exception: ${error.message}`)
    log(error.stack || '无堆栈信息')
  })
  
  process.on('unhandledRejection', (reason, promise) => {
    log(`Unhandled rejection: ${reason}`)
  })
  
  win.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    log(`Failed to load: ${validatedURL}`)
    log(`Error: ${errorDescription} (Code: ${errorCode})`)
  })
  
  win.webContents.on('did-finish-load', () => {
    log('Page loaded successfully')
  })
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

const getAppDataPath = () => {
  const appDataPath = path.join(os.homedir(), 'MedicalRecordSystem')
  if (!fs.existsSync(appDataPath)) {
    fs.mkdirSync(appDataPath, { recursive: true })
  }
  return appDataPath
}

const getRecordsPath = () => {
  const recordsPath = path.join(getAppDataPath(), 'records')
  if (!fs.existsSync(recordsPath)) {
    fs.mkdirSync(recordsPath, { recursive: true })
  }
  return recordsPath
}

const getTemplatesPath = () => {
  const templatesPath = path.join(getAppDataPath(), 'templates')
  if (!fs.existsSync(templatesPath)) {
    fs.mkdirSync(templatesPath, { recursive: true })
  }
  return templatesPath
}

const getWordLibraryPath = () => {
  return path.join(getAppDataPath(), 'wordLibrary.json')
}

const getSettingsPath = () => {
  return path.join(getAppDataPath(), 'settings.json')
}

ipcMain.handle('get-app-data-path', () => {
  return getAppDataPath()
})

ipcMain.handle('save-record', async (_, record) => {
  try {
    const recordsPath = getRecordsPath()
    const fileName = `${record.recordId}.json`
    const filePath = path.join(recordsPath, fileName)
    fs.writeFileSync(filePath, JSON.stringify(record, null, 2), 'utf-8')
    return { success: true, path: filePath }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('load-record', async (_, recordId) => {
  try {
    const recordsPath = getRecordsPath()
    const filePath = path.join(recordsPath, `${recordId}.json`)
    if (!fs.existsSync(filePath)) {
      return { success: false, error: '病历不存在' }
    }
    const data = fs.readFileSync(filePath, 'utf-8')
    return { success: true, data: JSON.parse(data) }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('get-all-records', async () => {
  try {
    const recordsPath = getRecordsPath()
    const files = fs.readdirSync(recordsPath)
    const records = files
      .filter(file => file.endsWith('.json'))
      .map(file => {
        const filePath = path.join(recordsPath, file)
        const data = fs.readFileSync(filePath, 'utf-8')
        return JSON.parse(data)
      })
    return { success: true, records }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('delete-record', async (_, recordId) => {
  try {
    const recordsPath = getRecordsPath()
    const filePath = path.join(recordsPath, `${recordId}.json`)
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }
    return { success: true }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('save-template', async (_, template) => {
  try {
    const templatesPath = getTemplatesPath()
    const fileName = `${template.templateId}.json`
    const filePath = path.join(templatesPath, fileName)
    fs.writeFileSync(filePath, JSON.stringify(template, null, 2), 'utf-8')
    return { success: true, path: filePath }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('load-template', async (_, templateId) => {
  try {
    const templatesPath = getTemplatesPath()
    const filePath = path.join(templatesPath, `${templateId}.json`)
    if (!fs.existsSync(filePath)) {
      return { success: false, error: '模板不存在' }
    }
    const data = fs.readFileSync(filePath, 'utf-8')
    return { success: true, data: JSON.parse(data) }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('get-all-templates', async () => {
  try {
    const templatesPath = getTemplatesPath()
    const files = fs.readdirSync(templatesPath)
    const templates = files
      .filter(file => file.endsWith('.json'))
      .map(file => {
        const filePath = path.join(templatesPath, file)
        const data = fs.readFileSync(filePath, 'utf-8')
        return JSON.parse(data)
      })
    return { success: true, templates }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('delete-template', async (_, templateId) => {
  try {
    const templatesPath = getTemplatesPath()
    const filePath = path.join(templatesPath, `${templateId}.json`)
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }
    return { success: true }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('save-word-library', async (_, wordLibrary) => {
  try {
    const filePath = getWordLibraryPath()
    fs.writeFileSync(filePath, JSON.stringify(wordLibrary, null, 2), 'utf-8')
    return { success: true }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('load-word-library', async () => {
  try {
    const filePath = getWordLibraryPath()
    if (!fs.existsSync(filePath)) {
      return { success: true, data: { categories: [] } }
    }
    const data = fs.readFileSync(filePath, 'utf-8')
    return { success: true, data: JSON.parse(data) }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('save-settings', async (_, settings) => {
  try {
    const filePath = getSettingsPath()
    fs.writeFileSync(filePath, JSON.stringify(settings, null, 2), 'utf-8')
    return { success: true }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('load-settings', async () => {
  try {
    const filePath = getSettingsPath()
    if (!fs.existsSync(filePath)) {
      return { success: true, data: null }
    }
    const data = fs.readFileSync(filePath, 'utf-8')
    return { success: true, data: JSON.parse(data) }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('select-save-path', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory']
  })
  if (result.canceled) {
    return { success: false, canceled: true }
  }
  return { success: true, path: result.filePaths[0] }
})

ipcMain.handle('export-to-word', async (_, { content, fileName, savePath }) => {
  try {
    const filePath = path.join(savePath, `${fileName}.docx`)
    fs.writeFileSync(filePath, content)
    return { success: true, path: filePath }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})
