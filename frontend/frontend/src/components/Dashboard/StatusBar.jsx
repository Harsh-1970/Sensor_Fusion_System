import React from 'react'
import { FiActivity, FiClock, FiCpu, FiAlertTriangle } from 'react-icons/fi'
import useStore from '../../store/store'

const StatusBar = () => {
  const { systemStatus, metrics } = useStore()

  const statusItems = [
    {
      label: 'Status',
      value: systemStatus ? 'Running' : 'Stopped',
      icon: FiActivity,
    },
    {
      label: 'FPS',
      value: metrics?.fps || 0,
      icon: FiClock,
    },
    {
      label: 'Processing',
      value: `${metrics?.processingTime?.toFixed(1) || 0}ms`,
      icon: FiCpu,
    },
    {
      label: 'Anomalies',
      value: metrics?.anomaliesDetected || 0,
      icon: FiAlertTriangle,
    }
  ]

  return (
    <div className="bg-[#0d0d0d] rounded-xl p-4 border border-white/5">
      <h3 className="text-white font-medium text-sm mb-3">System Status</h3>
      <div className="space-y-2.5">
        {statusItems.map((item, index) => (
          <div key={index} className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <item.icon className="w-3.5 h-3.5 text-white/30" />
              <span className="text-xs text-white/30">{item.label}</span>
            </div>
            <span className="text-sm font-medium text-white/60">
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default StatusBar