"""
SQLAlchemy Database Models for PostgreSQL
"""

from sqlalchemy import (
    Column, Integer, String, Float, DateTime, Boolean, 
    JSON, Text, ForeignKey, Index, UniqueConstraint
)
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.sql import func
from datetime import datetime
import uuid

Base = declarative_base()


class BaseModel(Base):
    """Abstract base model with common fields"""
    __abstract__ = True
    
    id = Column(Integer, primary_key=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class Anomaly(BaseModel):
    """Anomaly detection records"""
    __tablename__ = 'anomalies'
    
    # Basic info
    anomaly_id = Column(String(50), unique=True, nullable=False, default=lambda: str(uuid.uuid4())[:8])
    type = Column(String(100), nullable=False)
    confidence = Column(Float, nullable=False)
    description = Column(Text)
    
    # Sensor data
    state_vector = Column(JSON)
    features = Column(JSON)
    z_scores = Column(JSON)
    innovation = Column(JSON)
    
    # Detection info
    detection_method = Column(String(50))
    is_ml_anomaly = Column(Boolean, default=False)
    is_statistical_anomaly = Column(Boolean, default=False)
    is_object_anomaly = Column(Boolean, default=False)
    detected_objects = Column(JSON)  # List of detected object names
    
    # Location
    location_x = Column(Float)
    location_y = Column(Float)
    location_z = Column(Float)
    
    # Clip reference
    clip_id = Column(String(50))
    
    # Status
    status = Column(String(20), default='new')
    reviewed_by = Column(String(100))
    reviewed_at = Column(DateTime(timezone=True))
    notes = Column(Text)
    
    # Indexes
    __table_args__ = (
        Index('ix_anomalies_created_at', 'created_at'),
        Index('ix_anomalies_type', 'type'),
        Index('ix_anomalies_confidence', 'confidence'),
        Index('ix_anomalies_status', 'status'),
        Index('ix_anomalies_clip_id', 'clip_id'),
        Index('ix_anomalies_detection_method', 'detection_method'),
    )


class Clip(BaseModel):
    """Video clip records"""
    __tablename__ = 'clips'
    
    # Basic info
    clip_id = Column(String(50), unique=True, nullable=False, default=lambda: str(uuid.uuid4())[:8])
    filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size = Column(Integer, default=0)
    
    # Clip metadata
    duration = Column(Float, default=5.0)
    resolution = Column(String(20), default='640x480')
    format = Column(String(10), default='mp4')
    fps = Column(Float, default=30.0)
    codec = Column(String(20), default='mp4v')
    
    # Timestamps
    start_time = Column(DateTime(timezone=True))
    end_time = Column(DateTime(timezone=True))
    recorded_at = Column(DateTime(timezone=True))
    
    # Event info
    event_type = Column(String(100), default='Suspicious Activity')
    confidence = Column(Float, default=0.0)
    anomaly_count = Column(Integer, default=1)
    
    # Detection info
    detected_objects = Column(JSON)  # List of objects detected
    anomaly_ids = Column(JSON)  # List of associated anomaly IDs
    
    # Statistics
    views = Column(Integer, default=0)
    download_count = Column(Integer, default=0)
    
    # Status
    is_processed = Column(Boolean, default=False)
    processed_at = Column(DateTime(timezone=True))
    
    # Thumbnail
    thumbnail_path = Column(String(500))
    
    # Indexes
    __table_args__ = (
        Index('ix_clips_created_at', 'created_at'),
        Index('ix_clips_event_type', 'event_type'),
        Index('ix_clips_clip_id', 'clip_id'),
        Index('ix_clips_confidence', 'confidence'),
        Index('ix_clips_is_processed', 'is_processed'),
    )


class FusedState(BaseModel):
    """Fused state records from Kalman filter"""
    __tablename__ = 'fused_states'
    
    # State vector
    state_vector = Column(JSON, nullable=False)
    covariance = Column(JSON)
    confidence = Column(Float, nullable=False)
    
    # Innovation
    innovation = Column(JSON)
    innovation_magnitude = Column(Float)
    kalman_gain = Column(JSON)
    
    # Sensor availability
    has_visual = Column(Boolean, default=False)
    has_audio = Column(Boolean, default=False)
    
    # Timestamp
    timestamp = Column(DateTime(timezone=True), nullable=False)
    
    # Indexes
    __table_args__ = (
        Index('ix_fused_states_timestamp', 'timestamp'),
        Index('ix_fused_states_confidence', 'confidence'),
    )


class SensorData(BaseModel):
    """Raw sensor data logs"""
    __tablename__ = 'sensor_data'
    
    # Sensor type
    sensor_type = Column(String(20), nullable=False)
    
    # Data
    data = Column(JSON, nullable=False)
    features = Column(JSON)
    
    # Metadata
    timestamp = Column(DateTime(timezone=True), nullable=False)
    confidence = Column(Float)
    
    # Indexes
    __table_args__ = (
        Index('ix_sensor_data_timestamp', 'timestamp'),
        Index('ix_sensor_data_sensor_type', 'sensor_type'),
    )


class SystemMetric(BaseModel):
    """System performance metrics"""
    __tablename__ = 'system_metrics'
    
    # Metrics
    metric_name = Column(String(100), nullable=False)
    metric_value = Column(Float, nullable=False)
    
    # Context
    context = Column(JSON)
    timestamp = Column(DateTime(timezone=True), nullable=False)
    
    # Indexes
    __table_args__ = (
        Index('ix_system_metrics_timestamp', 'timestamp'),
        Index('ix_system_metrics_metric_name', 'metric_name'),
    )


class AlertLog(BaseModel):
    """Alert history"""
    __tablename__ = 'alert_logs'
    
    # Alert info
    alert_type = Column(String(100), nullable=False)
    message = Column(Text)
    
    # Channels
    channels = Column(JSON)
    
    # Status
    status = Column(String(20), default='sent')
    
    # Reference
    anomaly_id = Column(Integer)
    clip_id = Column(String(50))
    
    # Metadata - renamed from 'metadata' to avoid SQLAlchemy reserved attribute
    meta_data = Column(JSON)
    sent_at = Column(DateTime(timezone=True))
    delivered_at = Column(DateTime(timezone=True))
    
    # Indexes
    __table_args__ = (
        Index('ix_alert_logs_created_at', 'created_at'),
        Index('ix_alert_logs_alert_type', 'alert_type'),
        Index('ix_alert_logs_status', 'status'),
        Index('ix_alert_logs_anomaly_id', 'anomaly_id'),
    )


class User(BaseModel):
    """User accounts"""
    __tablename__ = 'users'
    
    username = Column(String(50), unique=True, nullable=False)
    email = Column(String(100), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    
    # Profile
    full_name = Column(String(100))
    role = Column(String(50), default='viewer')
    
    # Preferences
    preferences = Column(JSON)
    
    # Status
    is_active = Column(Boolean, default=True)
    last_login = Column(DateTime(timezone=True))
    
    # Indexes
    __table_args__ = (
        Index('ix_users_username', 'username'),
        Index('ix_users_email', 'email'),
    )


class UserAlert(BaseModel):
    """User alert subscriptions"""
    __tablename__ = 'user_alerts'
    
    user_id = Column(Integer, nullable=False)
    alert_type = Column(String(100))
    channel = Column(String(50))
    
    # Preferences
    min_confidence = Column(Float, default=0.7)
    notification_settings = Column(JSON)
    
    # Status
    is_active = Column(Boolean, default=True)
    
    # Indexes
    __table_args__ = (
        Index('ix_user_alerts_user_id', 'user_id'),
        Index('ix_user_alerts_alert_type', 'alert_type'),
        UniqueConstraint('user_id', 'alert_type', 'channel', name='uq_user_alert'),
    )


class SystemConfig(BaseModel):
    """System configuration"""
    __tablename__ = 'system_config'
    
    config_key = Column(String(100), unique=True, nullable=False)
    config_value = Column(JSON, nullable=False)
    description = Column(Text)
    
    # Indexes
    __table_args__ = (
        Index('ix_system_config_config_key', 'config_key'),
    )


class ProcessingLog(BaseModel):
    """Processing logs for debugging"""
    __tablename__ = 'processing_logs'
    
    log_level = Column(String(20), default='INFO')
    module = Column(String(100))
    function = Column(String(100))
    message = Column(Text)
    data = Column(JSON)
    
    # Indexes
    __table_args__ = (
        Index('ix_processing_logs_created_at', 'created_at'),
        Index('ix_processing_logs_log_level', 'log_level'),
        Index('ix_processing_logs_module', 'module'),
    )