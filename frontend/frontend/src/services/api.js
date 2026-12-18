import axios from 'axios'

// API Configuration - Use relative URL for Vite proxy
const API_URL = import.meta.env.VITE_API_URL || ''  // Empty = relative URL for proxy
const API_TIMEOUT = 30000 // 30 seconds

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_URL,
  timeout: API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  // withCredentials: false, // Not needed with proxy
})

// Request interceptor - Add auth token if needed
apiClient.interceptors.request.use(
  (config) => {
    // You can add auth token here if needed
    // const token = localStorage.getItem('token')
    // if (token) {
    //   config.headers.Authorization = `Bearer ${token}`
    // }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor - Handle errors globally
apiClient.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    // Handle specific error cases
    if (error.code === 'ECONNABORTED') {
      console.error('Request timeout:', error.message)
    } else if (error.response) {
      // Server responded with error status
      const status = error.response.status
      const message = error.response.data?.detail || error.response.data?.message || 'Server error'
      
      if (status === 401) {
        console.error('Unauthorized - Please login')
      } else if (status === 403) {
        console.error('Forbidden - Insufficient permissions')
      } else if (status === 404) {
        console.error('Resource not found')
      } else if (status === 500) {
        console.error('Server error:', message)
      }
    } else if (error.request) {
      // Request made but no response
      console.error('No response from server. Is the backend running?')
    } else {
      // Something else happened
      console.error('Request error:', error.message)
    }
    
    return Promise.reject(error)
  }
)

// API Service
export const api = {
  // ========== SYSTEM CONTROL ==========
  
  /**
   * Start the system
   */
  start: async () => {
    try {
      const response = await apiClient.post('/api/start')
      return response.data
    } catch (error) {
      console.error('Failed to start system:', error)
      throw error
    }
  },
  
  /**
   * Stop the system
   */
  stop: async () => {
    try {
      const response = await apiClient.post('/api/stop')
      return response.data
    } catch (error) {
      console.error('Failed to stop system:', error)
      throw error
    }
  },
  
  /**
   * Reset the system
   */
  reset: async () => {
    try {
      const response = await apiClient.post('/api/reset')
      return response.data
    } catch (error) {
      console.error('Failed to reset system:', error)
      throw error
    }
  },
  
  /**
   * Get system status
   */
  getStatus: async () => {
    try {
      const response = await apiClient.get('/api/status')
      return response.data
    } catch (error) {
      console.error('Failed to get status:', error)
      throw error
    }
  },
  
  // ========== ANOMALIES ==========
  
  /**
   * Get anomalies list
   */
  getAnomalies: async (limit = 50, offset = 0) => {
    try {
      const response = await apiClient.get(`/api/anomalies?limit=${limit}&offset=${offset}`)
      return response.data.data || []
    } catch (error) {
      console.error('Failed to fetch anomalies:', error)
      throw error
    }
  },
  
  /**
   * Get specific anomaly by ID
   */
  getAnomaly: async (id) => {
    try {
      const response = await apiClient.get(`/api/anomalies/${id}`)
      return response.data
    } catch (error) {
      console.error(`Failed to fetch anomaly ${id}:`, error)
      throw error
    }
  },
  
  /**
   * Update anomaly status
   */
  updateAnomalyStatus: async (id, status, notes) => {
    try {
      const response = await apiClient.put(`/api/anomalies/${id}/status`, { status, notes })
      return response.data
    } catch (error) {
      console.error(`Failed to update anomaly ${id}:`, error)
      throw error
    }
  },
  
  /**
   * Get anomaly statistics
   */
  getAnomalyStatistics: async () => {
    try {
      const response = await apiClient.get('/api/anomalies/statistics')
      return response.data
    } catch (error) {
      console.error('Failed to fetch anomaly statistics:', error)
      throw error
    }
  },
  
  /**
   * Clear all anomalies
   */
  clearAnomalies: async () => {
    try {
      const response = await apiClient.post('/api/clear-anomalies')
      return response.data
    } catch (error) {
      console.error('Failed to clear anomalies:', error)
      throw error
    }
  },
  
  // ========== CLIPS ==========
  
  /**
   * Get clips list
   */
  getClips: async (limit = 50, offset = 0) => {
    try {
      const response = await apiClient.get(`/api/clips?limit=${limit}&offset=${offset}`)
      return response.data.data || []
    } catch (error) {
      console.error('Failed to fetch clips:', error)
      throw error
    }
  },
  
  /**
   * Get specific clip by ID
   */
  getClip: async (id) => {
    try {
      const response = await apiClient.get(`/api/clips/${id}`, {
        responseType: 'blob' // For video files
      })
      return response.data
    } catch (error) {
      console.error(`Failed to fetch clip ${id}:`, error)
      throw error
    }
  },
  
  /**
   * Get clip thumbnail
   */
  getClipThumbnail: async (id) => {
    try {
      const response = await apiClient.get(`/api/clips/${id}/thumbnail`, {
        responseType: 'blob'
      })
      return response.data
    } catch (error) {
      console.error(`Failed to fetch clip thumbnail ${id}:`, error)
      throw error
    }
  },
  
  // ========== METRICS ==========
  
  /**
   * Get system metrics
   */
  getMetrics: async () => {
    try {
      const response = await apiClient.get('/api/metrics')
      return response.data
    } catch (error) {
      console.error('Failed to fetch metrics:', error)
      throw error
    }
  },
  
  // ========== SETTINGS ==========
  
  /**
   * Get system settings
   */
  getSettings: async () => {
    try {
      const response = await apiClient.get('/api/settings')
      return response.data
    } catch (error) {
      console.error('Failed to fetch settings:', error)
      throw error
    }
  },
  
  /**
   * Update system settings
   */
  updateSettings: async (settings) => {
    try {
      const response = await apiClient.post('/api/settings', settings)
      return response.data
    } catch (error) {
      console.error('Failed to update settings:', error)
      throw error
    }
  },
  
  // ========== PERFORMANCE ==========
  
  /**
   * Get system performance
   */
  getPerformance: async () => {
    try {
      const response = await apiClient.get('/api/performance')
      return response.data
    } catch (error) {
      console.error('Failed to fetch performance:', error)
      throw error
    }
  },
  
  // ========== DATABASE ==========
  
  /**
   * Get database statistics
   */
  getDatabaseStats: async () => {
    try {
      const response = await apiClient.get('/api/database/stats')
      return response.data
    } catch (error) {
      console.error('Failed to fetch database stats:', error)
      throw error
    }
  },
  
  // ========== FUSION ==========
  
  /**
   * Get fusion trajectory
   */
  getTrajectory: async (n = 100) => {
    try {
      const response = await apiClient.get(`/api/fusion/trajectory?n=${n}`)
      return response.data
    } catch (error) {
      console.error('Failed to fetch trajectory:', error)
      throw error
    }
  },
}

// Export axios instance for custom requests
export default apiClient