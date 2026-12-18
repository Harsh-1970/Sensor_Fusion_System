"""
FastAPI Backend for Sensor Fusion System with PostgreSQL
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import asyncio
import json
import cv2
import numpy as np
import base64
import time
from datetime import datetime
from pathlib import Path
import logging
import os
import uvicorn
from contextlib import asynccontextmanager
import sys
import io
import uuid

# Fix Windows console encoding
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

# Import local modules
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from src.sensor_fusion import SensorFusionEngine
from src.anomaly_detector import AnomalyDetector
from src.alert_system import AlertSystem
from src.clip_generator import ClipGenerator
from src.video_processor import VideoProcessor
from src.audio_processor import AudioProcessor
from src.database import DatabaseManager
from src.models import Anomaly, Clip, FusedState, SystemMetric, AlertLog
from src.utils import frame_to_base64, ensure_directory

# Ensure runtime folders exist before configuring the file logger
ensure_directory("data/clips")
ensure_directory("data/logs")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('data/logs/app.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)



# ==================== PYDANTIC MODELS ====================

class SystemSettings(BaseModel):
    """System settings model"""
    sensitivity: float = 0.5
    confidence_threshold: float = 0.75
    clip_duration: int = 10
    pre_roll: int = 5
    alert_channels: List[str] = ['dashboard', 'console']
    database_enabled: bool = True


# ==================== SYSTEM STATE ====================

class SystemState:
    """Global system state"""
    def __init__(self):
        self.running = False
        self.frame = None
        self.audio_data = None
        self.fusion_state = None
        self.anomalies = []
        self.metrics = {
            'total_events': 0,
            'anomalies_detected': 0,
            'false_positives': 0,
            'avg_confidence': 0,
            'fps': 0,
            'processing_time': 0
        }
        self.active_connections: List[WebSocket] = []
        self.settings = SystemSettings()
        self.last_anomaly_time = datetime.now()

system_state = SystemState()


# ==================== INITIALIZE COMPONENTS ====================

fusion_engine = SensorFusionEngine()
anomaly_detector = AnomalyDetector()
alert_system = AlertSystem()
clip_generator = ClipGenerator()
video_processor = VideoProcessor()
audio_processor = AudioProcessor()
db_manager = DatabaseManager()


# ==================== LIFESPAN ====================

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context manager"""
    logger.info("Starting Sensor Fusion System with PostgreSQL")
    
    if db_manager.test_connection():
        logger.info("Database connection successful")
    else:
        logger.warning("Database connection failed")
    
    asyncio.create_task(process_sensors())
    yield
    logger.info("Shutting down Sensor Fusion System")
    system_state.running = False


# ==================== FASTAPI APP ====================

app = FastAPI(
    title="Sensor Fusion Surveillance System",
    description="Real-time sensor fusion with PostgreSQL database",
    version="1.0.0",
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==================== WEBSOCKET MANAGER ====================

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"WebSocket connected: {len(self.active_connections)} connections")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        logger.info(f"WebSocket disconnected: {len(self.active_connections)} connections")

    async def broadcast(self, message: Dict):
        if not self.active_connections:
            return
        disconnected = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception as e:
                logger.error(f"Error broadcasting: {e}")
                disconnected.append(connection)
        for connection in disconnected:
            self.disconnect(connection)

manager = ConnectionManager()


# ==================== BACKGROUND PROCESSING ====================

