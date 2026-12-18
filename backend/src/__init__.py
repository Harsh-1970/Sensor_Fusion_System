"""
Sensor Fusion System - Backend Source Module
"""

from .sensor_fusion import SensorFusionEngine
from .anomaly_detector import AnomalyDetector
from .alert_system import AlertSystem
from .clip_generator import ClipGenerator
from .video_processor import VideoProcessor
from .audio_processor import AudioProcessor
from .database import DatabaseManager
from .models import Base, Anomaly, Clip, FusedState, SensorData, SystemMetric, AlertLog, User, UserAlert
from .utils import (
    ensure_directory,
    frame_to_base64,
    base64_to_frame,
    get_timestamp,
    format_duration,
    get_file_size
)

__all__ = [
    'SensorFusionEngine',
    'AnomalyDetector',
    'AlertSystem',
    'ClipGenerator',
    'VideoProcessor',
    'AudioProcessor',
    'DatabaseManager',
    'Base',
    'Anomaly',
    'Clip',
    'FusedState',
    'SensorData',
    'SystemMetric',
    'AlertLog',
    'User',
    'UserAlert',
    'ensure_directory',
    'frame_to_base64',
    'base64_to_frame',
    'get_timestamp',
    'format_duration',
    'get_file_size'
]

__version__ = '1.0.0'