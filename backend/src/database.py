"""
Database operations with PostgreSQL
"""

from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import QueuePool
from contextlib import contextmanager
import os
from dotenv import load_dotenv
import logging
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
import json
from pathlib import Path

from .models import (
    Base, Anomaly, Clip, SensorData, FusedState, 
    SystemMetric, AlertLog, User, UserAlert
)

load_dotenv()
logger = logging.getLogger(__name__)

# Database configuration
DATABASE_URL = os.getenv('DATABASE_URL', 'postgresql://postgres@localhost:5432/sensor_fusion_db')
DATABASE_POOL_SIZE = int(os.getenv('DATABASE_POOL_SIZE', 5))
DATABASE_MAX_OVERFLOW = int(os.getenv('DATABASE_MAX_OVERFLOW', 10))

# Create engine with connection pooling
engine = create_engine(
    DATABASE_URL,
    pool_size=DATABASE_POOL_SIZE,
    max_overflow=DATABASE_MAX_OVERFLOW,
    pool_pre_ping=True,
    pool_recycle=3600,
    echo=False
)

# Session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class DatabaseManager:
    """Database operations manager"""
    
    @staticmethod
    @contextmanager
    def get_session():
        """Get database session"""
        session = SessionLocal()
        try:
            yield session
            session.commit()
        except Exception as e:
            session.rollback()
            logger.error(f"Database error: {e}")
            raise
        finally:
            session.close()
    
    @staticmethod
    def init_database():
        """Initialize database tables"""
        try:
            Base.metadata.create_all(bind=engine)
            logger.info("Database tables created successfully")
            
        except Exception as e:
            logger.error(f"Error creating database tables: {e}")
    
    @staticmethod
    def test_connection() -> bool:
        """Test database connection"""
        try:
            with DatabaseManager.get_session() as session:
                session.execute(text("SELECT 1"))
                logger.info("Database connection successful")
                return True
        except Exception as e:
            logger.error(f"Database connection failed: {e}")
            return False
    
    # ========== ANOMALY OPERATIONS ==========
    
    @staticmethod
    def create_anomaly(data: Dict[str, Any]) -> Anomaly:
        """Create new anomaly record"""
        with DatabaseManager.get_session() as session:
            anomaly = Anomaly(**data)
            session.add(anomaly)
            session.commit()
            session.refresh(anomaly)
            return anomaly
    
    @staticmethod
    def get_anomaly(anomaly_id: int) -> Optional[Dict[str, Any]]:
        """Get anomaly by ID - Returns dict data"""
        with DatabaseManager.get_session() as session:
            a = session.query(Anomaly).filter(Anomaly.id == anomaly_id).first()
            if a:
                return {
                    "id": a.id,
                    "anomaly_id": a.anomaly_id,
                    "type": a.type,
                    "confidence": a.confidence,
                    "description": a.description,
                    "state_vector": json.loads(a.state_vector) if a.state_vector else [],
                    "features": json.loads(a.features) if a.features else [],
                    "z_scores": json.loads(a.z_scores) if a.z_scores else [],
                    "innovation": json.loads(a.innovation) if a.innovation else [],
                    "status": a.status,
                    "clip_id": a.clip_id,
                    "detected_objects": json.loads(a.detected_objects) if a.detected_objects else [],
                    "created_at": a.created_at.isoformat() if a.created_at else None
                }
            return None
    
    @staticmethod
    def get_anomalies(
        limit: int = 100,
        offset: int = 0,
        status: Optional[str] = None,
        min_confidence: Optional[float] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> List[Dict[str, Any]]:
        """Get anomalies with filters - Returns dict data"""
        with DatabaseManager.get_session() as session:
            query = session.query(Anomaly)
            if status:
                query = query.filter(Anomaly.status == status)
            if min_confidence:
                query = query.filter(Anomaly.confidence >= min_confidence)
            if start_date:
                query = query.filter(Anomaly.created_at >= start_date)
            if end_date:
                query = query.filter(Anomaly.created_at <= end_date)
            
            results = query.order_by(Anomaly.created_at.desc()).offset(offset).limit(limit).all()
            
            return [{
                "id": a.id,
                "anomaly_id": a.anomaly_id,
                "type": a.type,
                "confidence": a.confidence,
                "description": a.description,
                "status": a.status,
                "clip_id": a.clip_id,
                "detected_objects": json.loads(a.detected_objects) if a.detected_objects else [],
                "created_at": a.created_at.isoformat() if a.created_at else None
            } for a in results]
    
    @staticmethod
    def update_anomaly_status(anomaly_id: int, status: str, notes: Optional[str] = None) -> bool:
        """Update anomaly status"""
        with DatabaseManager.get_session() as session:
            anomaly = session.query(Anomaly).filter(Anomaly.id == anomaly_id).first()
            if anomaly:
                anomaly.status = status
                if notes:
                    anomaly.notes = notes
                if status in ['reviewed', 'resolved']:
                    anomaly.reviewed_at = datetime.now()
                session.commit()
                return True
            return False
    
    @staticmethod
    def get_anomaly_statistics(
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> Dict[str, Any]:
        """Get anomaly statistics"""
        with DatabaseManager.get_session() as session:
            query = session.query(Anomaly)
            
            if start_date:
                query = query.filter(Anomaly.created_at >= start_date)
            if end_date:
                query = query.filter(Anomaly.created_at <= end_date)
            
            anomalies = query.all()
            
            if not anomalies:
                return {
                    'total': 0,
                    'avg_confidence': 0,
                    'types': {},
                    'status_counts': {},
                    'detection_methods': {}
                }
            
            types = {}
            status_counts = {}
            detection_methods = {}
            
            for a in anomalies:
                types[a.type] = types.get(a.type, 0) + 1
                status_counts[a.status] = status_counts.get(a.status, 0) + 1
                if a.detection_method:
                    detection_methods[a.detection_method] = detection_methods.get(a.detection_method, 0) + 1
            
            return {
                'total': len(anomalies),
                'avg_confidence': sum(a.confidence for a in anomalies) / len(anomalies) if anomalies else 0,
                'types': types,
                'status_counts': status_counts,
                'detection_methods': detection_methods
            }
    
    # ========== CLIP OPERATIONS ==========
    
    @staticmethod
    def create_clip(data: Dict[str, Any]) -> Clip:
        """Create new clip record"""
        with DatabaseManager.get_session() as session:
            clip = Clip(**data)
            session.add(clip)
            session.commit()
            session.refresh(clip)
            return clip
    
    @staticmethod
    def get_clip(clip_id: str) -> Optional[Dict[str, Any]]:
        """Get clip by ID - Returns dict data"""
        with DatabaseManager.get_session() as session:
            c = session.query(Clip).filter(Clip.clip_id == clip_id).first()
            if c:
                return {
                    "id": c.id,
                    "clip_id": c.clip_id,
                    "filename": c.filename,
                    "file_path": c.file_path,
                    "file_size": c.file_size,
                    "duration": c.duration,
                    "event_type": c.event_type,
                    "confidence": c.confidence,
                    "views": c.views,
                    "detected_objects": json.loads(c.detected_objects) if c.detected_objects else [],
                    "created_at": c.created_at.isoformat() if c.created_at else None,
                    "thumbnail": Path(f"data/clips/{c.clip_id}_thumb.jpg").exists()
                }
            return None
    
    @staticmethod
    def get_clips(
        limit: int = 50, 
        offset: int = 0,
        event_type: Optional[str] = None,
        min_confidence: Optional[float] = None
    ) -> List[Dict[str, Any]]:
        """Get clips with filters - Returns dict data"""
        with DatabaseManager.get_session() as session:
            query = session.query(Clip)
            if event_type:
                query = query.filter(Clip.event_type == event_type)
            if min_confidence:
                query = query.filter(Clip.confidence >= min_confidence)
            
            results = query.order_by(Clip.created_at.desc()).offset(offset).limit(limit).all()
            
            return [{
                "id": c.id,
                "clip_id": c.clip_id,
                "filename": c.filename,
                "file_path": c.file_path,
                "file_size": c.file_size,
                "duration": c.duration,
                "event_type": c.event_type,
                "confidence": c.confidence,
                "views": c.views,
                "detected_objects": json.loads(c.detected_objects) if c.detected_objects else [],
                "created_at": c.created_at.isoformat() if c.created_at else None,
                "thumbnail": Path(f"data/clips/{c.clip_id}_thumb.jpg").exists()
            } for c in results]
    
    @staticmethod
    def get_clips_by_anomaly(anomaly_id: int) -> List[Dict[str, Any]]:
        """Get clips associated with an anomaly"""
        with DatabaseManager.get_session() as session:
            anomaly = session.query(Anomaly).filter(Anomaly.id == anomaly_id).first()
            if anomaly and anomaly.clip_id:
                clips = session.query(Clip).filter(Clip.clip_id == anomaly.clip_id).all()
                return [{
                    "clip_id": c.clip_id,
                    "filename": c.filename,
                    "event_type": c.event_type,
                    "confidence": c.confidence,
                    "created_at": c.created_at.isoformat() if c.created_at else None
                } for c in clips]
            return []
    
    @staticmethod
    def increment_clip_views(clip_id: str) -> bool:
        """Increment clip view count"""
        with DatabaseManager.get_session() as session:
            clip = session.query(Clip).filter(Clip.clip_id == clip_id).first()
            if clip:
                clip.views += 1
                session.commit()
                return True
            return False
    
    @staticmethod
    def delete_clip(clip_id: str) -> bool:
        """Delete a clip record"""
        with DatabaseManager.get_session() as session:
            clip = session.query(Clip).filter(Clip.clip_id == clip_id).first()
            if clip:
                session.delete(clip)
                session.commit()
                return True
            return False
    
    @staticmethod
    def get_clip_statistics(
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> Dict[str, Any]:
        """Get clip statistics"""
        with DatabaseManager.get_session() as session:
            query = session.query(Clip)
            
            if start_date:
                query = query.filter(Clip.created_at >= start_date)
            if end_date:
                query = query.filter(Clip.created_at <= end_date)
            
            clips = query.all()
            
            if not clips:
                return {
                    'total': 0,
                    'avg_confidence': 0,
                    'total_views': 0,
                    'event_types': {}
                }
            
            event_types = {}
            total_views = 0
            
            for c in clips:
                event_types[c.event_type] = event_types.get(c.event_type, 0) + 1
                total_views += c.views if c.views else 0
            
            return {
                'total': len(clips),
                'avg_confidence': sum(c.confidence for c in clips) / len(clips) if clips else 0,
                'total_views': total_views,
                'event_types': event_types
            }
    
    # ========== FUSED STATE OPERATIONS ==========
    
    @staticmethod
    def create_fused_state(data: Dict[str, Any]) -> FusedState:
        """Create new fused state record"""
        with DatabaseManager.get_session() as session:
            state = FusedState(**data)
            session.add(state)
            session.commit()
            session.refresh(state)
            return state
    
    @staticmethod
    def get_recent_fused_states(limit: int = 100) -> List[Dict[str, Any]]:
        """Get recent fused states"""
        with DatabaseManager.get_session() as session:
            results = session.query(FusedState).order_by(FusedState.timestamp.desc()).limit(limit).all()
            return [{
                "id": s.id,
                "state_vector": s.state_vector,
                "covariance": s.covariance,
                "confidence": s.confidence,
                "innovation": s.innovation,
                "innovation_magnitude": s.innovation_magnitude,
                "timestamp": s.timestamp.isoformat() if s.timestamp else None
            } for s in results]
    
    @staticmethod
    def get_fused_states_by_time_range(
        start_time: datetime,
        end_time: datetime
    ) -> List[Dict[str, Any]]:
        """Get fused states in time range"""
        with DatabaseManager.get_session() as session:
            results = session.query(FusedState).filter(
                FusedState.timestamp >= start_time,
                FusedState.timestamp <= end_time
            ).order_by(FusedState.timestamp.asc()).all()
            
            return [{
                "id": s.id,
                "state_vector": s.state_vector,
                "confidence": s.confidence,
                "timestamp": s.timestamp.isoformat() if s.timestamp else None
            } for s in results]
    
    # ========== SYSTEM METRICS ==========
    
    @staticmethod
    def create_metric(metric_name: str, metric_value: float, context: Optional[Dict] = None) -> SystemMetric:
        """Create new system metric"""
        with DatabaseManager.get_session() as session:
            metric = SystemMetric(
                metric_name=metric_name,
                metric_value=metric_value,
                context=context,
                timestamp=datetime.now()
            )
            session.add(metric)
            session.commit()
            session.refresh(metric)
            return metric
    
    @staticmethod
    def get_metrics(
        metric_name: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        limit: int = 1000
    ) -> List[Dict[str, Any]]:
        """Get system metrics"""
        with DatabaseManager.get_session() as session:
            query = session.query(SystemMetric)
            if metric_name:
                query = query.filter(SystemMetric.metric_name == metric_name)
            if start_date:
                query = query.filter(SystemMetric.timestamp >= start_date)
            if end_date:
                query = query.filter(SystemMetric.timestamp <= end_date)
            
            results = query.order_by(SystemMetric.timestamp.desc()).limit(limit).all()
            return [{
                "id": m.id,
                "metric_name": m.metric_name,
                "metric_value": m.metric_value,
                "context": m.context,
                "timestamp": m.timestamp.isoformat() if m.timestamp else None
            } for m in results]
    
    @staticmethod
    def get_latest_metrics(metric_names: List[str]) -> Dict[str, float]:
        """Get latest values for specified metrics"""
        with DatabaseManager.get_session() as session:
            result = {}
            for name in metric_names:
                metric = session.query(SystemMetric).filter(
                    SystemMetric.metric_name == name
                ).order_by(SystemMetric.timestamp.desc()).first()
                if metric:
                    result[name] = metric.metric_value
            return result
    
    # ========== ALERT OPERATIONS ==========
    
    @staticmethod
    def create_alert_log(data: Dict[str, Any]) -> AlertLog:
        """Create new alert log"""
        with DatabaseManager.get_session() as session:
            alert = AlertLog(**data)
            session.add(alert)
            session.commit()
            session.refresh(alert)
            return alert
    
    @staticmethod
    def get_alerts(limit: int = 100, status: Optional[str] = None) -> List[Dict[str, Any]]:
        """Get recent alerts"""
        with DatabaseManager.get_session() as session:
            query = session.query(AlertLog)
            if status:
                query = query.filter(AlertLog.status == status)
            
            results = query.order_by(AlertLog.created_at.desc()).limit(limit).all()
            return [{
                "id": a.id,
                "alert_type": a.alert_type,
                "message": a.message,
                "channels": a.channels,
                "status": a.status,
                "anomaly_id": a.anomaly_id,
                "created_at": a.created_at.isoformat() if a.created_at else None
            } for a in results]
    
    # ========== USER OPERATIONS ==========
    
    @staticmethod
    def create_user(data: Dict[str, Any]) -> User:
        """Create new user"""
        with DatabaseManager.get_session() as session:
            user = User(**data)
            session.add(user)
            session.commit()
            session.refresh(user)
            return user
    
    @staticmethod
    def get_user(username: str) -> Optional[Dict[str, Any]]:
        """Get user by username"""
        with DatabaseManager.get_session() as session:
            u = session.query(User).filter(User.username == username).first()
            if u:
                return {
                    "id": u.id,
                    "username": u.username,
                    "email": u.email,
                    "full_name": u.full_name,
                    "role": u.role,
                    "is_active": u.is_active,
                    "last_login": u.last_login.isoformat() if u.last_login else None,
                    "created_at": u.created_at.isoformat() if u.created_at else None
                }
            return None
    
    @staticmethod
    def authenticate_user(username: str, password: str) -> Optional[User]:
        """Authenticate user"""
        with DatabaseManager.get_session() as session:
            user = session.query(User).filter(
                User.username == username,
                User.password_hash == password,
                User.is_active == True
            ).first()
            if user:
                user.last_login = datetime.now()
                session.commit()
            return user
    
    # ========== UTILITY OPERATIONS ==========
    
    @staticmethod
    def cleanup_old_records(days: int = 30) -> Dict[str, int]:
        """Clean up old records"""
        cutoff_date = datetime.now() - timedelta(days=days)
        deleted_counts = {}
        
        with DatabaseManager.get_session() as session:
            # Delete old sensor data
            deleted = session.query(SensorData).filter(
                SensorData.timestamp < cutoff_date
            ).delete()
            deleted_counts['sensor_data'] = deleted
            
            # Delete old fused states
            deleted = session.query(FusedState).filter(
                FusedState.timestamp < cutoff_date
            ).delete()
            deleted_counts['fused_states'] = deleted
            
            # Delete old metrics
            deleted = session.query(SystemMetric).filter(
                SystemMetric.timestamp < cutoff_date
            ).delete()
            deleted_counts['system_metrics'] = deleted
            
            session.commit()
            
        return deleted_counts
    
    @staticmethod
    def get_database_stats() -> Dict[str, Any]:
        """Get database statistics"""
        with DatabaseManager.get_session() as session:
            return {
                'anomalies': session.query(Anomaly).count(),
                'clips': session.query(Clip).count(),
                'sensor_data': session.query(SensorData).count(),
                'fused_states': session.query(FusedState).count(),
                'system_metrics': session.query(SystemMetric).count(),
                'alert_logs': session.query(AlertLog).count(),
                'users': session.query(User).count(),
            }
    
    @staticmethod
    def get_db_size() -> str:
        """Get database size"""
        try:
            with DatabaseManager.get_session() as session:
                result = session.execute(
                    text("SELECT pg_database_size(current_database())")
                ).scalar()
                if result:
                    size = result / (1024 * 1024)
                    if size > 1024:
                        return f"{size / 1024:.2f} GB"
                    return f"{size:.2f} MB"
                return "Unknown"
        except Exception as e:
            logger.error(f"Error getting database size: {e}")
            return "Unknown"
    
    @staticmethod
    def vacuum_analyze():
        """Run VACUUM ANALYZE on the database"""
        try:
            with DatabaseManager.get_session() as session:
                session.execute(text("VACUUM ANALYZE"))
                logger.info("Database vacuum analyze completed")
                return True
        except Exception as e:
            logger.error(f"Error running vacuum analyze: {e}")
            return False

# Initialize database on import
DatabaseManager.init_database()