async def process_sensors():
    """Background task to process video and audio with object detection"""
    logger.info("Starting sensor processing")
    
    # Initialize video capture
    cap = None
    try:
        cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)
        if not cap.isOpened():
            logger.warning("DirectShow failed, trying default...")
            cap = cv2.VideoCapture(0)
        
        if not cap.isOpened():
            logger.error("Failed to open webcam")
            return
        
        cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
        cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
        cap.set(cv2.CAP_PROP_FPS, 30)
        
        logger.info("Webcam opened successfully")
    except Exception as e:
        logger.error(f"Error opening webcam: {e}")
        return
    
    # Audio stream
    try:
        audio_stream = audio_processor.start_stream()
        if audio_stream is None:
            logger.warning("Audio stream failed to start")
    except Exception as e:
        logger.warning(f"Audio initialization failed: {e}")
    
    frame_count = 0
    start_time = time.time()
    last_anomaly_time = 0
    anomaly_cooldown = 3
    
    while True:
        if not system_state.running:
            await asyncio.sleep(0.1)
            continue
        
        try:
            ret, frame = cap.read()
            if not ret:
                logger.warning("Failed to read frame")
                await asyncio.sleep(0.01)
                continue
            
            # Add frame to clip generator buffer
            clip_generator.add_frame(frame)
            
            # Process video frame with YOLO
            processed_frame, detections = video_processor.process_frame(frame)
            
            # Update fusion with visual data
            if detections:
                for detection in detections:
                    fusion_engine.update_visual(detection)
            
            # Process audio
            try:
                audio_data = audio_processor.read_chunk()
                if audio_data is not None:
                    audio_features = audio_processor.extract_features(audio_data)
                    if audio_features:
                        fusion_engine.update_audio(audio_features)
            except Exception:
                pass
            
            # Fuse sensors
            fused_state = fusion_engine.fuse_sensors()
            
            # Detect anomalies with object detection
            if fused_state:
                system_state.fusion_state = fused_state
                
                current_time = time.time()
                if current_time - last_anomaly_time > anomaly_cooldown:
                    # Detect anomaly
                    anomaly = anomaly_detector.detect(
                        fused_state,
                        video_processor=video_processor,
                        detected_objects=detections
                    )
                    
                    if anomaly and anomaly['confidence'] > system_state.settings.confidence_threshold:
                        last_anomaly_time = current_time
                        
                        # Generate unique IDs
                        unique_id = str(uuid.uuid4())[:8]
                        anomaly_id = f"ANOM-{unique_id}"
                        
                        # Log detected objects
                        detected_obj_names = anomaly.get('detected_objects', [])
                        if detected_obj_names:
                            logger.info(f"Anomaly objects detected: {', '.join(detected_obj_names)}")
                        
                        # Generate clip
                        logger.info(f"Generating clip for anomaly: {anomaly.get('type')}")
                        clip_id = clip_generator.generate_clip(frame, audio_data, anomaly)
                        anomaly['clip_id'] = clip_id
                        
                        if clip_id:
                            logger.info(f"Clip generated successfully: {clip_id}")
                            
                            # SAVE CLIP TO DATABASE
                            if system_state.settings.database_enabled:
                                try:
                                    clip_path = Path(f"data/clips/{clip_id}.mp4")
                                    clip_size = clip_path.stat().st_size if clip_path.exists() else 0
                                    
                                    clip_data = {
                                        'clip_id': clip_id,
                                        'filename': f"{clip_id}.mp4",
                                        'file_path': str(clip_path),
                                        'file_size': clip_size,
                                        'duration': system_state.settings.clip_duration,
                                        'resolution': '640x480',
                                        'format': 'mp4',
                                        'fps': 30,
                                        'event_type': anomaly.get('type', 'Unknown'),
                                        'confidence': anomaly.get('confidence', 0),
                                        'anomaly_count': 1,
                                        'views': 0,
                                        'download_count': 0,
                                        'detected_objects': json.dumps(detected_obj_names) if detected_obj_names else None,
                                        'thumbnail_path': f"data/clips/{clip_id}_thumb.jpg"
                                    }
                                    db_manager.create_clip(clip_data)
                                    logger.info(f"Clip saved to database: {clip_id}")
                                except Exception as db_error:
                                    logger.error(f"Database error saving clip: {db_error}")
                        else:
                            logger.warning("Failed to generate clip")
                        
                        # Store anomaly in database
                        if system_state.settings.database_enabled:
                            try:
                                anomaly_data = {
                                    'anomaly_id': anomaly_id,
                                    'type': anomaly['type'],
                                    'confidence': anomaly['confidence'],
                                    'description': anomaly['description'],
                                    'state_vector': json.dumps(fused_state.get('state', [])),
                                    'features': json.dumps(anomaly.get('features', [])),
                                    'z_scores': json.dumps(anomaly.get('z_scores', [])),
                                    'innovation': json.dumps(fused_state.get('innovation', [])),
                                    'detection_method': anomaly.get('detection_method', 'unknown'),
                                    'is_ml_anomaly': anomaly.get('is_ml_anomaly', False),
                                    'is_statistical_anomaly': anomaly.get('is_statistical_anomaly', False),
                                    'is_object_anomaly': anomaly.get('is_object_anomaly', False),
                                    'detected_objects': json.dumps(detected_obj_names) if detected_obj_names else None,
                                    'clip_id': clip_id,
                                    'status': 'new'
                                }
                                db_manager.create_anomaly(anomaly_data)
                                db_manager.create_metric(
                                    'anomaly_detected',
                                    anomaly['confidence'],
                                    {'type': anomaly['type']}
                                )
                            except Exception as db_error:
                                logger.error(f"Database error saving anomaly: {db_error}")
                        
                        system_state.anomalies.append(anomaly)
                        system_state.metrics['anomalies_detected'] += 1
                        system_state.metrics['total_events'] += 1
                        
                        # Broadcast anomaly
                        await manager.broadcast({
                            'type': 'anomaly',
                            'data': {
                                'id': len(system_state.anomalies),
                                'timestamp': datetime.now().isoformat(),
                                'type': anomaly['type'],
                                'confidence': anomaly['confidence'],
                                'clip_id': clip_id,
                                'description': anomaly['description'],
                                'detected_objects': detected_obj_names,
                                'object_count': len(detected_obj_names)
                            }
                        })
                        
                        # Send alert with email
                        alert_system.send_alert(anomaly, system_state.settings.alert_channels)
            
            # Broadcast frame
            if processed_frame is not None:
                frame_b64 = frame_to_base64(processed_frame)
                if frame_count % 3 == 0 and frame_b64:
                    await manager.broadcast({
                        'type': 'frame',
                        'data': frame_b64,
                        'timestamp': datetime.now().isoformat()
                    })
            
            # Update metrics
            frame_count += 1
            if frame_count % 30 == 0:
                elapsed = time.time() - start_time
                system_state.metrics['fps'] = frame_count / elapsed if elapsed > 0 else 0
                system_state.metrics['processing_time'] = (elapsed / frame_count * 1000) if frame_count > 0 else 0
                
                detected_names = video_processor.get_detected_objects()
                system_state.metrics['detected_objects'] = detected_names[:5] if detected_names else []
                
                await manager.broadcast({
                    'type': 'metrics',
                    'data': system_state.metrics
                })
            
            await asyncio.sleep(0.033)
            
        except Exception as e:
            logger.error(f"Error in sensor processing: {e}")
            await asyncio.sleep(0.1)
    
    if cap:
        cap.release()
        logger.info("Webcam released")


