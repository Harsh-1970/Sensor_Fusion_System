import React, { useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiActivity, FiAlertTriangle, FiCheckCircle, FiCpu } from 'react-icons/fi'
import AnomalyChart from '../Anomalies/AnomalyChart'
import useStore from '../../store/store'

const Dashboard = () => {
  const { metrics, systemStatus, anomalies, fetchAnomalies } = useStore()

  useEffect(() => {
    fetchAnomalies()
  }, [])

  // Metric cards data
  const cards = [
    {
      title: 'Events',
      value: metrics?.totalEvents || 0,
      icon: FiActivity,
    },
    {
      title: 'Anomalies',
      value: metrics?.anomaliesDetected || 0,
      icon: FiAlertTriangle,
    },
    {
      title: 'Accuracy',
      value: `${(100 - (metrics?.falsePositives || 0))}%`,
      icon: FiCheckCircle,
    },
    {
      title: 'Confidence',
      value: `${(metrics?.avgConfidence * 100 || 0).toFixed(1)}%`,
      icon: FiCpu,
    }
  ]

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-6"
      >
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-sm text-white/30 mt-0.5">System overview & statistics</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
          systemStatus ? 'bg-white/10 text-white/60' : 'bg-white/5 text-white/30'
        }`}>
          {systemStatus ? '● Running' : '● Stopped'}
        </span>
      </motion.div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {cards.map((card, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="bg-[#1a1a1a] rounded-xl p-4 border border-white/5 hover:border-white/10 transition"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-white/30">{card.title}</p>
                <p className="text-xl font-bold text-white mt-0.5">{card.value}</p>
              </div>
              <div className="p-2 rounded-lg bg-white/5">
                <card.icon className="w-4 h-4 text-white/40" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Chart & Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <AnomalyChart anomalies={anomalies} />
        </div>
        <div className="bg-[#1a1a1a] rounded-xl p-4 border border-white/5">
          <h3 className="text-white font-medium text-sm mb-3">System Status</h3>
          <div className="space-y-2.5">
            <div className="flex justify-between text-sm">
              <span className="text-white/30">Status</span>
              <span className={systemStatus ? 'text-white/60' : 'text-white/30'}>
                {systemStatus ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/30">FPS</span>
              <span className="text-white/60">{metrics?.fps || 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/30">Processing</span>
              <span className="text-white/60">{metrics?.processingTime?.toFixed(1) || 0}ms</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/30">Anomalies</span>
              <span className="text-white/60">{metrics?.anomaliesDetected || 0}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard