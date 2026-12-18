import React, { useRef, useEffect, useState } from 'react'
import { FiCamera, FiAlertCircle } from 'react-icons/fi'
import useStore from '../../store/store'

const VideoFeed = ({ isActive }) => {
  const { currentFrame } = useStore()
  const videoRef = useRef(null)
  const [hasError, setHasError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (currentFrame && videoRef.current) {
      setHasError(false)
      setIsLoading(true)
      videoRef.current.src = `data:image/jpeg;base64,${currentFrame}`
      videoRef.current.onload = () => {
        setIsLoading(false)
      }
      videoRef.current.onerror = () => {
        setHasError(true)
        setIsLoading(false)
      }
    }
  }, [currentFrame])

  // Reset loading state when video becomes active
  useEffect(() => {
    if (isActive) {
      setIsLoading(true)
      setTimeout(() => setIsLoading(false), 1000)
    }
  }, [isActive])

  return (
    <div className="bg-[#0d0d0d] rounded-xl overflow-hidden border border-white/5 relative aspect-video">
      {/* Video Feed */}
      <img
        ref={videoRef}
        alt="Live Feed"
        className="w-full h-full object-cover transition-opacity duration-300"
        style={{ 
          backgroundColor: '#0d0d0d',
          opacity: isActive && !isLoading && !hasError ? 1 : 0.3
        }}
      />

      {/* Loading State */}
      {isActive && isLoading && !hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0d0d0d]/50">
          <div className="flex flex-col items-center space-y-3">
            <div className="w-8 h-8 border-2 border-white/20 border-t-white/60 rounded-full animate-spin" />
            <p className="text-white/30 text-xs">Loading feed...</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {hasError && isActive && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0d0d0d]/80">
          <div className="text-center">
            <FiAlertCircle className="w-10 h-10 text-yellow-500/40 mx-auto mb-3" />
            <p className="text-white/40 text-sm">Video feed error</p>
            <p className="text-white/20 text-xs mt-0.5">Reconnecting...</p>
          </div>
        </div>
      )}

      {/* Overlay when inactive */}
      {!isActive && !hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0d0d0d]/80 backdrop-blur-sm">
          <div className="text-center">
            <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-3">
              <FiCamera className="w-7 h-7 text-white/20" />
            </div>
            <p className="text-white/40 text-sm">Camera inactive</p>
            <p className="text-white/20 text-xs mt-0.5">Start system to begin</p>
          </div>
        </div>
      )}

      {/* Live indicator */}
      {isActive && !hasError && (
        <div className="absolute bottom-3 left-3 flex items-center space-x-2">
          <span className="flex items-center space-x-1.5 px-2 py-1 bg-white/20 rounded text-[10px] font-medium text-white/70 backdrop-blur-sm">
            <span className="w-1.5 h-1.5 bg-white/70 rounded-full animate-pulse" />
            <span>LIVE</span>
          </span>
          <span className="px-2 py-1 bg-white/5 rounded text-[10px] text-white/30 backdrop-blur-sm">
            Monitoring
          </span>
        </div>
      )}

      {/* Resolution indicator */}
      {isActive && !hasError && (
        <div className="absolute bottom-3 right-3">
          <span className="px-2 py-1 bg-white/5 rounded text-[9px] text-white/20 backdrop-blur-sm">
            640x480
          </span>
        </div>
      )}
    </div>
  )
}

export default VideoFeed