# ==================== API ENDPOINTS ====================

@app.get("/")
async def root():
    return {
        "status": "online",
        "message": "Sensor Fusion System Running with PostgreSQL",
        "version": "1.0.0",
        "timestamp": datetime.now().isoformat()
    }


@app.get("/api/status")
async def get_status():
    db_stats = db_manager.get_database_stats() if system_state.settings.database_enabled else {}
    return {
        "running": system_state.running,
        "metrics": system_state.metrics,
        "anomalies_count": len(system_state.anomalies),
        "connections": len(system_state.active_connections),
        "database": db_stats,
        "timestamp": datetime.now().isoformat()
    }


@app.post("/api/start")
async def start_system():
    if not system_state.running:
        system_state.running = True
        logger.info("System started")
        await manager.broadcast({
            'type': 'system_status',
            'data': {'running': True}
        })
        return {"status": "started", "message": "System started successfully"}
    return {"status": "already_running", "message": "System is already running"}


@app.post("/api/stop")
async def stop_system():
    if system_state.running:
        system_state.running = False
        logger.info("System stopped")
        await manager.broadcast({
            'type': 'system_status',
            'data': {'running': False}
        })
        return {"status": "stopped", "message": "System stopped successfully"}
    return {"status": "already_stopped", "message": "System is already stopped"}


@app.post("/api/reset")
async def reset_system():
    system_state.anomalies = []
    system_state.metrics = {
        'total_events': 0,
        'anomalies_detected': 0,
        'false_positives': 0,
        'avg_confidence': 0,
        'fps': 0,
        'processing_time': 0
    }
    logger.info("System reset")
    return {"status": "reset", "message": "System reset successfully"}


@app.get("/api/anomalies")
async def get_anomalies(limit: int = 50, offset: int = 0):
    """Get anomalies from database"""
    try:
        if system_state.settings.database_enabled:
            # Get anomalies as dict data (not ORM objects)
            anomalies = db_manager.get_anomalies(limit=limit, offset=offset)
            stats = db_manager.get_anomaly_statistics()
            
            return {
                "total": stats.get('total', 0),
                "limit": limit,
                "offset": offset,
                "data": anomalies
            }
        else:
            anomalies = system_state.anomalies[-limit:]
            return {
                "total": len(system_state.anomalies),
                "limit": limit,
                "offset": offset,
                "data": anomalies
            }
    except Exception as e:
        logger.error(f"Error fetching anomalies: {e}")
        return {
            "total": 0,
            "limit": limit,
            "offset": offset,
            "data": []
        }


