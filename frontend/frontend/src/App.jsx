import React, { useEffect, useState } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import Sidebar from './components/Layout/Sidebar'
import Header from './components/Layout/Header'
import Dashboard from './components/Dashboard/Dashboard'
import LiveFeed from './components/LiveFeed/LiveFeed'
import AnomalyList from './components/Anomalies/AnomalyList'
import AnomalyDetails from './components/Anomalies/AnomalyDetails'
import ClipManager from './components/Clips/ClipManager'
import ClipPlayer from './components/Clips/ClipPlayer'
import SettingsPanel from './components/Controls/SettingsPanel'
import SystemHealth from './components/System/SystemHealth'
import useStore from './store/store'

// Configure React Query with better defaults
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30000,
    },
  },
})

// Route transition variants
const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 }
}

const pageTransition = {
  type: 'tween',
  ease: 'anticipate',
  duration: 0.4
}

function App() {
  const { initializeWebSocket, systemStatus, fetchAnomalies, fetchClips } = useStore()
  const location = useLocation()
  const [isOnline, setIsOnline] = useState(navigator.onLine)

  // Initialize WebSocket connection
  useEffect(() => {
    initializeWebSocket()
    
    // Initial data fetch
    fetchAnomalies()
    fetchClips()
    
    // Auto-refresh data every 30 seconds
    const interval = setInterval(() => {
      if (systemStatus) {
        fetchAnomalies()
        fetchClips()
      }
    }, 30000)

    return () => clearInterval(interval)
  }, [])

  // Handle online/offline status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // Get page title based on route
  const getPageTitle = () => {
    const path = location.pathname
    if (path === '/') return 'Dashboard'
    if (path === '/live') return 'Live Feed'
    if (path === '/anomalies') return 'Anomalies'
    if (path.startsWith('/anomalies/')) return 'Anomaly Details'
    if (path === '/clips') return 'Clips'
    if (path.startsWith('/clips/')) return 'Clip Player'
    if (path === '/settings') return 'Settings'
    if (path === '/system') return 'System Health'
    return 'Sensor Fusion'
  }

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex h-screen bg-dark-900 text-white">
        {/* Toast Notifications */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#14141f',
              color: '#fff',
              border: '1px solid #2a2a3e',
              borderRadius: '12px',
              padding: '16px',
              boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
            },
            success: {
              iconTheme: {
                primary: '#22c55e',
                secondary: '#fff',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />

        {/* Sidebar */}
        <Sidebar />

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <Header 
            title={getPageTitle()} 
            isOnline={isOnline}
            systemStatus={systemStatus}
          />

          {/* Page Content with Animation */}
          <main className="flex-1 overflow-y-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial="initial"
                animate="animate"
                exit="exit"
                variants={pageVariants}
                transition={pageTransition}
                className="h-full"
              >
                <Routes location={location} key={location.pathname}>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/live" element={<LiveFeed />} />
                  <Route path="/anomalies" element={<AnomalyList />} />
                  <Route path="/anomalies/:id" element={<AnomalyDetails />} />
                  <Route path="/clips" element={<ClipManager />} />
                  <Route path="/clips/:id" element={<ClipPlayer />} />
                  <Route path="/settings" element={<SettingsPanel />} />
                  <Route path="/system" element={<SystemHealth />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </QueryClientProvider>
  )
}

export default App