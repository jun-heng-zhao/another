import electron from 'electron'
const { app, BrowserWindow, ipcMain, dialog } = electron
import path from 'path'
import fs from 'fs'
import os from 'os'
import { fileURLToPath } from 'url'
import { createPool, type Pool } from 'mysql2/promise'
import type { RowDataPacket } from 'mysql2'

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

type MysqlConfig = {
  host: string
  port: number
  user: string
  password: string
  database: string
}

const getMysqlConfig = (): MysqlConfig => {
  const host = process.env.MYSQL_HOST || '127.0.0.1'
  const port = Number(process.env.MYSQL_PORT || 3306)
  const user = process.env.MYSQL_USER || 'root'
  const password = process.env.MYSQL_PASSWORD || ''
  const database = process.env.MYSQL_DATABASE || 'medical_record_system'
  return { host, port, user, password, database }
}

let mysqlPool: Pool | null = null

const createMysqlPool = (cfg: MysqlConfig, withDatabase: boolean) => {
  return createPool({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    database: withDatabase ? cfg.database : undefined,
    waitForConnections: true,
    connectionLimit: 5
  })
}

const ensureMysqlSchema = async (pool: Pool) => {
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS records (
      record_id VARCHAR(64) PRIMARY KEY,
      created_at VARCHAR(30) NOT NULL,
      updated_at VARCHAR(30) NOT NULL,
      data LONGTEXT NOT NULL
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `)
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS templates (
      template_id VARCHAR(64) PRIMARY KEY,
      created_at VARCHAR(30) NOT NULL,
      updated_at VARCHAR(30) NOT NULL,
      is_default TINYINT(1) NOT NULL,
      data LONGTEXT NOT NULL
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `)
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS app_kv (
      k VARCHAR(64) PRIMARY KEY,
      updated_at VARCHAR(30) NOT NULL,
      v LONGTEXT NOT NULL
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `)
}

const initMysql = async () => {
  const cfg = getMysqlConfig()
  try {
    mysqlPool = createMysqlPool(cfg, true)
    await mysqlPool.query('SELECT 1')
  } catch (error) {
    const e = error as { code?: string; message?: string }
    if (e?.code === 'ER_BAD_DB_ERROR') {
      const adminPool = createMysqlPool(cfg, false)
      const dbName = cfg.database.replaceAll('`', '``')
      await adminPool.execute(
        `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      )
      await adminPool.end()
      mysqlPool = createMysqlPool(cfg, true)
      await mysqlPool.query('SELECT 1')
    } else {
      throw error
    }
  }

  await ensureMysqlSchema(mysqlPool)
  log(`MySQL connected: ${cfg.host}:${cfg.port}/${cfg.database}`)
}

const getMysqlPool = () => {
  if (!mysqlPool) throw new Error('MySQL 未初始化，请检查环境变量 MYSQL_HOST/MYSQL_USER/MYSQL_PASSWORD/MYSQL_DATABASE')
  return mysqlPool
}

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
  
  process.on('unhandledRejection', (reason, _promise) => {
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

app.whenReady().then(async () => {
  try {
    await initMysql()
  } catch (error) {
    const message = (error as Error)?.message || String(error)
    dialog.showErrorBox('MySQL 连接失败', message)
    app.quit()
    return
  }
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

app.on('before-quit', async () => {
  if (mysqlPool) {
    await mysqlPool.end()
    mysqlPool = null
  }
})

const getAppDataPath = () => {
  const appDataPath = path.join(os.homedir(), 'MedicalRecordSystem')
  if (!fs.existsSync(appDataPath)) {
    fs.mkdirSync(appDataPath, { recursive: true })
  }
  return appDataPath
}

ipcMain.handle('get-app-data-path', () => {
  return getAppDataPath()
})

ipcMain.handle('save-record', async (_, record) => {
  try {
    const pool = getMysqlPool()
    const createdAt = record.createdAt || new Date().toISOString()
    const updatedAt = record.updatedAt || new Date().toISOString()
    const data = JSON.stringify(record)
    await pool.execute(
      `INSERT INTO records (record_id, created_at, updated_at, data)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE created_at = VALUES(created_at), updated_at = VALUES(updated_at), data = VALUES(data)`,
      [record.recordId, createdAt, updatedAt, data]
    )
    return { success: true }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('load-record', async (_, recordId) => {
  try {
    const pool = getMysqlPool()
    type DataRow = RowDataPacket & { data: string }
    const [rows] = await pool.query<DataRow[]>(
      'SELECT data FROM records WHERE record_id = ? LIMIT 1',
      [recordId]
    )
    const row = rows[0]
    if (!row) return { success: false, error: '病历不存在' }
    return { success: true, data: JSON.parse(row.data) }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('get-all-records', async () => {
  try {
    const pool = getMysqlPool()
    type DataRow = RowDataPacket & { data: string }
    const [rows] = await pool.query<DataRow[]>(
      'SELECT data FROM records ORDER BY updated_at DESC'
    )
    const records = rows.map(r => JSON.parse(r.data))
    return { success: true, records }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('delete-record', async (_, recordId) => {
  try {
    const pool = getMysqlPool()
    await pool.execute('DELETE FROM records WHERE record_id = ?', [recordId])
    return { success: true }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('save-template', async (_, template) => {
  try {
    const pool = getMysqlPool()
    const createdAt = template.createdAt || new Date().toISOString()
    const updatedAt = template.updatedAt || new Date().toISOString()
    const isDefault = template.isDefault ? 1 : 0
    const data = JSON.stringify(template)
    await pool.execute(
      `INSERT INTO templates (template_id, created_at, updated_at, is_default, data)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE created_at = VALUES(created_at), updated_at = VALUES(updated_at), is_default = VALUES(is_default), data = VALUES(data)`,
      [template.templateId, createdAt, updatedAt, isDefault, data]
    )
    return { success: true }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('load-template', async (_, templateId) => {
  try {
    const pool = getMysqlPool()
    type DataRow = RowDataPacket & { data: string }
    const [rows] = await pool.query<DataRow[]>(
      'SELECT data FROM templates WHERE template_id = ? LIMIT 1',
      [templateId]
    )
    const row = rows[0]
    if (!row) return { success: false, error: '模板不存在' }
    return { success: true, data: JSON.parse(row.data) }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('get-all-templates', async () => {
  try {
    const pool = getMysqlPool()
    type DataRow = RowDataPacket & { data: string }
    const [rows] = await pool.query<DataRow[]>(
      'SELECT data FROM templates ORDER BY updated_at DESC'
    )
    const templates = rows.map(r => JSON.parse(r.data))
    return { success: true, templates }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('delete-template', async (_, templateId) => {
  try {
    const pool = getMysqlPool()
    await pool.execute('DELETE FROM templates WHERE template_id = ?', [templateId])
    return { success: true }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('save-word-library', async (_, wordLibrary) => {
  try {
    const pool = getMysqlPool()
    const updatedAt = new Date().toISOString()
    await pool.execute(
      `INSERT INTO app_kv (k, updated_at, v)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE updated_at = VALUES(updated_at), v = VALUES(v)`,
      ['wordLibrary', updatedAt, JSON.stringify(wordLibrary)]
    )
    return { success: true }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('load-word-library', async () => {
  try {
    const pool = getMysqlPool()
    type KvRow = RowDataPacket & { v: string }
    const [rows] = await pool.query<KvRow[]>(
      'SELECT v FROM app_kv WHERE k = ? LIMIT 1',
      ['wordLibrary']
    )
    const row = rows[0]
    if (!row) return { success: true, data: { categories: [] } }
    return { success: true, data: JSON.parse(row.v) }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('save-settings', async (_, settings) => {
  try {
    const pool = getMysqlPool()
    const updatedAt = new Date().toISOString()
    await pool.execute(
      `INSERT INTO app_kv (k, updated_at, v)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE updated_at = VALUES(updated_at), v = VALUES(v)`,
      ['settings', updatedAt, JSON.stringify(settings)]
    )
    return { success: true }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('load-settings', async () => {
  try {
    const pool = getMysqlPool()
    type KvRow = RowDataPacket & { v: string }
    const [rows] = await pool.query<KvRow[]>(
      'SELECT v FROM app_kv WHERE k = ? LIMIT 1',
      ['settings']
    )
    const row = rows[0]
    if (!row) return { success: true, data: null }
    return { success: true, data: JSON.parse(row.v) }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('save-categories', async (_, payload) => {
  try {
    const pool = getMysqlPool()
    const updatedAt = new Date().toISOString()
    const categories = payload?.categories ?? []
    const categoryDefaultTemplates = payload?.categoryDefaultTemplates ?? {}
    await pool.execute(
      `INSERT INTO app_kv (k, updated_at, v)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE updated_at = VALUES(updated_at), v = VALUES(v)`,
      ['categories', updatedAt, JSON.stringify(categories)]
    )
    await pool.execute(
      `INSERT INTO app_kv (k, updated_at, v)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE updated_at = VALUES(updated_at), v = VALUES(v)`,
      ['categoryDefaultTemplates', updatedAt, JSON.stringify(categoryDefaultTemplates)]
    )
    return { success: true }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('load-categories', async () => {
  try {
    const pool = getMysqlPool()
    type KvRow = RowDataPacket & { v: string }
    const [categoryRows] = await pool.query<KvRow[]>(
      'SELECT v FROM app_kv WHERE k = ? LIMIT 1',
      ['categories']
    )
    const [defaultTplRows] = await pool.query<KvRow[]>(
      'SELECT v FROM app_kv WHERE k = ? LIMIT 1',
      ['categoryDefaultTemplates']
    )
    const categories = categoryRows[0]?.v ? JSON.parse(categoryRows[0].v) : []
    const categoryDefaultTemplates = defaultTplRows[0]?.v ? JSON.parse(defaultTplRows[0].v) : {}
    return { success: true, categories, categoryDefaultTemplates }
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
