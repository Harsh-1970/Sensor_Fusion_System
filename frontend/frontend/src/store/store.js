import { create } from 'zustand'
import { api } from '../services/api'
import { websocketService } from '../services/websocket'

const useStore = create((set, get) => ({
  // State
  systemStatus: false,
  metrics: {
    totalEvents: 0,
    anomaliesDetected: 0,
    falsePositives: 0,
    avgConfidence: 0,
    fps: 0,
    processingTime: 0
  },
  anomalies: [],
  clips: [],
  currentFrame: null,
  fusionState: null,
  isConnected: false,
  loading: false,
  error: null,

  // ========== INITIALIZATION ==========
  
  initializeWebSocket: () => {
    console.log('Initializing WebSocket...')
    websocketService.connect()
    websocketService.onMessage((data) => {
      console.log('WebSocket message received:', data.type)
      
      switch (data.type) {
        case 'frame':
          set({ currentFrame: data.data })
          break
        case 'anomaly':
          console.log('New anomaly detected:', data.data)
          set((state) => ({
            anomalies: [data.data, ...state.anomalies].slice(0, 100)
          }))
          break
        case 'metrics':
          set({ metrics: data.data })
          break
        case 'system_status':
          console.log('System status:', data.data)
          set({ systemStatus: data.data.running })
          break
        case 'connection_status':
          console.log('Connection status:', data.data)
          set({ isConnected: data.data.status === 'connected' })
          break
        default:
          console.log('Unknown message type:', data.type)
      }
    })
  },

  // ========== SYSTEM CONTROL ==========
  
  startSystem: async () => {
    try {
      set({ loading: true, error: null })
      console.log('Starting system...')
      const response = await api.start()
      console.log('Start response:', response)
      set({ systemStatus: true })
      // Send start command via WebSocket
      websocketService.sendCommand('start')
      return true
    } catch (error) {
      console.error('Failed to start system:', error)
      set({ error: error.message || 'Failed to start system' })
      return false
    } finally {
      set({ loading: false })
    }
  },

  stopSystem: async () => {
    try {
      set({ loading: true, error: null })
      console.log('Stopping system...')
      const response = await api.stop()
      console.log('Stop response:', response)
      set({ systemStatus: false })
      // Send stop command via WebSocket
      websocketService.sendCommand('stop')
      return true
    } catch (error) {
      console.error('Failed to stop system:', error)
      set({ error: error.message || 'Failed to stop system' })
      return false
    } finally {
      set({ loading: false })
    }
  },

  resetSystem: async () => {
    try {
      set({ loading: true, error: null })
      await api.reset()
      set({ 
        systemStatus: false,
        anomalies: [],
        metrics: {
          totalEvents: 0,
          anomaliesDetected: 0,
          falsePositives: 0,
          avgConfidence: 0,
          fps: 0,
          processingTime: 0
        }
      })
      return true
    } catch (error) {
      console.error('Failed to reset system:', error)
      set({ error: error.message || 'Failed to reset system' })
      return false
    } finally {
      set({ loading: false })
    }
  },

  // ========== ANOMALIES ==========
  
  fetchAnomalies: async () => {
    try {
      set({ loading: true, error: null })
      const data = await api.getAnomalies()
      set({ anomalies: data })
    } catch (error) {
      console.error('Failed to fetch anomalies:', error)
      set({ error: error.message || 'Failed to fetch anomalies' })
    } finally {
      set({ loading: false })
    }
  },

  fetchAnomalyDetails: async (id) => {
    try {
      set({ loading: true, error: null })
      const data = await api.getAnomaly(id)
      return data
    } catch (error) {
      console.error('Failed to fetch anomaly details:', error)
      set({ error: error.message || 'Failed to fetch anomaly details' })
      return null
    } finally {
      set({ loading: false })
    }
  },

  updateAnomalyStatus: async (id, status, notes) => {
    try {
      set({ loading: true, error: null })
      const response = await api.updateAnomalyStatus(id, status, notes)
      // Update local state
      set((state) => ({
        anomalies: state.anomalies.map(a => 
          a.id === id ? { ...a, status, notes } : a
        )
      }))
      return response
    } catch (error) {
      console.error('Failed to update anomaly status:', error)
      set({ error: error.message || 'Failed to update anomaly status' })
      return null
    } finally {
      set({ loading: false })
    }
  },

  clearAnomalies: async () => {
    try {
      set({ loading: true, error: null })
      await api.clearAnomalies()
      set({ anomalies: [] })
    } catch (error) {
      console.error('Failed to clear anomalies:', error)
      set({ error: error.message || 'Failed to clear anomalies' })
    } finally {
      set({ loading: false })
    }
  },

  // ========== CLIPS ==========
  
  fetchClips: async () => {
    try {
      set({ loading: true, error: null })
      const data = await api.getClips()
      set({ clips: data })
    } catch (error) {
      console.error('Failed to fetch clips:', error)
      set({ error: error.message || 'Failed to fetch clips' })
    } finally {
      set({ loading: false })
    }
  },

  fetchClip: async (id) => {
    try {
      set({ loading: true, error: null })
      const data = await api.getClip(id)
      return data
    } catch (error) {
      console.error('Failed to fetch clip:', error)
      set({ error: error.message || 'Failed to fetch clip' })
      return null
    } finally {
      set({ loading: false })
    }
  },

  // ========== METRICS ==========
  
  fetchMetrics: async () => {
    try {
      const data = await api.getMetrics()
      set({ metrics: data })
    } catch (error) {
      console.error('Failed to fetch metrics:', error)
    }
  },

  // ========== SETTINGS ==========
  
  fetchSettings: async () => {
    try {
      set({ loading: true, error: null })
      const data = await api.getSettings()
      return data
    } catch (error) {
      console.error('Failed to fetch settings:', error)
      set({ error: error.message || 'Failed to fetch settings' })
      return null
    } finally {
      set({ loading: false })
    }
  },

  updateSettings: async (settings) => {
    try {
      set({ loading: true, error: null })
      const response = await api.updateSettings(settings)
      return response
    } catch (error) {
      console.error('Failed to update settings:', error)
      set({ error: error.message || 'Failed to update settings' })
      return null
    } finally {
      set({ loading: false })
    }
  },

  // ========== WEBSOCKET ==========
  
  reconnectWebSocket: () => {
    websocketService.forceReconnect()
  },

  getWebSocketStatus: () => {
    return websocketService.getStatus()
  },

  // ========== UTILITY ==========
  
  clearError: () => set({ error: null }),

  resetState: () => {
    set({
      systemStatus: false,
      metrics: {
        totalEvents: 0,
        anomaliesDetected: 0,
        falsePositives: 0,
        avgConfidence: 0,
        fps: 0,
        processingTime: 0
      },
      anomalies: [],
      clips: [],
      currentFrame: null,
      fusionState: null,
      isConnected: false,
      loading: false,
      error: null
    })
  }
}))

export default useStore