@app.get("/api/anomalies/{anomaly_id}")
async def get_anomaly(anomaly_id: int):
    if system_state.settings.database_enabled:
        anomaly = db_manager.get_anomaly(anomaly_id)
        if anomaly:
            return anomaly
        raise HTTPException(status_code=404, detail="Anomaly not found")
    else:
        if 0 <= anomaly_id < len(system_state.anomalies):
            return system_state.anomalies[anomaly_id]
        raise HTTPException(status_code=404, detail="Anomaly not found")


@app.put("/api/anomalies/{anomaly_id}/status")
async def update_anomaly_status(anomaly_id: int, status: str, notes: Optional[str] = None):
    if system_state.settings.database_enabled:
        success = db_manager.update_anomaly_status(anomaly_id, status, notes)
        if success:
            return {"status": "updated", "message": f"Anomaly {anomaly_id} updated to {status}"}
        raise HTTPException(status_code=404, detail="Anomaly not found")
    else:
        if 0 <= anomaly_id < len(system_state.anomalies):
            system_state.anomalies[anomaly_id]['status'] = status
            if notes:
                system_state.anomalies[anomaly_id]['notes'] = notes
            return {"status": "updated", "message": f"Anomaly {anomaly_id} updated to {status}"}
        raise HTTPException(status_code=404, detail="Anomaly not found")


@app.get("/api/anomalies/statistics")
async def get_anomaly_statistics():
    if system_state.settings.database_enabled:
        return db_manager.get_anomaly_statistics()
    else:
        anomalies = system_state.anomalies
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
            types[a.get('type', 'Unknown')] = types.get(a.get('type', 'Unknown'), 0) + 1
            status_counts[a.get('status', 'new')] = status_counts.get(a.get('status', 'new'), 0) + 1
            detection_methods[a.get('detection_method', 'unknown')] = detection_methods.get(a.get('detection_method', 'unknown'), 0) + 1
        
        return {
            'total': len(anomalies),
            'avg_confidence': sum(a.get('confidence', 0) for a in anomalies) / len(anomalies) if anomalies else 0,
            'types': types,
            'status_counts': status_counts,
            'detection_methods': detection_methods
        }


@app.get("/api/clips")
async def get_clips(limit: int = 50, offset: int = 0):
    """Get video clips from database"""
    try:
        clips = []
        
        if system_state.settings.database_enabled:
            # Get clips as dict data (not ORM objects)
            db_clips = db_manager.get_clips(limit=limit, offset=offset)
            
            for clip in db_clips:
                clips.append({
                    "clip_id": clip['clip_id'],
                    "filename": clip['filename'],
                    "file_size": clip['file_size'],
                    "duration": clip['duration'],
                    "event_type": clip['event_type'],
                    "confidence": clip['confidence'],
                    "views": clip['views'],
                    "created_at": clip['created_at'],
                    "thumbnail": Path(f"data/clips/{clip['clip_id']}_thumb.jpg").exists(),
                    "detected_objects": clip.get('detected_objects', [])
                })
        else:
            # Fallback to file system
            clip_dir = Path("data/clips")
            if clip_dir.exists():
                for clip_file in sorted(clip_dir.glob("*.mp4"), key=lambda x: x.stat().st_ctime, reverse=True)[:limit]:
                    clip_id = clip_file.stem
                    clips.append({
                        "clip_id": clip_id,
                        "filename": clip_file.name,
                        "file_size": clip_file.stat().st_size,
                        "duration": 10,
                        "event_type": "Suspicious Activity",
                        "confidence": 0.8,
                        "views": 0,
                        "created_at": datetime.fromtimestamp(clip_file.stat().st_ctime).isoformat(),
                        "thumbnail": Path(f"data/clips/{clip_id}_thumb.jpg").exists(),
                        "detected_objects": []
                    })
        
        return {
            "total": len(clips),
            "limit": limit,
            "offset": offset,
            "data": clips
        }
    except Exception as e:
        logger.error(f"Error getting clips: {e}")
        return {
            "total": 0,
            "limit": limit,
            "offset": offset,
            "data": []
        }


@app.get("/api/clips/{clip_id}")
async def get_clip(clip_id: str):
    """Get specific clip by ID"""
    clip_path = Path(f"data/clips/{clip_id}.mp4")
    if clip_path.exists():
        if system_state.settings.database_enabled:
            try:
                db_manager.increment_clip_views(clip_id)
            except Exception:
                pass
        return FileResponse(
            clip_path,
            media_type="video/mp4",
            filename=f"{clip_id}.mp4"
        )
    raise HTTPException(status_code=404, detail="Clip not found")


