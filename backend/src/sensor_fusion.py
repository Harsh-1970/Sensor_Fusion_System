"""
Sensor Fusion Engine using Kalman Filter
"""

import numpy as np
from filterpy.kalman import KalmanFilter
from filterpy.common import Q_discrete_white_noise
import time
from collections import deque
import logging

logger = logging.getLogger(__name__)


class SensorFusionEngine:
    def __init__(self, state_dim=6, measurement_dim=4):
        """Initialize Kalman Filter for sensor fusion"""
        self.state_dim = state_dim
        self.measurement_dim = measurement_dim
        
        # Initialize Kalman Filter
        self.kf = KalmanFilter(dim_x=state_dim, dim_z=measurement_dim)
        
        # State transition matrix (constant velocity model)
        dt = 0.1
        self.kf.F = np.array([
            [1, 0, 0, dt, 0, 0],
            [0, 1, 0, 0, dt, 0],
            [0, 0, 1, 0, 0, dt],
            [0, 0, 0, 1, 0, 0],
            [0, 0, 0, 0, 1, 0],
            [0, 0, 0, 0, 0, 1]
        ])
        
        # Measurement matrix
        self.kf.H = np.array([
            [1, 0, 0, 0, 0, 0],
            [0, 1, 0, 0, 0, 0],
            [0, 0, 1, 0, 0, 0],
            [0, 0, 0, 0, 0, 0]
        ])
        
        # Process noise - Custom implementation for 6 dimensions
        # Q_discrete_white_noise only works for dim 2-4, so we build our own
        q_var = 0.01
        dt_sq = dt * dt
        dt_cu = dt_sq * dt
        dt_qu = dt_cu * dt
        
        # Position-velocity covariance matrix for each axis
        # For a constant velocity model with white noise acceleration
        q_pos = q_var * np.array([
            [dt_qu/4, dt_cu/2],
            [dt_cu/2, dt_sq]
        ])
        
        # Build full Q matrix for 6 states (x, y, z, vx, vy, vz)
        self.kf.Q = np.zeros((6, 6))
        self.kf.Q[0:2, 0:2] = q_pos  # x position and velocity
        self.kf.Q[2:4, 2:4] = q_pos  # y position and velocity
        self.kf.Q[4:6, 4:6] = q_pos  # z position and velocity
        
        # Measurement noise
        self.kf.R = np.eye(measurement_dim) * 0.1
        
        # Initial covariance
        self.kf.P = np.eye(state_dim) * 100
        
        # Initial state
        self.kf.x = np.zeros(state_dim)
        
        # Data buffers
        self.visual_buffer = deque(maxlen=100)
        self.audio_buffer = deque(maxlen=100)
        self.fused_state = []
        
        # Time synchronization
        self.last_timestamp = time.time()
        self.dt = dt
        self.fusion_count = 0
        
        logger.info("Sensor Fusion Engine initialized")
    
    def update_visual(self, detection_data):
        """Update visual sensor data"""
        if detection_data and 'center' in detection_data:
            center_x, center_y = detection_data['center']
            measurement = np.array([center_x, center_y, 0, 0])
            self.visual_buffer.append((time.time(), measurement))
    
    def update_audio(self, audio_features):
        """Update audio sensor data"""
        if audio_features:
            mfcc_mean = np.mean(audio_features.get('mfcc_mean', [0] * 13))
            spectral_centroid = audio_features.get('spectral_centroid', 0)
            measurement = np.array([0, 0, mfcc_mean, spectral_centroid])
            self.audio_buffer.append((time.time(), measurement))
    
    def fuse_sensors(self):
        """Perform sensor fusion using Kalman filter"""
        if not self.visual_buffer and not self.audio_buffer:
            return None
        
        # Time update
        current_time = time.time()
        dt = current_time - self.last_timestamp
        if dt > 1.0:
            dt = self.dt
        self.last_timestamp = current_time
        
        # Update transition matrix
        self.kf.F[0, 3] = dt
        self.kf.F[1, 4] = dt
        self.kf.F[2, 5] = dt
        
        # Predict step
        self.kf.predict()
        
        # Get latest measurements
        visual_measurement = None
        audio_measurement = None
        
        if self.visual_buffer:
            visual_measurement = self.visual_buffer[-1][1]
        
        if self.audio_buffer:
            audio_measurement = self.audio_buffer[-1][1]
        
        # Combine measurements
        if visual_measurement is not None and audio_measurement is not None:
            # Both sensors available - combine with adaptive weights
            visual_weight = 0.6  # Visual has higher weight
            audio_weight = 0.4
            
            # Check confidence of each measurement
            visual_confidence = 1.0  # Could be calculated from detection confidence
            audio_confidence = 1.0
            
            if visual_confidence < 0.5:
                visual_weight = 0.3
            if audio_confidence < 0.5:
                audio_weight = 0.3
            
            # Normalize weights
            total = visual_weight + audio_weight
            visual_weight /= total
            audio_weight /= total
            
            combined_measurement = np.zeros(4)
            combined_measurement[0:2] = visual_measurement[0:2] * visual_weight
            combined_measurement[2:4] = audio_measurement[2:4] * audio_weight
            
            self.kf.update(combined_measurement)
            
        elif visual_measurement is not None:
            # Only visual data available
            self.kf.update(visual_measurement)
            
        elif audio_measurement is not None:
            # Only audio data available
            self.kf.update(audio_measurement)
        
        # Calculate fusion metrics
        innovation = self.kf.y
        innovation_magnitude = np.linalg.norm(innovation)
        confidence = np.exp(-innovation_magnitude / 2)
        
        result = {
            'state': self.kf.x.copy().tolist(),
            'covariance': self.kf.P.copy().tolist(),
            'confidence': float(min(1.0, confidence)),
            'innovation': innovation.tolist(),
            'innovation_magnitude': float(innovation_magnitude),
            'kalman_gain': self.kf.K.copy().tolist(),
            'timestamp': current_time,
            'has_visual': visual_measurement is not None,
            'has_audio': audio_measurement is not None
        }
        
        self.fused_state.append(result)
        self.fusion_count += 1
        
        # Keep only last 1000 states
        if len(self.fused_state) > 1000:
            self.fused_state = self.fused_state[-1000:]
        
        return result
    
    def get_current_state(self):
        """Get current fused state"""
        return self.fused_state[-1] if self.fused_state else None
    
    def get_trajectory(self, n=100):
        """Get recent trajectory"""
        if not self.fused_state:
            return []
        states = self.fused_state[-n:]
        return np.array([s['state'][0:3] for s in states])
    
    def get_fusion_stats(self):
        """Get fusion statistics"""
        if not self.fused_state:
            return {
                'total_fusions': 0, 
                'avg_confidence': 0, 
                'avg_innovation': 0,
                'last_confidence': 0
            }
        
        confidences = [s['confidence'] for s in self.fused_state]
        innovations = [s['innovation_magnitude'] for s in self.fused_state]
        
        return {
            'total_fusions': self.fusion_count,
            'avg_confidence': round(np.mean(confidences), 3),
            'avg_innovation': round(np.mean(innovations), 3),
            'last_confidence': self.fused_state[-1]['confidence']
        }