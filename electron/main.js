import { app, BrowserWindow, Tray, Menu, Notification, ipcMain } from 'electron'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let mainWindow
let tray

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 320,
    height: 240,
    frame: false,
    alwaysOnTop: true,
    transparent: true,
    resizable: false,
    skipTaskbar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  // 如果 dist/index.html 存在就是生产模式，否则连接 Vite dev server
  const distIndex = path.join(__dirname, '../dist/index.html')
  if (fs.existsSync(distIndex)) {
    mainWindow.loadFile(distIndex)
  } else {
    mainWindow.loadURL('http://localhost:5173')
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.on('close', (e) => {
    e.preventDefault()
    mainWindow.hide()
  })
}

function createTray() {
  // 托盘图标需要图标文件，暂时不启用
}

function sendNotification(title, body) {
  new Notification({ title, body }).show()
}

ipcMain.on('timer-complete', (_event, mode) => {
  const title = mode === 'work' ? '工作时间结束！' : '休息结束！'
  const body = mode === 'work' ? '该休息一下了' : '准备开始新的工作'
  sendNotification(title, body)
})

ipcMain.on('close-window', () => {
  if (mainWindow) {
    mainWindow.destroy()
  }
})

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
