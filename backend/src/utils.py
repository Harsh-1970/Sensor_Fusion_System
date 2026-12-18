"""
Utility Functions
"""

import os
import json
import base64
import cv2
import numpy as np
from datetime import datetime
from pathlib import Path
import logging

logger = logging.getLogger(__name__)


def ensure_directory(path):
    """Ensure directory exists, create if not"""
    Path(path).mkdir(parents=True, exist_ok=True)
    return path


def frame_to_base64(frame):
    """Convert OpenCV frame to base64 string"""
    if frame is None:
        return None
    _, buffer = cv2.imencode('.jpg', frame)
    return base64.b64encode(buffer).decode('utf-8')


def base64_to_frame(base64_string):
    """Convert base64 string to OpenCV frame"""
    if base64_string is None:
        return None
    img_data = base64.b64decode(base64_string)
    np_arr = np.frombuffer(img_data, np.uint8)
    return cv2.imdecode(np_arr, cv2.IMREAD_COLOR)


def get_timestamp():
    """Get current timestamp as ISO format string"""
    return datetime.now().isoformat()


def format_duration(seconds):
    """Format duration in seconds to HH:MM:SS"""
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    seconds = int(seconds % 60)
    return f"{hours:02d}:{minutes:02d}:{seconds:02d}"


def get_file_size(filepath):
    """Get file size in human readable format"""
    try:
        size = os.path.getsize(filepath)
        for unit in ['B', 'KB', 'MB', 'GB']:
            if size < 1024.0:
                return f"{size:.1f} {unit}"
            size /= 1024.0
        return f"{size:.1f} TB"
    except:
        return "0 B"


def save_json(data, filepath):
    """Save data to JSON file"""
    try:
        ensure_directory(os.path.dirname(filepath))
        with open(filepath, 'w') as f:
            json.dump(data, f, indent=2, default=str)
        return True
    except Exception as e:
        logger.error(f"Error saving JSON: {e}")
        return False


def load_json(filepath):
    """Load data from JSON file"""
    try:
        if os.path.exists(filepath):
            with open(filepath, 'r') as f:
                return json.load(f)
        return None
    except Exception as e:
        logger.error(f"Error loading JSON: {e}")
        return None


def generate_id(prefix="ID"):
    """Generate unique ID with timestamp"""
    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
    return f"{prefix}-{timestamp}"


def calculate_fps(processing_times):
    """Calculate FPS from processing times"""
    if not processing_times:
        return 0
    avg_time = sum(processing_times) / len(processing_times)
    return 1.0 / avg_time if avg_time > 0 else 0


def resize_frame(frame, width=None, height=None):
    """Resize frame maintaining aspect ratio"""
    if frame is None:
        return None
        
    h, w = frame.shape[:2]
    if width is None and height is None:
        return frame
        
    if width is None:
        ratio = height / h
        new_width = int(w * ratio)
        return cv2.resize(frame, (new_width, height))
    elif height is None:
        ratio = width / w
        new_height = int(h * ratio)
        return cv2.resize(frame, (width, new_height))
    else:
        return cv2.resize(frame, (width, height))


def draw_text(frame, text, position, color=(0, 255, 0), size=0.5):
    """Draw text on frame"""
    if frame is None:
        return frame
    cv2.putText(frame, text, position, cv2.FONT_HERSHEY_SIMPLEX, size, color, 2)
    return frame