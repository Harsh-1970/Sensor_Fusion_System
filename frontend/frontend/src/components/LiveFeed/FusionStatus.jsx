import React from 'react'
import { FiActivity, FiCamera, FiMic, FiCpu } from 'react-icons/fi'

const FusionStatus = ({ isActive }) => {
  const statusItems = [
    {
      label: 'Kalman Filter',
      icon: FiActivity,
      status: isActive ? 'Active' : 'Inactive',
      active: isActive
    },
    {
      label: 'Visual Feed',
      icon: FiCamera,
      status: isActive ? 'Connected' : 'Paused',
      active: isActive
    },
    {
      label: 'Audio Feed',
      icon: FiMic,
      status: isActive ? 'Connected' : 'Paused',
      active: isActive
    },
    {
      label: 'Confidence',
      icon: FiCpu,
      status: '92%',
      active: true
    }
  ]

  return (
    <div className="bg-[#0d0d0d] rounded-xl p-3 border border-white/5">
      <h3 className="text-white/40 text-sm font-medium mb-2.5">Fusion Status</h3>
      <div className="space-y-2">
        {statusItems.map((item, index) => (
          <div key={index} className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <item.icon className="w-3.5 h-3.5 text-white/30" />
              <span className="text-xs text-white/30">{item.label}</span>
            </div>
            <span className={`text-xs font-medium ${item.active ? 'text-white/60' : 'text-white/20'}`}>
              {item.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default FusionStatus