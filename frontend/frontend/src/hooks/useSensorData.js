/**
 * Custom hook for sensor data management
 */

import { useState, useEffect, useCallback } from 'react'
import { api } from '../services/api'
import { websocketService } from '../services/websocket'
import { WS_EVENTS, REFRESH_INTERVALS } from '../utils/constants'

export const useSensorData = () => {
  const [anomalies, setAnomalies] = useState([])
  const [metrics, setMetrics] = useState({
    totalEvents: 0,
    anomaliesDetected: 0,
    falsePositives: 0,
    avgConfidence: 0,
    fps: 0,
    processingTime: 0,
  })
  const [systemStatus, setSystemStatus] = useState(false)
  const [currentFrame, setCurrentFrame] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [fusionState, setFusionState] = useState(null)

  // Fetch anomalies
  const fetchAnomalies = useCallback(async () => {
    try {
      setLoading(true)
      const data = await api.getAnomalies()
      setAnomalies(data)
      setError(null)
    } catch (err) {
      setError('Failed to fetch anomalies')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  // Fetch metrics
  const fetchMetrics = useCallback(async () => {
    try {
      const data = await api.getMetrics()
      setMetrics(data)
    } catch (err) {
      console.error('Failed to fetch metrics:', err)
    }
  }, [])

  // Fetch system status
  const fetchStatus = useCallback(async () => {
    try {
      const data = await api.getStatus()
      setSystemStatus(data.running)
    } catch (err) {
      console.error('Failed to fetch status:', err)
    }
  }, [])

  // Start system
  const startSystem = useCallback(async () => {
    try {
      await api.start()
      setSystemStatus(true)
      return true
    } catch (err) {
      console.error('Failed to start system:', err)
      return false
    }
  }, [])

  // Stop system
  const stopSystem = useCallback(async () => {
    try {
      await api.stop()
      setSystemStatus(false)
      return true
    } catch (err) {
      console.error('Failed to stop system:', err)
      return false
    }
  }, [])

  // Reset system
  const resetSystem = useCallback(async () => {
    try {
      await api.reset()
      setAnomalies([])
      setMetrics({
        totalEvents: 0,
        anomaliesDetected: 0,
        falsePositives: 0,
        avgConfidence: 0,
        fps: 0,
        processingTime: 0,
      })
      return true
    } catch (err) {
      console.error('Failed to reset system:', err)
      return false
    }
  }, [])

  // Setup WebSocket listeners
  useEffect(() => {
    const onFrame = (data) => {
      setCurrentFrame(data)
    }

    const onAnomaly = (data) => {
      setAnomalies(prev => [data, ...prev])
    }

    const onMetrics = (data) => {
      setMetrics(data)
    }

    const onSystemStatus = (data) => {
      setSystemStatus(data.running)
    }

    // Subscribe to WebSocket events
    websocketService.onMessage((message) => {
      switch (message.type) {
        case WS_EVENTS.FRAME:
          onFrame(message.data)
          break
        case WS_EVENTS.ANOMALY:
          onAnomaly(message.data)
          break
        case WS_EVENTS.METRICS:
          onMetrics(message.data)
          break
        case WS_EVENTS.SYSTEM_STATUS:
          onSystemStatus(message.data)
          break
        default:
          break
      }
    })

    // Initial data fetch
    fetchAnomalies()
    fetchMetrics()
    fetchStatus()

    // Auto-refresh intervals
    const metricInterval = setInterval(fetchMetrics, REFRESH_INTERVALS.METRICS)
    const anomalyInterval = setInterval(fetchAnomalies, REFRESH_INTERVALS.ANOMALIES)

    return () => {
      clearInterval(metricInterval)
      clearInterval(anomalyInterval)
    }
  }, [fetchAnomalies, fetchMetrics, fetchStatus])

  return {
    anomalies,
    metrics,
    systemStatus,
    currentFrame,
    loading,
    error,
    fusionState,
    fetchAnomalies,
    fetchMetrics,
    fetchStatus,
    startSystem,
    stopSystem,
    resetSystem,
  }
}

export default useSensorData