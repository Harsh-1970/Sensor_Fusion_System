import React, { useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiAlertTriangle, FiChevronRight } from 'react-icons/fi'
import { useNavigate } from 'react-router-dom'
import useStore from '../../store/store'

const AnomalyList = () => {
  const { anomalies, fetchAnomalies } = useStore()
  const navigate = useNavigate()

  useEffect(() => {
    fetchAnomalies()
  }, [])

  const getSeverity = (confidence) => {
    if (confidence > 0.9) return { color: 'text-red-400', bg: 'bg-red-500/20', border: 'border-red-500/30' }
    if (confidence > 0.7) return { color: 'text-yellow-400', bg: 'bg-yellow-500/20', border: 'border-yellow-500/30' }
    return { color: 'text-white/40', bg: 'bg-white/5', border: 'border-white/10' }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Anomalies</h1>
          <p className="text-sm text-white/30 mt-1">Detected suspicious activities</p>
        </div>
        <span className="px-3 py-1 bg-white/10 text-white/60 text-sm rounded-full">
          {anomalies.length}
        </span>
      </div>

      {/* List */}
      <div className="space-y-2">
        {anomalies.length === 0 ? (
          <div className="bg-[#0d0d0d] rounded-xl p-12 text-center border border-white/5">
            <FiAlertTriangle className="w-12 h-12 text-white/10 mx-auto mb-3" />
            <p className="text-white/40">No anomalies detected</p>
            <p className="text-white/20 text-sm">System is monitoring</p>
          </div>
        ) : (
          anomalies.slice(0, 20).map((anomaly, index) => {
            const severity = getSeverity(anomaly.confidence)
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
                onClick={() => navigate(`/anomalies/${anomaly.id || anomaly.anomaly_id}`)}
                className={`bg-[#0d0d0d] rounded-xl p-4 border-l-4 ${severity.border} border-white/5 hover:border-white/20 transition cursor-pointer group`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${severity.bg} ${severity.color}`}>
                        {anomaly.type || 'Suspicious'}
                      </span>
                      <span className="text-xs text-white/30">
                        {anomaly.timestamp ? new Date(anomaly.timestamp).toLocaleString() : 'Just now'}
                      </span>
                    </div>
                    <p className="text-white/60 text-sm truncate group-hover:text-white transition">
                      {anomaly.description || 'No description'}
                    </p>
                  </div>
                  <div className="flex items-center space-x-3 ml-4">
                    <span className="text-sm font-semibold text-white/60 group-hover:text-white transition">
                      {(anomaly.confidence * 100 || 0).toFixed(0)}%
                    </span>
                    <FiChevronRight className="text-white/20 group-hover:text-white/60 transition" size={16} />
                  </div>
                </div>
              </motion.div>
            )
          })
        )}
      </div>
    </div>
  )
}

export default AnomalyList