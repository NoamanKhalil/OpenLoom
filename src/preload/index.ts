import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('api', {
  getSources: (): Promise<Array<{ id: string; name: string; thumbnail: string }>> =>
    ipcRenderer.invoke('get-sources'),

  saveRecording: (buffer: ArrayBuffer): Promise<string> =>
    ipcRenderer.invoke('save-recording', buffer),

  showInFinder: (filepath: string): Promise<void> =>
    ipcRenderer.invoke('show-in-finder', filepath),

  hideCam: (): Promise<void> =>
    ipcRenderer.invoke('hide-cam'),

  recordingStateChanged: (isRecording: boolean, camEnabled: boolean): void =>
    ipcRenderer.send('recording-state-changed', isRecording, camEnabled),

  onTriggerStart: (cb: () => void) => {
    ipcRenderer.on('trigger-start', cb)
    return () => ipcRenderer.removeListener('trigger-start', cb)
  },

  onTriggerStop: (cb: () => void) => {
    ipcRenderer.on('trigger-stop', cb)
    return () => ipcRenderer.removeListener('trigger-stop', cb)
  },

  // Settings
  getSettings: (): Promise<{
    saveLocation: string; resolution: '720p' | '1080p' | '4K'
    micDeviceId: string; cameraDeviceId: string
  }> => ipcRenderer.invoke('get-settings'),

  saveSettings: (settings: {
    saveLocation: string; resolution: '720p' | '1080p' | '4K'
    micDeviceId: string; cameraDeviceId: string
  }): Promise<void> => ipcRenderer.invoke('save-settings', settings),

  pickSaveFolder: (): Promise<string | null> =>
    ipcRenderer.invoke('pick-save-folder'),

  // Camera device (main → cam overlay)
  onCamDeviceId: (cb: (deviceId: string) => void) => {
    const handler = (_: Electron.IpcRendererEvent, id: string) => cb(id)
    ipcRenderer.on('cam-device-id', handler)
    return () => ipcRenderer.removeListener('cam-device-id', handler)
  },

  // Annotation
  deactivateAnnotate: (): Promise<void> =>
    ipcRenderer.invoke('deactivate-annotate'),

  onAnnotateActivate: (cb: () => void) => {
    ipcRenderer.on('annotate-activate', cb)
    return () => ipcRenderer.removeListener('annotate-activate', cb)
  },

  onAnnotateDeactivate: (cb: () => void) => {
    ipcRenderer.on('annotate-deactivate', cb)
    return () => ipcRenderer.removeListener('annotate-deactivate', cb)
  }
})
