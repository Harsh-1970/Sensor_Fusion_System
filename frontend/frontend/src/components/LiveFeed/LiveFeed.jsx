import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { FiPlay, FiPause, FiCamera, FiMic } from 'react-icons/fi'
import useStore from '../../store/store'
import VideoFeed from './VideoFeed'
import AudioVisualizer from './AudioVisualizer'
import FusionStatus from './FusionStatus'

const LiveFeed = () => {
  const { systemStatus, startSystem, stopSystem } = useStore()
  const [isVideoOn, setIsVideoOn] = useState(true)
  const [isAudioOn, setIsAudioOn] = useState(true)

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-6"
      >
        <div>
          <h1 className="text-2xl font-bold text-white">Live Feed</h1>
          <p className="text-sm text-cyan-400/50 mt-0.5">Real-time monitoring</p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setIsVideoOn(!isVideoOn)}
            className={`p-2 rounded-lg transition ${
              isVideoOn ? 'bg-cyan-500/20 text-cyan-400' : 'bg-white/5 text-white/30'
            }`}
            title={isVideoOn ? 'Video On' : 'Video Off'}
          >
            <FiCamera size={16} />
          </button>
          <button
            onClick={() => setIsAudioOn(!isAudioOn)}
            className={`p-2 rounded-lg transition ${
              isAudioOn ? 'bg-cyan-500/20 text-cyan-400' : 'bg-white/5 text-white/30'
            }`}
            title={isAudioOn ? 'Audio On' : 'Audio Off'}
          >
            <FiMic size={16} />
          </button>
          <button
            onClick={systemStatus ? stopSystem : startSystem}
            className={`px-4 py-2 rounded-lg flex items-center space-x-2 text-sm font-medium transition ${
              systemStatus 
                ? 'bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30' 
                : 'bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30'
            }`}
          >
            {systemStatus ? <FiPause size={14} /> : <FiPlay size={14} />}
            <span>{systemStatus ? 'Stop' : 'Start'}</span>
          </button>
        </div>
      </motion.div>

      {/* Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <VideoFeed isActive={systemStatus && isVideoOn} />
        </div>
        <div className="space-y-4">
          <AudioVisualizer isActive={systemStatus && isAudioOn} />
          <FusionStatus isActive={systemStatus} />
        </div>
      </div>
    </div>
  )
}

export default LiveFeed