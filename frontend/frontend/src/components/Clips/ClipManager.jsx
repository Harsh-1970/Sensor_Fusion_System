import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { FiVideo, FiPlay, FiClock, FiRefreshCw, FiAlertCircle } from 'react-icons/fi'
import { useNavigate } from 'react-router-dom'
import useStore from '../../store/store'

const ClipManager = () => {
  const { clips, fetchClips, systemStatus } = useStore()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)

  const loadClips = async () => {
    try {
      setError(null)
      await fetchClips()
    } catch (err) {
      console.error('Failed to load clips:', err)
      setError('Failed to load clips')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    loadClips()
    
    // Auto-refresh every 10 seconds
    const interval = setInterval(() => {
      if (systemStatus) {
        fetchClips()
      }
    }, 10000)
    
    return () => clearInterval(interval)
  }, [])

  const handleRefresh = async () => {
    setRefreshing(true)
    await loadClips()
  }

  const formatDuration = (seconds) => {
    if (!seconds) return '0s'
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`
  }

  const getConfidenceColor = (confidence) => {
    if (confidence > 0.8) return 'text-emerald-400'
    if (confidence > 0.6) return 'text-amber-400'
    return 'text-cyan-400'
  }

  if (loading) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-white/40 text-sm">Loading clips...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Clips</h1>
          <p className="text-sm text-cyan-400/50 mt-1">Recorded suspicious activities</p>
        </div>
        <div className="flex items-center space-x-3">
          <span className="px-3 py-1 bg-cyan-500/20 text-cyan-400 text-sm rounded-full">
            {clips.length} Clips
          </span>
          {!systemStatus && (
            <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 text-sm rounded-full">
              System Stopped
            </span>
          )}
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className={`p-2 rounded-lg bg-white/5 text-white/40 hover:bg-white/10 transition ${
              refreshing ? 'animate-spin' : ''
            }`}
          >
            <FiRefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6">
          <div className="flex items-center space-x-3">
            <FiAlertCircle className="text-red-400" size={20} />
            <p className="text-red-400 text-sm">{error}</p>
            <button
              onClick={handleRefresh}
              className="ml-auto px-3 py-1 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition text-sm"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {clips.length === 0 ? (
          <div className="col-span-full bg-[#0d0d0d] rounded-xl p-12 text-center border border-white/5">
            <FiVideo className="w-12 h-12 text-white/10 mx-auto mb-3" />
            <p className="text-white/40">No clips yet</p>
            <p className="text-white/20 text-sm">
              {systemStatus 
                ? 'Clips will appear when anomalies are detected'
                : 'Start the system to begin monitoring'
              }
            </p>
            {!systemStatus && (
              <button
                onClick={() => navigate('/live')}
                className="mt-4 px-4 py-2 bg-cyan-500/20 text-cyan-400 rounded-lg hover:bg-cyan-500/30 transition text-sm"
              >
                Go to Live Feed
              </button>
            )}
          </div>
        ) : (
          clips.map((clip, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => navigate(`/clips/${clip.clip_id}`)}
              className="bg-[#0d0d0d] rounded-xl overflow-hidden border border-white/5 hover:border-white/20 transition cursor-pointer group"
            >
              {/* Thumbnail */}
              <div className="aspect-video bg-[#1a1a1a] flex items-center justify-center relative">
                {clip.thumbnail ? (
                  <img 
                    src={`http://localhost:8000/api/clips/${clip.clip_id}/thumbnail`}
                    alt="Clip thumbnail"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none'
                    }}
                  />
                ) : (
                  <FiVideo className="w-10 h-10 text-white/20 group-hover:text-white/40 transition" />
                )}
                <div className="absolute bottom-2 right-2 px-2 py-0.5 bg-[#0d0d0d]/80 rounded text-xs text-white/30">
                  {formatDuration(clip.duration)}
                </div>
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition bg-[#0d0d0d]/60">
                  <div className="w-12 h-12 rounded-full bg-cyan-500/80 flex items-center justify-center group-hover:bg-cyan-500 transition">
                    <FiPlay className="text-white ml-0.5" size={18} />
                  </div>
                </div>
              </div>

              {/* Info */}
              <div className="p-3">
                <h4 className="text-white text-sm font-medium truncate group-hover:text-white/80 transition">
                  {clip.event_type || clip.filename || `Clip ${clip.clip_id}`}
                </h4>
                <div className="flex items-center justify-between mt-1">
                  <div className="flex items-center space-x-1 text-xs text-white/30">
                    <FiClock size={12} />
                    <span>{clip.created_at ? new Date(clip.created_at).toLocaleDateString() : 'Just now'}</span>
                  </div>
                  {clip.confidence && (
                    <span className={`text-xs font-medium ${getConfidenceColor(clip.confidence)}`}>
                      {(clip.confidence * 100).toFixed(0)}%
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  )
}

export default ClipManager