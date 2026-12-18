import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  FiArrowLeft, 
  FiAlertTriangle, 
  FiClock, 
  FiMapPin,
  FiCpu,
  FiActivity,
  FiPlay
} from 'react-icons/fi'
import { format } from 'date-fns'
import useStore from '../../store/store'

const AnomalyDetails = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [anomaly, setAnomaly] = useState(null)
  const [loading, setLoading] = useState(true)
  const { anomalies } = useStore()

  useEffect(() => {
    const found = anomalies.find(a => a.id === parseInt(id) || a.anomaly_id === id)
    if (found) {
      setAnomaly(found)
    }
    setLoading(false)
  }, [id, anomalies])

  const getSeverity = (confidence) => {
    if (confidence > 0.9) return { color: 'text-red-400', bg: 'bg-red-500/20', label: 'Critical' }
    if (confidence > 0.7) return { color: 'text-yellow-400', bg: 'bg-yellow-500/20', label: 'High' }
    return { color: 'text-gray-400', bg: 'bg-white/5', label: 'Low' }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
      </div>
    )
  }

  if (!anomaly) {
    return (
      <div className="p-6 text-center">
        <FiAlertTriangle className="w-12 h-12 text-white/20 mx-auto mb-3" />
        <p className="text-white/40">Anomaly not found</p>
        <button
          onClick={() => navigate('/anomalies')}
          className="mt-4 px-4 py-2 bg-white/5 rounded-lg text-white hover:bg-white/10 transition"
        >
          Back
        </button>
      </div>
    )
  }

  const severity = getSeverity(anomaly.confidence)

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => navigate('/anomalies')}
        className="flex items-center space-x-2 text-white/40 hover:text-white transition mb-6"
      >
        <FiArrowLeft size={18} />
        <span className="text-sm">Back</span>
      </button>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        {/* Header */}
        <div className="bg-[#0d0d0d] rounded-xl p-5 border border-white/5">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${severity.bg} ${severity.color}`}>
                  {severity.label}
                </span>
                <span className="text-xs text-white/30">
                  #{anomaly.anomaly_id || anomaly.id}
                </span>
              </div>
              <h1 className="text-xl font-bold text-white">{anomaly.type || 'Suspicious Activity'}</h1>
              <p className="text-white/40 text-sm mt-1">{anomaly.description}</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-white">{(anomaly.confidence * 100).toFixed(0)}%</p>
              <p className="text-xs text-white/30">Confidence</p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-[#0d0d0d] rounded-xl p-3 border border-white/5">
            <div className="flex items-center space-x-2">
              <FiClock className="text-white/40" size={14} />
              <div>
                <p className="text-[10px] text-white/30">Time</p>
                <p className="text-white text-xs">
                  {anomaly.timestamp ? format(new Date(anomaly.timestamp), 'MMM d, hh:mm a') : 'N/A'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-[#0d0d0d] rounded-xl p-3 border border-white/5">
            <div className="flex items-center space-x-2">
              <FiActivity className="text-white/40" size={14} />
              <div>
                <p className="text-[10px] text-white/30">Confidence</p>
                <p className="text-white text-xs">{(anomaly.confidence * 100).toFixed(1)}%</p>
              </div>
            </div>
          </div>

          <div className="bg-[#0d0d0d] rounded-xl p-3 border border-white/5">
            <div className="flex items-center space-x-2">
              <FiMapPin className="text-white/40" size={14} />
              <div>
                <p className="text-[10px] text-white/30">Location</p>
                <p className="text-white text-xs">{anomaly.location || 'Unknown'}</p>
              </div>
            </div>
          </div>

          <div className="bg-[#0d0d0d] rounded-xl p-3 border border-white/5">
            <div className="flex items-center space-x-2">
              <FiCpu className="text-white/40" size={14} />
              <div>
                <p className="text-[10px] text-white/30">Method</p>
                <p className="text-white text-xs">{anomaly.detection_method || 'ML'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Clip */}
        {anomaly.clip_id && (
          <div className="bg-[#0d0d0d] rounded-xl p-4 border border-white/5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-white font-medium text-sm">Clip Preview</h3>
              <span className="text-xs text-white/30">{anomaly.clip_id}</span>
            </div>
            <div className="aspect-video bg-[#1a1a1a] rounded-lg flex items-center justify-center">
              <button className="flex items-center space-x-2 px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition">
                <FiPlay size={14} />
                <span className="text-sm">Play Clip</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  )
}

export default AnomalyDetails