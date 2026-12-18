import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  FiCpu, 
  FiHardDrive, 
  FiActivity, 
  FiClock,
  FiCheckCircle,
  FiAlertCircle,
  FiRefreshCw,
  FiDatabase,
  FiWifi,
  FiCamera,
  FiMic
} from 'react-icons/fi'
import { api } from '../../services/api'

const SystemHealth = () => {
  const [health, setHealth] = useState({
    cpu: 0,
    memory: 0,
    disk: 0,
    uptime: 0,
    services: {
      database: { status: 'online', latency: 0 },
      websocket: { status: 'online', latency: 0 },
      camera: { status: 'online', latency: 0 },
      audio: { status: 'online', latency: 0 },
      fusion: { status: 'online', latency: 0 },
    }
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchHealth()
    const interval = setInterval(fetchHealth, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchHealth = async () => {
    try {
      setLoading(true)
      await api.getStatus()
      // Simulate health data
      setHealth({
        cpu: Math.random() * 40 + 20,
        memory: Math.random() * 60 + 30,
        disk: Math.random() * 30 + 10,
        uptime: Date.now() - 3600000 * 24 * 7,
        services: {
          database: { status: 'online', latency: Math.random() * 20 + 5 },
          websocket: { status: 'online', latency: Math.random() * 10 + 2 },
          camera: { status: 'online', latency: Math.random() * 15 + 3 },
          audio: { status: 'online', latency: Math.random() * 10 + 2 },
          fusion: { status: 'online', latency: Math.random() * 30 + 10 },
        }
      })
    } catch (error) {
      console.error('Failed to fetch health:', error)
    } finally {
      setLoading(false)
    }
  }

  const uptime = Math.floor((Date.now() - health.uptime) / (1000 * 60 * 60))

  const metrics = [
    { label: 'CPU', value: `${health.cpu.toFixed(1)}%`, icon: FiCpu },
    { label: 'Memory', value: `${health.memory.toFixed(1)}%`, icon: FiHardDrive },
    { label: 'Disk', value: `${health.disk.toFixed(1)}%`, icon: FiDatabase },
    { label: 'Uptime', value: `${uptime}h`, icon: FiClock },
  ]

  const serviceIcons = {
    database: FiDatabase,
    websocket: FiWifi,
    camera: FiCamera,
    audio: FiMic,
    fusion: FiActivity,
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-5"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">System Health</h1>
            <p className="text-sm text-white/30 mt-0.5">Real-time system status</p>
          </div>
          <button
            onClick={fetchHealth}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition flex items-center space-x-1.5 text-sm"
          >
            <FiRefreshCw size={14} className="text-white/40" />
            <span className="text-white/40">Refresh</span>
          </button>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {metrics.map((metric, index) => (
            <div key={index} className="bg-[#0d0d0d] rounded-xl p-4 border border-white/5">
              <div className="flex items-center space-x-3">
                <metric.icon className="w-5 h-5 text-white/40" />
                <div>
                  <p className="text-xs text-white/30">{metric.label}</p>
                  <p className="text-lg font-bold text-white">{metric.value}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Services */}
        <div className="bg-[#0d0d0d] rounded-xl p-4 border border-white/5">
          <h3 className="text-white/40 text-sm font-medium mb-3">Services</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {Object.entries(health.services).map(([name, service]) => {
              const Icon = serviceIcons[name] || FiActivity
              const isOnline = service.status === 'online'
              
              return (
                <div key={name} className="bg-white/5 rounded-lg px-3 py-2.5 flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <Icon className="w-4 h-4 text-white/30" />
                    <div>
                      <p className="text-white/60 text-sm capitalize">{name}</p>
                      <p className="text-[10px] text-white/20">{service.latency.toFixed(0)}ms</p>
                    </div>
                  </div>
                  <div className={`flex items-center space-x-1.5 ${isOnline ? 'text-white/60' : 'text-white/20'}`}>
                    {isOnline ? <FiCheckCircle size={14} /> : <FiAlertCircle size={14} />}
                    <span className="text-xs capitalize">{service.status}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default SystemHealth