"""
Anomaly Detection Engine with Object Detection Integration
"""

import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from collections import deque
import logging
import time

logger = logging.getLogger(__name__)


class AnomalyDetector:
    def __init__(self, window_size=100, contamination=0.1):
        """Initialize anomaly detection system"""
        self.window_size = window_size
        self.feature_buffer = deque(maxlen=window_size)
        
        # Isolation Forest
        self.isolation_forest = IsolationForest(
            contamination=contamination,
            random_state=42,
            n_estimators=100,
            max_samples='auto'
        )
        
        self.scaler = StandardScaler()
        self.is_fitted = False
        
        # Thresholds
        self.threshold_z = 3.0
        self.confidence_threshold = 0.5  # Lowered for object detection
        
        self.anomaly_history = deque(maxlen=1000)
        self.anomaly_count = 0
        self.detection_times = []
        self.last_detected_objects = []
        
        logger.info("Anomaly Detector initialized")
    
    def extract_features(self, fused_state):
        """Extract features from fused state"""
        if fused_state is None:
            return None
        
        state = fused_state.get('state', [0] * 6)
        confidence = fused_state.get('confidence', 0.5)
        innovation = fused_state.get('innovation', [0] * 4)
        innovation_magnitude = fused_state.get('innovation_magnitude', 0)
        
        features = np.array([
            np.linalg.norm(state[0:3]),
            np.linalg.norm(state[3:6]),
            state[2],
            state[5],
            confidence,
            innovation_magnitude,
            np.max(np.abs(innovation)),
            np.std(state[0:3]),
            np.std(state[3:6]),
        ])
        
        return features
    
    def detect_object_anomaly(self, detected_objects, tracked_objects=None):
        """
        Detect anomalies based on detected objects
        Returns anomaly dict if tracked object detected
        """
        if not detected_objects:
            return None
        
        # If no tracked objects specified, detect all objects
        if tracked_objects is None:
            tracked_objects = [
                'person', 'car', 'truck', 'bus', 'motorcycle', 'bicycle',
                'dog', 'cat', 'bear', 'elephant', 'knife', 'scissors',
                'laptop', 'cell phone', 'backpack', 'handbag', 'suitcase'
            ]
        
        # Get object names from detections
        object_names = []
        for obj in detected_objects:
            if isinstance(obj, dict):
                name = obj.get('name', 'unknown')
            else:
                name = str(obj)
            object_names.append(name)
        
        # Find tracked objects
        tracked_found = []
        for obj in object_names:
            if obj in tracked_objects:
                tracked_found.append(obj)
        
        if tracked_found:
            # Create anomaly for detected object
            object_list = ', '.join(set(tracked_found))
            confidence = min(0.9, 0.6 + (len(tracked_found) * 0.05))
            
            # Generate description based on object type
            if len(tracked_found) == 1:
                description = f"Detected {tracked_found[0]} in surveillance area"
            else:
                description = f"Detected multiple objects: {object_list} in surveillance area"
            
            # Special descriptions for certain objects
            if 'person' in tracked_found and len(tracked_found) > 1:
                description = f"Person with {', '.join([o for o in tracked_found if o != 'person'])} detected"
            elif 'knife' in tracked_found:
                description = "Weapon (knife) detected in surveillance area"
            elif 'scissors' in tracked_found:
                description = "Sharp object (scissors) detected in surveillance area"
            
            anomaly = {
                'id': self.anomaly_count + 1,
                'type': f'Object Detected: {object_list}',
                'confidence': float(confidence),
                'description': description,
                'detection_method': 'object_detection',
                'is_ml_anomaly': False,
                'is_statistical_anomaly': False,
                'is_object_anomaly': True,
                'detected_objects': tracked_found,
                'object_count': len(tracked_found),
                'timestamp': time.time()
            }
            
            self.anomaly_history.append(anomaly)
            self.anomaly_count += 1
            self.last_detected_objects = tracked_found
            
            logger.info(f"Object anomaly detected: {object_list} (confidence: {confidence:.2f})")
            return anomaly
        
        return None
    
    def detect(self, fused_state=None, video_processor=None, detected_objects=None):
        """
        Detect anomalies in fused sensor data
        Now supports object detection anomalies
        """
        # First check for object-based anomalies
        if detected_objects and video_processor:
            # Get tracked objects from video processor
            tracked_objects = getattr(video_processor, 'tracked_objects', None)
            object_anomaly = self.detect_object_anomaly(detected_objects, tracked_objects)
            if object_anomaly:
                return object_anomaly
        
        # If no object anomaly and fused_state is None, return None
        if fused_state is None:
            return None
        
        # Proceed with ML/Statistical detection
        start_time = time.time()
        
        features = self.extract_features(fused_state)
        if features is None:
            return None
        
        self.feature_buffer.append(features)
        
        if len(self.feature_buffer) < 30:
            return None
        
        X = np.array(self.feature_buffer)
        
        if not self.is_fitted:
            try:
                self.scaler.fit(X)
                self.is_fitted = True
            except:
                return None
        
        try:
            X_scaled = self.scaler.transform(X)
        except:
            return None
        
        # ML detection
        try:
            predictions = self.isolation_forest.fit_predict(X_scaled)
            is_anomaly_ml = predictions[-1] == -1
        except:
            is_anomaly_ml = False
        
        # Statistical detection
        if len(X_scaled) > 1:
            mean = np.mean(X_scaled[:-1], axis=0)
            std = np.std(X_scaled[:-1], axis=0) + 1e-6
            z_scores = np.abs((X_scaled[-1] - mean) / std)
            statistical_anomaly = np.any(z_scores > self.threshold_z)
        else:
            z_scores = np.zeros_like(features)
            statistical_anomaly = False
        
        # Combine detections
        confidence = 0.0
        anomaly_type = None
        description = None
        
        if is_anomaly_ml or statistical_anomaly:
            if is_anomaly_ml and statistical_anomaly:
                confidence = 0.9
                anomaly_type = "Severe Anomaly"
                description = "Both ML and statistical detection triggered"
            elif is_anomaly_ml:
                confidence = 0.8
                anomaly_type = "ML Detected Anomaly"
                description = "Isolation Forest detected unusual pattern"
            else:
                confidence = 0.65
                anomaly_type = "Statistical Anomaly"
                description = "Statistical deviation detected in sensor data"
            
            if np.sum(z_scores > self.threshold_z) > 2:
                confidence = min(1.0, confidence + 0.1)
            
            if confidence < self.confidence_threshold:
                return None
            
            anomaly = {
                'id': self.anomaly_count + 1,
                'type': anomaly_type,
                'confidence': float(confidence),
                'description': description,
                'features': features.tolist(),
                'z_scores': z_scores.tolist(),
                'state': fused_state.get('state', []),
                'timestamp': fused_state.get('timestamp', time.time()),
                'detection_method': 'ml' if is_anomaly_ml else 'statistical',
                'is_ml_anomaly': bool(is_anomaly_ml),
                'is_statistical_anomaly': bool(statistical_anomaly),
                'is_object_anomaly': False
            }
            
            self.anomaly_history.append(anomaly)
            self.anomaly_count += 1
            self.detection_times.append(time.time() - start_time)
            
            logger.info(f"Anomaly detected: {anomaly_type} (confidence: {confidence:.2f})")
            return anomaly
        
        return None
    
    def get_statistics(self):
        """Get anomaly detection statistics"""
        if not self.anomaly_history:
            return {
                'total_anomalies': 0,
                'avg_confidence': 0,
                'object_anomalies': 0,
                'recent_anomalies': []
            }
        
        recent = list(self.anomaly_history)[-10:]
        avg_confidence = np.mean([a['confidence'] for a in self.anomaly_history])
        object_anomalies = sum(1 for a in self.anomaly_history if a.get('is_object_anomaly', False))
        
        # Get most detected objects
        object_counts = {}
        for a in self.anomaly_history:
            if a.get('is_object_anomaly', False):
                for obj in a.get('detected_objects', []):
                    object_counts[obj] = object_counts.get(obj, 0) + 1
        
        most_detected = sorted(object_counts.items(), key=lambda x: x[1], reverse=True)[:5]
        
        return {
            'total_anomalies': self.anomaly_count,
            'avg_confidence': float(avg_confidence),
            'object_anomalies': object_anomalies,
            'ml_anomalies': self.anomaly_count - object_anomalies,
            'most_detected_objects': most_detected,
            'recent_anomalies': recent
        }

    def get_detected_objects(self):
        """Get last detected objects"""
        return self.last_detected_objects