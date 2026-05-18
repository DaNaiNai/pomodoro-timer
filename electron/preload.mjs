import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  sendNotification: (mode) => ipcRenderer.send('timer-complete', mode),
  closeWindow: () => ipcRenderer.send('close-window'),
})
