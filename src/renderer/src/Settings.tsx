import { useEffect, useState } from 'react'

interface MediaDev { deviceId: string; label: string }

const QUALITY_LABELS = { '720p': '720p', '1080p': '1080p', '4K': '4K' } as const

export default function Settings({ onBack }: { onBack: () => void }) {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [mics, setMics] = useState<MediaDev[]>([])
  const [cameras, setCameras] = useState<MediaDev[]>([])
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    window.api.getSettings().then(setSettings)
    navigator.mediaDevices.enumerateDevices().then((devs) => {
      setMics(devs.filter((d) => d.kind === 'audioinput').map((d) => ({
        deviceId: d.deviceId,
        label: d.label || `Microphone ${d.deviceId.slice(0, 4)}`
      })))
      setCameras(devs.filter((d) => d.kind === 'videoinput').map((d) => ({
        deviceId: d.deviceId,
        label: d.label || `Camera ${d.deviceId.slice(0, 4)}`
      })))
    })
  }, [])

  function patch(p: Partial<AppSettings>) {
    if (!settings) return
    setSettings({ ...settings, ...p })
    setSaved(false)
  }

  async function pickFolder() {
    const path = await window.api.pickSaveFolder()
    if (path) patch({ saveLocation: path })
  }

  async function save() {
    if (!settings) return
    await window.api.saveSettings(settings)
    setSaved(true)
  }

  if (!settings) {
    return <div className="flex-1 flex items-center justify-center text-neutral-500 text-sm">Loading…</div>
  }

  return (
    <div className="flex-1 flex flex-col gap-5 p-5 pt-2 overflow-y-auto">

      {/* Recording quality */}
      <section>
        <p className="text-xs text-neutral-400 uppercase tracking-widest mb-3">Recording Quality</p>
        <div className="flex gap-2">
          {(Object.keys(QUALITY_LABELS) as Array<keyof typeof QUALITY_LABELS>).map((r) => (
            <button
              key={r}
              onClick={() => patch({ resolution: r })}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                settings.resolution === r
                  ? 'bg-red-600 text-white'
                  : 'bg-neutral-800 text-neutral-400 hover:text-white hover:bg-neutral-700'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-neutral-600 mt-2">Controls output bitrate — higher = better quality, larger file.</p>
      </section>

      {/* Save location */}
      <section>
        <p className="text-xs text-neutral-400 uppercase tracking-widest mb-3">Save Location</p>
        <div className="flex items-center gap-2 bg-neutral-800 rounded-lg px-3 py-2.5">
          <span className="flex-1 text-xs text-neutral-300 truncate">{settings.saveLocation}</span>
          <button
            onClick={pickFolder}
            className="text-xs text-neutral-400 hover:text-white transition-colors flex-shrink-0"
          >
            Change…
          </button>
        </div>
      </section>

      {/* Microphone */}
      <section>
        <p className="text-xs text-neutral-400 uppercase tracking-widest mb-3">Microphone</p>
        <select
          value={settings.micDeviceId}
          onChange={(e) => patch({ micDeviceId: e.target.value })}
          className="w-full bg-neutral-800 text-neutral-300 text-sm rounded-lg px-3 py-2.5 border border-neutral-700 focus:outline-none focus:border-neutral-500"
        >
          <option value="">System Default</option>
          {mics.map((d) => (
            <option key={d.deviceId} value={d.deviceId}>{d.label}</option>
          ))}
        </select>
      </section>

      {/* Camera */}
      <section>
        <p className="text-xs text-neutral-400 uppercase tracking-widest mb-3">Camera</p>
        <select
          value={settings.cameraDeviceId}
          onChange={(e) => patch({ cameraDeviceId: e.target.value })}
          className="w-full bg-neutral-800 text-neutral-300 text-sm rounded-lg px-3 py-2.5 border border-neutral-700 focus:outline-none focus:border-neutral-500"
        >
          <option value="">System Default</option>
          {cameras.map((d) => (
            <option key={d.deviceId} value={d.deviceId}>{d.label}</option>
          ))}
        </select>
      </section>

      <div className="mt-auto pt-2">
        <button
          onClick={save}
          className={`w-full py-3 rounded-xl text-sm font-semibold transition-colors ${
            saved
              ? 'bg-emerald-800 text-emerald-300 cursor-default'
              : 'bg-red-600 hover:bg-red-500 text-white'
          }`}
        >
          {saved ? '✓ Saved' : 'Save Settings'}
        </button>
      </div>
    </div>
  )
}
