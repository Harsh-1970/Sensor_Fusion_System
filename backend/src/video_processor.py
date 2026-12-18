"""
Video Processing Module - OpenCV + YOLO with Object Detection
"""

import cv2
import numpy as np
from ultralytics import YOLO
import logging
from pathlib import Path
import time

logger = logging.getLogger(__name__)


class VideoProcessor:
    def __init__(self, model_path='models/yolov8n.pt'):
        """Initialize video processor with YOLO model"""
        self.model_path = model_path
        self.model = None
        self.confidence_threshold = 0.5
        
        # COCO Class names for YOLO
        self.class_names = {
            0: 'person', 1: 'bicycle', 2: 'car', 3: 'motorcycle', 4: 'airplane',
            5: 'bus', 6: 'train', 7: 'truck', 8: 'boat', 9: 'traffic light',
            10: 'fire hydrant', 11: 'stop sign', 12: 'parking meter', 13: 'bench',
            14: 'bird', 15: 'cat', 16: 'dog', 17: 'horse', 18: 'sheep', 19: 'cow',
            20: 'elephant', 21: 'bear', 22: 'zebra', 23: 'giraffe', 24: 'backpack',
            25: 'umbrella', 26: 'handbag', 27: 'tie', 28: 'suitcase', 29: 'frisbee',
            30: 'skis', 31: 'snowboard', 32: 'sports ball', 33: 'kite', 34: 'baseball bat',
            35: 'baseball glove', 36: 'skateboard', 37: 'surfboard', 38: 'tennis racket',
            39: 'bottle', 40: 'wine glass', 41: 'cup', 42: 'fork', 43: 'knife',
            44: 'spoon', 45: 'bowl', 46: 'banana', 47: 'apple', 48: 'sandwich',
            49: 'orange', 50: 'broccoli', 51: 'carrot', 52: 'hot dog', 53: 'pizza',
            54: 'donut', 55: 'cake', 56: 'chair', 57: 'couch', 58: 'potted plant',
            59: 'bed', 60: 'dining table', 61: 'toilet', 62: 'tv', 63: 'laptop',
            64: 'mouse', 65: 'remote', 66: 'keyboard', 67: 'cell phone', 68: 'microwave',
            69: 'oven', 70: 'toaster', 71: 'sink', 72: 'refrigerator', 73: 'book',
            74: 'clock', 75: 'vase', 76: 'scissors', 77: 'teddy bear', 78: 'hair drier',
            79: 'toothbrush'
        }
        
        # Classes to track as anomalies (customize this list)
        self.classes_of_interest = [0, 1, 2, 3, 5, 7]  # person, bicycle, car, motorcycle, bus, truck
        
        # Objects to track as anomalies (you can customize this list)
        self.tracked_objects = [
            'person',      # Track people
            'car',         # Track cars
            'truck',       # Track trucks
            'bus',         # Track buses
            'motorcycle',  # Track motorcycles
            'bicycle',     # Track bicycles
            'dog',         # Track dogs
            'cat',         # Track cats
            'bear',        # Track bears
            'elephant',    # Track elephants
            'knife',       # Track knives
            'scissors',    # Track scissors
            'bottle',      # Track bottles
            'laptop',      # Track laptops
            'cell phone',  # Track cell phones
            'backpack',    # Track backpacks
            'handbag',     # Track handbags
            'suitcase',    # Track suitcases
            'umbrella'     # Track umbrellas
        ]
        
        self.processing_times = []
        self.fps = 0
        self.detected_objects = []  # Track currently detected objects
        self.last_detections = []   # Track last frame detections
        self.load_model()
        logger.info("Video Processor initialized")
    
    def load_model(self):
        """Load YOLO model"""
        try:
            if Path(self.model_path).exists():
                self.model = YOLO(self.model_path)
                logger.info(f"Model loaded from {self.model_path}")
            else:
                logger.info("Downloading YOLO model...")
                self.model = YOLO('yolov8n.pt')
                Path(self.model_path).parent.mkdir(parents=True, exist_ok=True)
                self.model.save(self.model_path)
                logger.info(f"Model downloaded to {self.model_path}")
        except Exception as e:
            logger.error(f"Error loading model: {e}")
            self.model = None
    
    def get_object_name(self, class_id):
        """Get object name from class ID"""
        return self.class_names.get(class_id, f"Unknown-{class_id}")
    
    def is_tracked_object(self, object_name):
        """Check if object is in tracked list"""
        return object_name in self.tracked_objects
    
    def get_tracked_objects(self, detections):
        """Get list of tracked objects from detections"""
        tracked = []
        for det in detections:
            object_name = det.get('name', '')
            if self.is_tracked_object(object_name):
                tracked.append(object_name)
        return list(set(tracked))  # Remove duplicates
    
    def process_frame(self, frame):
        """Process video frame with object detection"""
        if frame is None or self.model is None:
            return frame, []
        
        start_time = time.time()
        
        try:
            results = self.model(frame, conf=self.confidence_threshold, verbose=False)
            detections = []
            detected_names = []
            
            for r in results:
                boxes = r.boxes
                if boxes is not None:
                    for box in boxes:
                        x1, y1, x2, y2 = box.xyxy[0].tolist()
                        conf = float(box.conf[0])
                        cls = int(box.cls[0])
                        
                        # Get object name
                        object_name = self.get_object_name(cls)
                        
                        # Add to detections
                        detection = {
                            'bbox': [x1, y1, x2, y2],
                            'confidence': conf,
                            'class': cls,
                            'name': object_name,
                            'center': [(x1 + x2) / 2, (y1 + y2) / 2],
                            'area': (x2 - x1) * (y2 - y1),
                            'is_tracked': self.is_tracked_object(object_name)
                        }
                        detections.append(detection)
                        detected_names.append(object_name)
            
            # Store detected objects
            self.last_detections = detections
            self.detected_objects = list(set(detected_names))
            
            # Annotate frame with object names
            annotated_frame = self.annotate_frame(frame.copy(), detections)
            
            # Update FPS
            processing_time = time.time() - start_time
            self.processing_times.append(processing_time)
            if len(self.processing_times) > 30:
                self.processing_times = self.processing_times[-30:]
            self.fps = 1.0 / (sum(self.processing_times) / len(self.processing_times)) if self.processing_times else 0
            
            return annotated_frame, detections
            
        except Exception as e:
            logger.error(f"Error processing frame: {e}")
            return frame, []
    
    def annotate_frame(self, frame, detections):
        """Annotate frame with object names and bounding boxes"""
        if frame is None or not detections:
            return frame
        
        for det in detections:
            x1, y1, x2, y2 = det['bbox']
            conf = det['confidence']
            name = det.get('name', 'Unknown')
            is_tracked = det.get('is_tracked', False)
            
            # Choose color based on tracked status
            if is_tracked:
                color = (0, 0, 255)  # Red for tracked objects
                thickness = 2
            else:
                color = (0, 255, 0)  # Green for other objects
                thickness = 1
            
            # Draw rectangle
            cv2.rectangle(frame, (int(x1), int(y1)), (int(x2), int(y2)), color, thickness)
            
            # Draw label with object name and confidence
            label = f"{name}: {conf:.2f}"
            if is_tracked:
                label = f"TRACKED: {label}"
            
            # Get text size for background
            (text_width, text_height), baseline = cv2.getTextSize(
                label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1
            )
            
            # Draw background for text
            cv2.rectangle(
                frame,
                (int(x1), int(y1) - text_height - 10),
                (int(x1) + text_width, int(y1)),
                color,
                -1
            )
            
            # Draw text
            cv2.putText(
                frame, label,
                (int(x1), int(y1) - 5),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                (255, 255, 255),
                1
            )
        
        return frame
    
    def get_detected_objects(self):
        """Get list of currently detected objects"""
        return self.detected_objects
    
    def get_tracked_detections(self):
        """Get detections that are in the tracked objects list"""
        tracked = []
        for det in self.last_detections:
            if det.get('is_tracked', False):
                tracked.append(det)
        return tracked
    
    def get_performance_stats(self):
        """Get performance statistics"""
        return {
            'fps': round(self.fps, 1),
            'avg_processing_time': round(sum(self.processing_times) / len(self.processing_times) * 1000, 2) if self.processing_times else 0,
            'model_loaded': self.model is not None,
            'detected_objects': self.detected_objects,
            'tracked_objects': self.get_tracked_detections()
        }