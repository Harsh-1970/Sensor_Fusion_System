import React, { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { 
  FiHome, 
  FiCamera, 
  FiAlertTriangle, 
  FiVideo,
  FiSettings,
  FiActivity,
  FiChevronLeft,
  FiChevronRight,
  FiBarChart2,
  FiCpu,
  FiLogOut
} from 'react-icons/fi'
import { motion, AnimatePresence } from 'framer-motion'

const Sidebar = () => {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const location = useLocation()

  const navItems = [
    { path: '/', icon: FiHome, label: 'Dashboard' },
    { path: '/live', icon: FiCamera, label: 'Live Feed' },
    { path: '/anomalies', icon: FiAlertTriangle, label: 'Anomalies', badge: '3' },
    { path: '/clips', icon: FiVideo, label: 'Clips' },
    { path: '/analytics', icon: FiBarChart2, label: 'Analytics' },
    { path: '/system', icon: FiCpu, label: 'System' },
  ]

  const bottomItems = [
    { path: '/settings', icon: FiSettings, label: 'Settings' },
  ]

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed)
  }

  const isActive = (path) => location.pathname === path

  return (
    <motion.div
      initial={{ width: isCollapsed ? 72 : 240 }}
      animate={{ 
        width: isCollapsed ? 72 : 240,
        transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] }
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative h-screen bg-[#0d0d0d] border-r border-white/5 flex flex-col overflow-hidden"
    >
      {/* Subtle Glow */}
      <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />

      {/* Toggle Button */}
      <button
        onClick={toggleSidebar}
        className={`absolute -right-3 top-6 z-50 w-6 h-6 rounded-full bg-[#1a1a1a] border border-white/10 flex items-center justify-center hover:bg-[#2a2a2a] hover:border-white/20 transition-all duration-200 ${
          isHovered || !isCollapsed ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {isCollapsed ? (
          <FiChevronRight size={12} className="text-white/50" />
        ) : (
          <FiChevronLeft size={12} className="text-white/50" />
        )}
      </button>

      {/* Logo Section */}
      <div className="flex items-center px-4 py-5 border-b border-white/5">
        <div className="relative flex-shrink-0">
          <div className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center">
            <span className="text-2xl">🔍</span>
          </div>
        </div>
        
        <AnimatePresence>
          {!isCollapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="ml-3"
            >
              <h1 className="text-lg font-bold text-white tracking-tight">
                Sensor<span className="text-white/60">Fusion</span>
              </h1>
              <p className="text-[10px] text-white/20 tracking-wider uppercase">Surveillance</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        <div className="space-y-1">
          {navItems.map((item) => {
            const active = isActive(item.path)
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `
                  group relative flex items-center rounded-xl transition-all duration-200
                  ${isActive 
                    ? 'bg-white/10 text-white' 
                    : 'text-white/30 hover:text-white hover:bg-white/5'
                  }
                  ${isCollapsed ? 'justify-center px-0 py-2.5' : 'px-3.5 py-2.5'}
                `}
              >
                <div className="relative">
                  <item.icon 
                    size={20} 
                    className={`transition-all duration-200 ${
                      active ? 'text-white' : 'group-hover:text-white'
                    }`}
                  />
                  {item.badge && (
                    <span className="absolute -top-1 -right-2 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-red-500 rounded-full">
                      {item.badge}
                    </span>
                  )}
                </div>

                <AnimatePresence>
                  {!isCollapsed && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: 'auto' }}
                      exit={{ opacity: 0, width: 0 }}
                      className="ml-3.5 text-sm font-medium whitespace-nowrap"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>

                {/* Active Indicator */}
                {active && !isCollapsed && (
                  <motion.div
                    layoutId="activeIndicator"
                    className="absolute right-0 w-1 h-8 bg-white rounded-l-full"
                    initial={{ opacity: 0, scaleY: 0 }}
                    animate={{ opacity: 1, scaleY: 1 }}
                    transition={{ duration: 0.3 }}
                  />
                )}

                {/* Tooltip for collapsed state */}
                {isCollapsed && (
                  <div className="absolute left-full ml-4 px-3 py-1.5 bg-[#1a1a1a] text-white text-sm rounded-lg shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-200 whitespace-nowrap border border-white/5">
                    {item.label}
                    {item.badge && (
                      <span className="ml-2 text-xs text-red-400">({item.badge})</span>
                    )}
                  </div>
                )}
              </NavLink>
            )
          })}
        </div>

        {/* Divider */}
        <div className="relative my-4">
          <div className="w-full border-t border-white/5" />
        </div>

        {/* Bottom Items */}
        <div className="space-y-1">
          {bottomItems.map((item) => {
            const active = isActive(item.path)
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `
                  group flex items-center rounded-xl transition-all duration-200
                  ${isActive 
                    ? 'bg-white/10 text-white' 
                    : 'text-white/30 hover:text-white hover:bg-white/5'
                  }
                  ${isCollapsed ? 'justify-center px-0 py-2.5' : 'px-3.5 py-2.5'}
                `}
              >
                <item.icon 
                  size={20} 
                  className={`transition-all duration-200 ${
                    active ? 'text-white' : 'group-hover:text-white'
                  }`}
                />
                <AnimatePresence>
                  {!isCollapsed && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: 'auto' }}
                      exit={{ opacity: 0, width: 0 }}
                      className="ml-3.5 text-sm font-medium whitespace-nowrap"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>

                {/* Active Indicator for bottom items */}
                {active && !isCollapsed && (
                  <motion.div
                    layoutId="activeIndicator"
                    className="absolute right-0 w-1 h-8 bg-white rounded-l-full"
                    initial={{ opacity: 0, scaleY: 0 }}
                    animate={{ opacity: 1, scaleY: 1 }}
                    transition={{ duration: 0.3 }}
                  />
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>

      {/* User Profile Section */}
      <div className="border-t border-white/5 px-3 py-3.5">
        <div className={`flex items-center ${isCollapsed ? 'justify-center' : ''}`}>
          <div className="relative flex-shrink-0">
            <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white text-sm font-bold">
              JD
            </div>
          </div>
          
          <AnimatePresence>
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="ml-3 flex-1 min-w-0"
              >
                <p className="text-sm font-medium text-white truncate">John Doe</p>
                <p className="text-[10px] text-white/30 truncate">Administrator</p>
              </motion.div>
            )}
          </AnimatePresence>

          {!isCollapsed && (
            <button className="p-1.5 rounded-lg hover:bg-white/5 transition-colors duration-200">
              <FiLogOut size={16} className="text-white/30 hover:text-white/60 transition-colors" />
            </button>
          )}
        </div>
      </div>
    </motion.div>
  )
}

export default Sidebar