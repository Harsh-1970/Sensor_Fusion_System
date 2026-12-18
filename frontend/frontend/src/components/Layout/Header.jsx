import React, { useState, useEffect } from 'react'
import { FiBell, FiMaximize, FiMinimize, FiWifi, FiWifiOff } from 'react-icons/fi'
import { motion } from 'framer-motion'

const Header = ({ title, isOnline, systemStatus }) => {
  const [isFullscreen, setIsFullscreen] = useState(false)

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen()
      setIsFullscreen(true)
    } else {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }

  return (
    <motion.header 
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-dark-800/50 backdrop-blur-sm border-b border-dark-600/50 px-4 py-3 flex-shrink-0"
    >
      <div className="flex items-center justify-between">
        {/* Left Section */}
        <div className="flex items-center space-x-3">
          <h2 className="text-lg font-semibold text-white">{title || 'Dashboard'}</h2>
          
          {/* Status Indicators */}
          <div className="flex items-center space-x-2">
            <div className={`flex items-center space-x-1.5 px-2 py-0.5 rounded-full text-[10px] ${
              systemStatus ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${systemStatus ? 'bg-green-400' : 'bg-red-400'}`} />
              <span>{systemStatus ? 'Running' : 'Stopped'}</span>
            </div>
            
            <div className={`flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] ${
              isOnline ? 'bg-blue-500/20 text-blue-400' : 'bg-yellow-500/20 text-yellow-400'
            }`}>
              {isOnline ? <FiWifi size={10} /> : <FiWifiOff size={10} />}
              <span>{isOnline ? 'Online' : 'Offline'}</span>
            </div>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center space-x-2">
          {/* Notifications */}
          <button className="relative p-1.5 rounded-lg hover:bg-dark-700/50 transition">
            <FiBell size={16} className="text-gray-400 hover:text-white transition" />
            <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
          </button>

          {/* Fullscreen Toggle */}
          <button 
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg hover:bg-dark-700/50 transition"
          >
            {isFullscreen ? (
              <FiMinimize size={16} className="text-gray-400 hover:text-white transition" />
            ) : (
              <FiMaximize size={16} className="text-gray-400 hover:text-white transition" />
            )}
          </button>

          {/* User Avatar */}
          <div className="flex items-center space-x-2">
            <div className="relative">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                SF
              </div>
              <div className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border-2 border-dark-800 ${
                systemStatus ? 'bg-green-400' : 'bg-red-400'
              }`} />
            </div>
          </div>
        </div>
      </div>
    </motion.header>
  )
}

export default Header