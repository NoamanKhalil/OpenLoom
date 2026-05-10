import { useEffect, useRef, useState } from 'react'
import Settings from './Settings'

type Source = { id: string; name: string; thumbnail: string }
type State = 'idle' | 'recording' | 'saving'
type Screen = 'main' | 'settings'

const QUALITY_BITRATE: Record<string, number> = {
  '720p':  2_500_000,
  '1080p': 5_000_000,
  '4K':   16_000_000
}

const QUALITY_RESOLUTION: Record<string, { maxWidth: number; maxHeight: number }> = {
  '720p':  { maxWidth: 1280,  maxHeight: 720  },
  '1080p': { maxWidth: 1920,  maxHeight: 1080 },
  '4K':    { maxWidth: 3840,  maxHeight: 2160 }
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('main')
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [sources, setSources] = useState<Source[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [appState, setAppState] = useState<State>('idle')
  const [savedPath, setSavedPath] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [duration, setDuration] = useState(0)
  const [camEnabled, setCamEnabled] = useState(false)
  const [pendingAction, setPendingAction] = useState<'start' | 'stop' | null>(null)

  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    loadSources()
    window.api.getSettings().then(setSettings)
  }, [])

  useEffect(() => {
    const offStart = window.api.onTriggerStart(() => setPendingAction('start'))
    const offStop = window.api.onTriggerStop(() => setPendingAction('stop'))
    return () => { offStart(); offStop() }
  }, [])

  useEffect(() => {
    if (pendingAction === 'start' && appState === 'idle') {
      startRecording()
      setPendingAction(null)
    } else if (pendingAction === 'stop' && appState === 'recording') {
      stopRecording()
      setPendingAction(null)
    }
  }, [pendingAction, appState])

  async function loadSources() {
    try {
      const s = await window.api.getSources()
      setSources(s)
      const screen = s.find((src) => src.id.startsWith('screen:'))
      setSelectedId((screen ?? s[0])?.id ?? null)
    } catch (e) {
      setError(`Could not load sources: ${e}`)
    }
  }

  async function startRecording() {
    if (!selectedId) return
    setSavedPath(null)
    setError(null)
    setDuration(0)

    try {
      const { maxWidth, maxHeight } = QUALITY_RESOLUTION[settings?.resolution ?? '1080p']
      const screenStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          // @ts-ignore — Electron-specific constraint
          mandatory: {
            chromeMediaSource: 'desktop',
            chromeMediaSourceId: selectedId,
            maxWidth,
            maxHeight
          }
        }
      })

      let micTracks: MediaStreamTrack[] = []
      try {
        const micConstraint = settings?.micDeviceId
          ? { deviceId: { exact: settings.micDeviceId } }
          : true
        const mic = await navigator.mediaDevices.getUserMedia({ audio: micConstraint, video: false })
        micTracks = mic.getAudioTracks()
      } catch { /* mic optional */ }

      const combined = new MediaStream([...screenStream.getVideoTracks(), ...micTracks])

      chunksRef.current = []
      const videoBitsPerSecond = QUALITY_BITRATE[settings?.resolution ?? '1080p']
      const recorder = new MediaRecorder(combined, { mimeType: 'video/webm;codecs=vp9,opus', videoBitsPerSecond })

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      recorder.onstop = async () => {
        combined.getTracks().forEach((t) => t.stop())
        clearInterval(timerRef.current!)
        setAppState('saving')
        window.api.recordingStateChanged(false, camEnabled)
        try {
          const blob = new Blob(chunksRef.current, { type: 'video/webm' })
          const path = await window.api.saveRecording(await blob.arrayBuffer())
          setSavedPath(path)
        } catch (e) {
          setError(`Failed to save: ${e}`)
        } finally {
          setAppState('idle')
        }
      }

      recorder.start(500)
      recorderRef.current = recorder
      setAppState('recording')
      window.api.recordingStateChanged(true, camEnabled)
      timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000)
    } catch (e) {
      setError(`Could not start recording: ${e}`)
    }
  }

  function stopRecording() {
    recorderRef.current?.stop()
  }

  function formatDuration(s: number) {
    const m = Math.floor(s / 60).toString().padStart(2, '0')
    const sec = (s % 60).toString().padStart(2, '0')
    return `${m}:${sec}`
  }

  return (
    <div className="min-h-screen bg-neutral-900 text-white flex flex-col">
      <div
        className="h-10 flex items-center px-4 flex-shrink-0"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        {screen === 'settings' ? (
          <button
            onClick={() => setScreen('main')}
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
            className="ml-16 text-sm text-neutral-400 hover:text-white transition-colors"
          >
            ← Back
          </button>
        ) : (
          <div className="ml-16 text-sm font-semibold text-neutral-300 tracking-wide">OpenLoom</div>
        )}
        <div className="flex-1" />
        <button
          onClick={() => setScreen((s) => s === 'settings' ? 'main' : 'settings')}
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          title="Settings"
          className={`p-1.5 rounded-lg text-base transition-colors ${
            screen === 'settings'
              ? 'text-white bg-neutral-700'
              : 'text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800'
          }`}
        >
          ⚙️
        </button>
      </div>

      {screen === 'settings' && (
        <Settings onBack={() => {
          window.api.getSettings().then(setSettings)
          setScreen('main')
        }} />
      )}

      {screen === 'main' && <div className="flex-1 flex flex-col gap-4 p-5 pt-2 overflow-y-auto">
        {error && (
          <div className="bg-red-950 border border-red-800 rounded-lg p-3 text-xs text-red-300">
            {error}
          </div>
        )}

        {savedPath && appState === 'idle' && (
          <div className="bg-emerald-950 border border-emerald-800 rounded-lg p-3 text-xs text-emerald-300">
            <p className="break-all mb-2">Saved → {savedPath}</p>
            <button
              onClick={() => window.api.showInFinder(savedPath)}
              className="text-emerald-400 hover:text-emerald-200 underline underline-offset-2 transition-colors"
            >
              Show in Finder
            </button>
          </div>
        )}

        {appState === 'idle' && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-xs text-neutral-400 uppercase tracking-widest">Select source</p>
              <button
                onClick={loadSources}
                className="text-xs text-neutral-500 hover:text-neutral-300 transition-colors"
              >
                Refresh
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {sources.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedId(s.id)}
                  className={`rounded-xl border-2 p-2 text-left transition-all focus:outline-none ${
                    selectedId === s.id
                      ? 'border-red-500 bg-red-500/10 shadow-lg shadow-red-900/20'
                      : 'border-neutral-700 bg-neutral-800 hover:border-neutral-500'
                  }`}
                >
                  <img
                    src={s.thumbnail}
                    alt={s.name}
                    className="w-full aspect-video object-cover rounded-md mb-2 bg-neutral-700"
                  />
                  <p className="text-[11px] text-neutral-300 truncate">{s.name}</p>
                </button>
              ))}
              {sources.length === 0 && (
                <p className="col-span-2 text-xs text-neutral-500 text-center py-8">
                  No sources found. Grant screen recording permission in System Settings.
                </p>
              )}
            </div>

            <button
              onClick={() => setCamEnabled((v) => !v)}
              className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 transition-all text-sm font-medium ${
                camEnabled
                  ? 'border-blue-500 bg-blue-500/10 text-blue-300'
                  : 'border-neutral-700 bg-neutral-800 text-neutral-400 hover:border-neutral-500'
              }`}
            >
              <span className="text-base">{camEnabled ? '🟢' : '⚫'}</span>
              <span>{camEnabled ? 'Camera on — draggable bubble will appear' : 'Camera off'}</span>
            </button>

            <div className="mt-auto pt-2">
              <button
                onClick={startRecording}
                disabled={!selectedId}
                className="w-full bg-red-600 hover:bg-red-500 active:bg-red-700 disabled:bg-neutral-700 disabled:text-neutral-500 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-colors text-sm"
              >
                Start Recording
              </button>
              <p className="text-center text-xs text-neutral-600 mt-2">⌘⇧R to start · ⌘⇧S to stop</p>
            </div>
          </>
        )}

        {appState === 'recording' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-6 py-12">
            <div className="relative flex items-center justify-center">
              <div className="w-20 h-20 rounded-full bg-red-600/20 animate-ping absolute" />
              <div className="w-14 h-14 rounded-full bg-red-600 flex items-center justify-center relative">
                <div className="w-5 h-5 rounded-sm bg-white" />
              </div>
            </div>
            <div className="text-center">
              <p className="text-2xl font-mono font-semibold tabular-nums">{formatDuration(duration)}</p>
              <p className="text-xs text-neutral-500 mt-1">
                {camEnabled ? 'Recording with camera' : 'Recording in progress'}
              </p>
            </div>
            <button
              onClick={stopRecording}
              className="bg-neutral-700 hover:bg-neutral-600 active:bg-neutral-800 text-white font-semibold py-3 px-10 rounded-xl transition-colors text-sm"
            >
              Stop Recording
            </button>
            <p className="text-xs text-neutral-600">or ⌘⇧S</p>
          </div>
        )}

        {appState === 'saving' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 py-12">
            <div className="w-8 h-8 border-2 border-neutral-600 border-t-white rounded-full animate-spin" />
            <p className="text-sm text-neutral-400">Saving recording…</p>
          </div>
        )}
      </div>}
    </div>
  )
}
