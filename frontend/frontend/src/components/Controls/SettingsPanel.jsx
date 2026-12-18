import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  FiSave, 
  FiRefreshCw, 
  FiAlertTriangle,
  FiCamera,
  FiBell,
  FiDatabase
} from 'react-icons/fi'
import { toast } from 'react-hot-toast'
import { api } from '../../services/api'

const SettingsPanel = () => {
  const defaultSettings = {
    sensitivity: 0.5,
    confidenceThreshold: 0.75,
    clipDuration: 10,
    preRoll: 5,
    alertChannels: ['dashboard'],
    databaseEnabled: true
  }

  const [settings, setSettings] = useState(defaultSettings)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      setLoading(true)
      const response = await api.getSettings()
      // Merge with defaults to handle missing fields
      setSettings({ ...defaultSettings, ...response.data })
    } catch (error) {
      console.error('Failed to fetch settings:', error)
      toast.error('Failed to load settings, using defaults')
      setSettings(defaultSettings)  // Use defaults on error
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      await api.updateSettings(settings)
      toast.success('Settings saved!')
    } catch (error) {
      console.error('Failed to save settings:', error)
      toast.error('Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    if (confirm('Reset all settings to default?')) {
      setSettings(defaultSettings)
      toast.success('Settings reset')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-5"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Settings</h1>
            <p className="text-sm text-cyan-400/50 mt-1">Configure system preferences</p>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleReset}
              className="px-3 py-1.5 bg-white/5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition text-sm flex items-center space-x-1.5"
            >
              <FiRefreshCw size={14} />
              <span>Reset</span>
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-1.5 bg-cyan-500/20 text-cyan-400 rounded-lg hover:bg-cyan-500/30 transition text-sm flex items-center space-x-1.5 disabled:opacity-50"
            >
              <FiSave size={14} />
              <span>{saving ? 'Saving...' : 'Save'}</span>
            </button>
          </div>
        </div>

        {/* Settings Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Detection Settings */}
          <div className="bg-[#0d0d0d] rounded-xl p-5 border border-white/5">
            <h3 className="text-white font-medium mb-4 flex items-center space-x-2 text-sm">
              <FiAlertTriangle size={16} className="text-white/40" />
              <span>Detection</span>
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-white/30 block mb-1">Sensitivity</label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.sensitivity}
                  onChange={(e) => setSettings({ ...settings, sensitivity: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cyan-400"
                />
                <div className="flex justify-between text-xs text-white/20 mt-0.5">
                  <span>Low</span>
                  <span className="text-white/60">{(settings.sensitivity * 100).toFixed(0)}%</span>
                  <span>High</span>
                </div>
              </div>

              <div>
                <label className="text-xs text-white/30 block mb-1">Confidence Threshold</label>
                <input
                  type="range"
                  min={0.5}
                  max={0.95}
                  step={0.05}
                  value={settings.confidenceThreshold}
                  onChange={(e) => setSettings({ ...settings, confidenceThreshold: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cyan-400"
                />
                <div className="flex justify-between text-xs text-white/20 mt-0.5">
                  <span>50%</span>
                  <span className="text-white/60">{(settings.confidenceThreshold * 100).toFixed(0)}%</span>
                  <span>95%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Clip Settings */}
          <div className="bg-[#0d0d0d] rounded-xl p-5 border border-white/5">
            <h3 className="text-white font-medium mb-4 flex items-center space-x-2 text-sm">
              <FiCamera size={16} className="text-white/40" />
              <span>Clips</span>
            </h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-white/30 block mb-1">Duration (seconds)</label>
                <input
                  type="number"
                  value={settings.clipDuration}
                  onChange={(e) => setSettings({ ...settings, clipDuration: parseInt(e.target.value) || 10 })}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-white text-sm focus:border-cyan-500/30 outline-none transition"
                  min={3}
                  max={30}
                />
              </div>

              <div>
                <label className="text-xs text-white/30 block mb-1">Pre-roll (seconds)</label>
                <input
                  type="number"
                  value={settings.preRoll}
                  onChange={(e) => setSettings({ ...settings, preRoll: parseInt(e.target.value) || 5 })}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-white text-sm focus:border-cyan-500/30 outline-none transition"
                  min={1}
                  max={10}
                />
              </div>
            </div>
          </div>

          {/* Alert Settings */}
          <div className="bg-[#0d0d0d] rounded-xl p-5 border border-white/5">
            <h3 className="text-white font-medium mb-4 flex items-center space-x-2 text-sm">
              <FiBell size={16} className="text-white/40" />
              <span>Alerts</span>
            </h3>
            <div className="space-y-2">
              {['dashboard', 'email', 'sms', 'push'].map((channel) => (
                <label key={channel} className="flex items-center space-x-2.5 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={settings.alertChannels.includes(channel)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSettings({
                          ...settings,
                          alertChannels: [...settings.alertChannels, channel]
                        })
                      } else {
                        setSettings({
                          ...settings,
                          alertChannels: settings.alertChannels.filter(c => c !== channel)
                        })
                      }
                    }}
                    className="w-3.5 h-3.5 bg-white/5 border-white/10 rounded text-cyan-400 focus:ring-2 focus:ring-cyan-500/30 focus:ring-offset-0 transition"
                  />
                  <span className="text-white/40 text-sm capitalize group-hover:text-white/70 transition">{channel}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Database Settings */}
          <div className="bg-[#0d0d0d] rounded-xl p-5 border border-white/5">
            <h3 className="text-white font-medium mb-4 flex items-center space-x-2 text-sm">
              <FiDatabase size={16} className="text-white/40" />
              <span>Database</span>
            </h3>
            <div className="space-y-3">
              <label className="flex items-center space-x-2.5 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={settings.databaseEnabled}
                  onChange={(e) => setSettings({ ...settings, databaseEnabled: e.target.checked })}
                  className="w-3.5 h-3.5 bg-white/5 border-white/10 rounded text-cyan-400 focus:ring-2 focus:ring-cyan-500/30 focus:ring-offset-0 transition"
                />
                <span className="text-white/40 text-sm group-hover:text-white/70 transition">Enable Storage</span>
              </label>
              <div className="bg-white/5 rounded-lg px-3 py-2 border border-white/5">
                <p className="text-xs text-white/30">PostgreSQL</p>
                <p className="text-xs text-white/40 mt-0.5 flex items-center space-x-1.5">
                  <span className="w-1.5 h-1.5 bg-white/40 rounded-full animate-pulse" />
                  <span>Connected</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default SettingsPanel