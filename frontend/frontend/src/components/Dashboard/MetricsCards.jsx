import React from 'react'
import { motion } from 'framer-motion'
import { 
  FiActivity, 
  FiAlertTriangle, 
  FiCheckCircle, 
  FiCpu 
} from 'react-icons/fi'

const MetricsCards = ({ metrics }) => {
  const cards = [
    {
      title: 'Events',
      value: metrics?.totalEvents || 0,
      icon: FiActivity,
      subtitle: 'Total detected'
    },
    {
      title: 'Anomalies',
      value: metrics?.anomaliesDetected || 0,
      icon: FiAlertTriangle,
      subtitle: 'Suspicious activities'
    },
    {
      title: 'Accuracy',
      value: `${(100 - (metrics?.falsePositives || 0))}%`,
      icon: FiCheckCircle,
      subtitle: 'False positive rate'
    },
    {
      title: 'Confidence',
      value: `${(metrics?.avgConfidence * 100 || 0).toFixed(1)}%`,
      icon: FiCpu,
      subtitle: 'Average confidence'
    }
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map((card, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05 }}
          className="bg-[#0d0d0d] rounded-xl p-4 border border-white/5 hover:border-white/10 transition"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-white/30">{card.title}</p>
              <p className="text-xl font-bold text-white mt-0.5">{card.value}</p>
              <p className="text-[10px] text-white/20 mt-0.5">{card.subtitle}</p>
            </div>
            <div className="p-2 rounded-lg bg-white/5">
              <card.icon className="w-4 h-4 text-white/40" />
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  )
}

export default MetricsCards