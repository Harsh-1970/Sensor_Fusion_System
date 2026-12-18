import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  FiArrowLeft, 
  FiPlay, 
  FiPause, 
  FiVolume2, 
  FiVolumeX,
  FiMaximize,
  FiClock,
  FiAlertCircle,
  FiRefreshCw
} from 'react-icons/fi'
import ReactPlayer from 'react-player'
import { format } from 'date-fns'
import useStore from '../../store/store'
import { api } from '../../services/api'

const ClipPlayer = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { clips } = useStore()
  
  const [playing, setPlaying] = useState(true)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(0.8)
  const [played, setPlayed] = useState(0)
  const [duration, setDuration] = useState(0)
  const [clip, setClip] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    const fetchClip = async () => {
      try {
        setLoading(true)
        setError(null)
        
        // First check in store
        let found = clips.find(c => c.clip_id === id || c.id === id)
        
        if (found) {
          setClip(found)
        } else {
          // Try to fetch from API
          const response = await api.getClips()
          found = response.find(c => c.clip_id === id || c.id === id)
          if (found) {
            setClip(found)
          } else {
            setError('Clip not found')
          }
        }
      } catch (err) {
        console.error('Failed to fetch clip:', err)
        setError('Failed to load clip')
      } finally {
        setLoading(false)
      }
    }

    fetchClip()
  }, [id, clips, retryCount])

  const handlePlayPause = () => setPlaying(!playing)
  const handleMute = () => setMuted(!muted)
  const handleProgress = (state) => setPlayed(state.played)
  const handleDuration = (duration) => setDuration(duration)
  const handleRetry = () => setRetryCount(prev => prev + 1)

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return '0:00'
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-white/40 text-sm">Loading clip...</p>
        </div>
      </div>
    )
  }

  if (error || !clip) {
    return (
      <div className="p-6 max-w-4xl mx-auto text-center">
        <FiAlertCircle className="w-12 h-12 text-yellow-500/40 mx-auto mb-3" />
        <p className="text-white/40">{error || 'Clip not found'}</p>
        <p className="text-white/20 text-sm mt-1">Clip ID: {id}</p>
        <div className="flex items-center justify-center space-x-3 mt-4">
          <button
            onClick={handleRetry}
            className="px-4 py-2 bg-white/10 rounded-lg text-white hover:bg-white/20 transition flex items-center space-x-2"
          >
            <FiRefreshCw size={16} />
            <span>Retry</span>
          </button>
          <button
            onClick={() => navigate('/clips')}
            className="px-4 py-2 bg-white/5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition"
          >
            Back to Clips
          </button>
        </div>
      </div>
    )
  }

  const videoUrl = `http://localhost:8000/api/clips/${clip.clip_id}`

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => navigate('/clips')}
        className="flex items-center space-x-2 text-white/40 hover:text-white transition mb-4 group"
      >
        <FiArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
        <span className="text-sm">Back to Clips</span>
      </button>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        {/* Video Player */}
        <div className="bg-[#0d0d0d] rounded-xl overflow-hidden border border-white/5">
          <div className="relative aspect-video bg-[#1a1a1a]">
            <ReactPlayer
              url={videoUrl}
              playing={playing}
              muted={muted}
              volume={volume}
              onProgress={handleProgress}
              onDuration={handleDuration}
              width="100%"
              height="100%"
              controls={false}
              config={{
                file: {
                  attributes: {
                    controlsList: 'nodownload',
                  },
                },
              }}
              onError={(e) => {
                console.error('Video playback error:', e)
                setError('Video playback error')
              }}
            />
            
            {/* Center Play Button */}
            {!playing && (
              <button
                onClick={handlePlayPause}
                className="absolute inset-0 flex items-center justify-center group"
              >
                <div className="w-14 h-14 rounded-full bg-cyan-500/80 flex items-center justify-center hover:bg-cyan-500 transition transform group-hover:scale-105">
                  <FiPlay size={24} className="text-white ml-0.5" />
                </div>
              </button>
            )}

            {/* Video unavailable overlay */}
            {error && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#0d0d0d]/90">
                <div className="text-center">
                  <FiAlertCircle className="w-10 h-10 text-red-400/40 mx-auto mb-3" />
                  <p className="text-white/40 text-sm">Video unavailable</p>
                  <button
                    onClick={handleRetry}
                    className="mt-3 px-3 py-1 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition text-sm"
                  >
                    Retry
                  </button>
                </div>
              </div>
            )}

            {/* Controls */}
            {!error && (
              <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-[#0d0d0d]/90 to-transparent">
                {/* Progress */}
                <div className="flex items-center space-x-3 mb-2">
                  <span className="text-xs text-white/30 font-mono">{formatTime(played * duration)}</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={played}
                    onChange={(e) => setPlayed(parseFloat(e.target.value))}
                    className="flex-1 h-1 bg-white/10 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cyan-400 [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:shadow-cyan-400/30"
                  />
                  <span className="text-xs text-white/30 font-mono">{formatTime(duration)}</span>
                </div>

                {/* Controls */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handlePlayPause}
                      className="p-2 rounded-lg hover:bg-white/5 transition"
                    >
                      {playing ? (
                        <FiPause size={18} className="text-white" />
                      ) : (
                        <FiPlay size={18} className="text-white" />
                      )}
                    </button>
                    
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={handleMute}
                        className="p-2 rounded-lg hover:bg-white/5 transition"
                      >
                        {muted ? (
                          <FiVolumeX size={16} className="text-white/40" />
                        ) : (
                          <FiVolume2 size={16} className="text-white/40" />
                        )}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={muted ? 0 : volume}
                        onChange={(e) => {
                          setVolume(parseFloat(e.target.value))
                          if (parseFloat(e.target.value) === 0) setMuted(true)
                          else setMuted(false)
                        }}
                        className="w-16 h-1 bg-white/10 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cyan-400"
                      />
                    </div>
                  </div>

                  <button 
                    onClick={() => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()}
                    className="p-2 rounded-lg hover:bg-white/5 transition"
                  >
                    <FiMaximize size={16} className="text-white/40 hover:text-white transition" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Clip Info */}
        <div className="bg-[#0d0d0d] rounded-xl p-4 border border-white/5">
          <div className="flex items-start justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-white font-medium">{clip.event_type || 'Clip'}</h2>
              <p className="text-xs text-white/30 mt-0.5">ID: {clip.clip_id}</p>
            </div>
            <div className="flex items-center space-x-3 text-xs text-white/30">
              <div className="flex items-center space-x-1">
                <FiClock size={14} />
                <span>{clip.created_at ? format(new Date(clip.created_at), 'MMM d, yyyy') : 'N/A'}</span>
              </div>
              {clip.duration && (
                <span>{Math.round(clip.duration)}s</span>
              )}
              {clip.confidence && (
                <span className={`font-medium ${
                  clip.confidence > 0.8 ? 'text-emerald-400' : 
                  clip.confidence > 0.6 ? 'text-amber-400' : 'text-cyan-400'
                }`}>
                  {(clip.confidence * 100).toFixed(0)}%
                </span>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default ClipPlayer