const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  sendNotification: (mode) => ipcRenderer.send('timer-complete', mode),
  closeWindow: () => ipcRenderer.send('close-window'),
})