@app.get("/api/clips/{clip_id}/thumbnail")
async def get_clip_thumbnail(clip_id: str):
    """Get clip thumbnail"""
    thumbnail_path = Path(f"data/clips/{clip_id}_thumb.jpg")
    if thumbnail_path.exists():
        return FileResponse(
            thumbnail_path,
            media_type="image/jpeg"
        )
    raise HTTPException(status_code=404, detail="Thumbnail not found")


@app.post("/api/settings")
async def update_settings(settings: SystemSettings):
    system_state.settings = settings
    logger.info(f"Settings updated: {settings.dict()}")
    await manager.broadcast({
        'type': 'settings_updated',
        'data': settings.dict()
    })
    return {"status": "updated", "settings": settings.dict()}


@app.get("/api/settings")
async def get_settings():
    return system_state.settings.dict()


@app.get("/api/metrics")
async def get_metrics():
    return {
        **system_state.metrics,
        'fusion_stats': fusion_engine.get_fusion_stats(),
        'video_stats': video_processor.get_performance_stats(),
        'audio_stats': audio_processor.get_performance_stats(),
        'anomaly_stats': anomaly_detector.get_statistics(),
        'detected_objects': video_processor.get_detected_objects() or []
    }


@app.post("/api/clear-anomalies")
async def clear_anomalies():
    system_state.anomalies = []
    system_state.metrics['anomalies_detected'] = 0
    logger.info("All anomalies cleared")
    return {"status": "cleared", "message": "All anomalies cleared"}


@app.get("/api/database/stats")
async def get_database_stats():
    return db_manager.get_database_stats()


@app.get("/api/fusion/trajectory")
async def get_trajectory(n: int = 100):
    trajectory = fusion_engine.get_trajectory(n)
    return {
        "points": trajectory.tolist() if len(trajectory) > 0 else [],
        "count": len(trajectory)
    }


@app.get("/api/performance")
async def get_performance():
    return {
        "video": video_processor.get_performance_stats(),
        "audio": audio_processor.get_performance_stats(),
        "fusion": fusion_engine.get_fusion_stats(),
        "anomaly": anomaly_detector.get_statistics()
    }


@app.get("/api/object-detection")
async def get_object_detection():
    """Get current object detection status"""
    return {
        "detected_objects": video_processor.get_detected_objects() or [],
        "fps": system_state.metrics.get('fps', 0)
    }


@app.get("/api/clips/download/{clip_id}")
async def download_clip(clip_id: str):
    """Download a clip"""
    clip_path = Path(f"data/clips/{clip_id}.mp4")
    if clip_path.exists():
        return FileResponse(
            clip_path,
            media_type="video/mp4",
            filename=f"{clip_id}.mp4",
            headers={"Content-Disposition": f"attachment; filename={clip_id}.mp4"}
        )
    raise HTTPException(status_code=404, detail="Clip not found")


# ==================== WEBSOCKET ENDPOINT ====================

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            try:
                message = json.loads(data)
                command = message.get('command')
                
                if command == 'start':
                    if not system_state.running:
                        system_state.running = True
                        await websocket.send_json({
                            'type': 'system_status',
                            'data': {'running': True}
                        })
                        logger.info("System started via WebSocket")
                
                elif command == 'stop':
                    if system_state.running:
                        system_state.running = False
                        await websocket.send_json({
                            'type': 'system_status',
                            'data': {'running': False}
                        })
                        logger.info("System stopped via WebSocket")
                
                elif command == 'ping':
                    await websocket.send_json({
                        'type': 'pong',
                        'timestamp': datetime.now().isoformat()
                    })
                
                elif command == 'get_anomalies':
                    anomalies = system_state.anomalies[-50:] if system_state.anomalies else []
                    await websocket.send_json({
                        'type': 'anomalies',
                        'data': anomalies
                    })
                
                elif command == 'get_metrics':
                    await websocket.send_json({
                        'type': 'metrics',
                        'data': system_state.metrics
                    })
                
                elif command == 'get_status':
                    await websocket.send_json({
                        'type': 'status',
                        'data': {
                            'running': system_state.running,
                            'connections': len(system_state.active_connections),
                            'anomalies': len(system_state.anomalies),
                            'metrics': system_state.metrics,
                            'detected_objects': video_processor.get_detected_objects() or []
                        }
                    })
                    
            except json.JSONDecodeError:
                logger.warning(f"Invalid JSON: {data}")
            except Exception as e:
                logger.error(f"Error processing message: {e}")
                
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        manager.disconnect(websocket)


# ==================== RUN SERVER ====================

if __name__ == "__main__":
    uvicorn.run(
        "app:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
        log_level="info"
    )