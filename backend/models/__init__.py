"""
Models Directory - Contains ML models for the Sensor Fusion System
"""

import os
from pathlib import Path

# Model paths
MODELS_DIR = Path(__file__).parent
YOLO_MODEL_PATH = MODELS_DIR / "yolov8n.pt"

# Model configurations
MODEL_CONFIGS = {
    'yolov8n': {
        'path': YOLO_MODEL_PATH,
        'name': 'YOLOv8 Nano',
        'type': 'object_detection',
        'classes': 80,
        'input_size': (640, 640)
    }
}

def get_model_path(model_name: str = 'yolov8n') -> Path:
    """Get model file path"""
    if model_name in MODEL_CONFIGS:
        return MODEL_CONFIGS[model_name]['path']
    return YOLO_MODEL_PATH

def check_model_exists(model_name: str = 'yolov8n') -> bool:
    """Check if model file exists"""
    model_path = get_model_path(model_name)
    return model_path.exists()

def get_model_info(model_name: str = 'yolov8n') -> dict:
    """Get model information"""
    return MODEL_CONFIGS.get(model_name, {})

__all__ = [
    'MODELS_DIR',
    'YOLO_MODEL_PATH',
    'MODEL_CONFIGS',
    'get_model_path',
    'check_model_exists',
    'get_model_info'
]