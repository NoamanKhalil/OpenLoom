interface AppSettings {
  saveLocation: string
  resolution: '720p' | '1080p' | '4K'
  micDeviceId: string
  cameraDeviceId: string
}

interface Window {
  api: {
    getSources: () => Promise<Array<{ id: string; name: string; thumbnail: string }>>
    saveRecording: (buffer: ArrayBuffer) => Promise<string>
    showInFinder: (filepath: string) => Promise<void>
    hideCam: () => Promise<void>
    recordingStateChanged: (isRecording: boolean, camEnabled: boolean) => void
    onTriggerStart: (cb: () => void) => () => void
    onTriggerStop: (cb: () => void) => () => void
    // Settings
    getSettings: () => Promise<AppSettings>
    saveSettings: (s: AppSettings) => Promise<void>
    pickSaveFolder: () => Promise<string | null>
    onCamDeviceId: (cb: (deviceId: string) => void) => () => void
    // Annotation
    deactivateAnnotate: () => Promise<void>
    onAnnotateActivate: (cb: () => void) => () => void
    onAnnotateDeactivate: (cb: () => void) => () => void
  }
}
