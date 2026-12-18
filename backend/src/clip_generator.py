"""
Clip Generator for Suspicious Activities - Saves Actual Video Files
"""

import os
import cv2
import logging
import numpy as np
from datetime import datetime
from pathlib import Path
from typing import Dict, Any, List, Optional
import time

from .utils import ensure_directory

logger = logging.getLogger(__name__)


class ClipGenerator:
    def __init__(self, storage_path='data/clips', duration=5, pre_roll=3):
        """Initialize clip generator - Minimum 5 seconds video"""
        self.storage_path = storage_path
        self.duration = max(5, duration)  # Ensure minimum 5 seconds
        self.pre_roll = pre_roll
        self.clip_count = 0
        self.frame_buffer = []
        self.audio_buffer = []
        
        # Ensure storage directory exists
        ensure_directory(storage_path)
        logger.info(f"Clip Generator initialized (storage: {storage_path}, duration: {self.duration}s)")
    
    def add_frame(self, frame):
        """Add frame to buffer for clip generation"""
        if frame is not None:
            self.frame_buffer.append(frame.copy())
            max_frames = (self.duration + self.pre_roll) * 30
            if len(self.frame_buffer) > max_frames:
                self.frame_buffer = self.frame_buffer[-max_frames:]
    
    def add_audio(self, audio_data):
        """Add audio to buffer"""
        if audio_data is not None:
            self.audio_buffer.append(audio_data)
            max_frames = (self.duration + self.pre_roll) * 30
            if len(self.audio_buffer) > max_frames:
                self.audio_buffer = self.audio_buffer[-max_frames:]
    
    def generate_clip(self, frame, audio_data, anomaly: Dict[str, Any]) -> Optional[str]:
        """Generate video clip for anomaly - Minimum 5 seconds video"""
        try:
            # Generate unique clip ID
            timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
            clip_id = f"CLIP-{timestamp}-{self.clip_count:04d}"
            self.clip_count += 1
            
            filename = f"{clip_id}.mp4"
            filepath = os.path.join(self.storage_path, filename)
            
            logger.info(f"Generating video clip: {clip_id} (Minimum 5 seconds)")
            
            # Get frames for video (minimum 5 seconds = 150 frames at 30fps)
            frames = self._get_clip_frames(frame, anomaly)
            
            if not frames:
                logger.warning("No frames available, creating 5-second video with single frame")
                frames = [self._create_annotated_frame(frame, anomaly, clip_id)] * 150
            
            # Ensure minimum 150 frames (5 seconds at 30fps)
            if len(frames) < 150:
                last_frame = frames[-1] if frames else self._create_annotated_frame(frame, anomaly, clip_id)
                while len(frames) < 150:
                    frames.append(last_frame.copy())
            
            # Save as video
            success = self._save_video_file(frames, filepath)
            
            if success:
                # Save thumbnail (first frame)
                self._save_thumbnail(frames[0], clip_id)
                file_size = os.path.getsize(filepath) if os.path.exists(filepath) else 0
                logger.info(f"Video clip saved: {filepath} ({file_size} bytes, {len(frames)} frames)")
                return clip_id
            else:
                logger.error(f"Failed to save video: {filepath}")
                # Try saving as image as fallback
                img_path = filepath.replace('.mp4', '.jpg')
                if cv2.imwrite(img_path, frames[0]):
                    logger.info(f"Saved as image fallback: {img_path}")
                    return clip_id
                return None
                
        except Exception as e:
            logger.error(f"Error generating clip: {e}")
            return None
    
    def _get_clip_frames(self, current_frame, anomaly) -> List[np.ndarray]:
        """Get frames for the clip from buffer - Minimum 5 seconds"""
        frames = []
        
        # If we have buffered frames, use them
        if len(self.frame_buffer) > 0:
            # Get pre-roll frames (before current)
            pre_frames = self.frame_buffer[-30:] if len(self.frame_buffer) >= 30 else self.frame_buffer
            
            # Add pre-roll frames
            for f in pre_frames:
                annotated = self._create_annotated_frame(f, anomaly, None)
                frames.append(annotated)
            
            # Add current frame
            if current_frame is not None:
                annotated = self._create_annotated_frame(current_frame, anomaly, None)
                frames.append(annotated)
            
            # Add post-roll frames (repeat last frame)
            for _ in range(30):  # 1 second post-roll
                if frames:
                    frames.append(frames[-1].copy())
        
        # Ensure minimum 150 frames (5 seconds)
        if len(frames) < 150:
            # If we have some frames, repeat the last frame
            if frames:
                last_frame = frames[-1].copy()
                while len(frames) < 150:
                    frames.append(last_frame.copy())
            else:
                # No frames at all, create from current frame
                base_frame = self._create_annotated_frame(current_frame, anomaly, None)
                for _ in range(150):
                    frames.append(base_frame.copy())
        
        return frames
    
    def _create_annotated_frame(self, frame, anomaly, clip_id):
        """Create annotated frame with anomaly information"""
        # Create frame if None
        if frame is None:
            frame = np.zeros((480, 640, 3), dtype=np.uint8)
            cv2.putText(frame, "No Video Feed", (200, 240), 
                       cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)
        
        # Ensure correct format and type
        if not isinstance(frame, np.ndarray):
            frame = np.array(frame, dtype=np.uint8)
        
        if len(frame.shape) == 2:
            frame = cv2.cvtColor(frame, cv2.COLOR_GRAY2BGR)
        
        # Resize to standard size
        if frame.shape[:2] != (480, 640):
            frame = cv2.resize(frame, (640, 480))
        
        # Create annotated frame
        annotated = frame.copy()
        
        # Draw semi-transparent overlay for text
        overlay = annotated.copy()
        cv2.rectangle(overlay, (10, 10), (550, 200), (0, 0, 0), -1)
        cv2.addWeighted(overlay, 0.6, annotated, 0.4, 0, annotated)
        
        # Add text with anomaly info
        font = cv2.FONT_HERSHEY_SIMPLEX
        color_white = (255, 255, 255)
        color_red = (0, 0, 255)
        color_yellow = (0, 255, 255)
        color_green = (0, 255, 0)
        color_cyan = (255, 255, 0)
        
        # Border
        cv2.rectangle(annotated, (5, 5), (annotated.shape[1] - 5, annotated.shape[0] - 5), 
                     (0, 0, 255), 2)
        
        # Anomaly Type
        anomaly_type = anomaly.get('type', 'Unknown')
        cv2.putText(annotated, f"ANOMALY: {anomaly_type}", (20, 45), 
                   font, 0.7, color_red, 2)
        
        # Confidence
        confidence = anomaly.get('confidence', 0)
        cv2.putText(annotated, f"Confidence: {confidence:.2f}%", (20, 75), 
                   font, 0.6, color_yellow, 2)
        
        # Description
        description = anomaly.get('description', '')
        if len(description) > 40:
            description = description[:40] + '...'
        cv2.putText(annotated, f"Description: {description}", (20, 105), 
                   font, 0.5, color_white, 1)
        
        # Time
        cv2.putText(annotated, f"Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", (20, 135), 
                   font, 0.5, color_white, 1)
        
        # Detected Objects
        detected_objects = anomaly.get('detected_objects', [])
        if detected_objects:
            obj_text = f"Objects: {', '.join(detected_objects[:5])}"
            cv2.putText(annotated, obj_text, (20, 165), 
                       font, 0.5, color_green, 1)
        else:
            cv2.putText(annotated, "Objects: None", (20, 165), 
                       font, 0.5, color_green, 1)
        
        # Clip ID
        if clip_id:
            cv2.putText(annotated, f"ID: {clip_id}", (annotated.shape[1] - 200, 30), 
                       font, 0.5, color_cyan, 1)
        
        # Frame counter (will be updated during video creation)
        cv2.putText(annotated, "Frame: 0/150", (annotated.shape[1] - 150, 60), 
                   font, 0.4, color_white, 1)
        
        # Duration badge
        cv2.putText(annotated, f"Duration: {self.duration}s", (annotated.shape[1] - 150, 90), 
                   font, 0.4, color_white, 1)
        
        return annotated
    
    def _save_video_file(self, frames: List[np.ndarray], filepath: str) -> bool:
        """Save frames as video file - Minimum 5 seconds"""
        try:
            if not frames:
                logger.error("No frames to save")
                return False
            
            height, width = frames[0].shape[:2]
            
            # Ensure we have at least 150 frames (5 seconds at 30fps)
            if len(frames) < 150:
                logger.warning(f"Only {len(frames)} frames, adding duplicates to reach 150")
                last_frame = frames[-1].copy()
                while len(frames) < 150:
                    frames.append(last_frame.copy())
            
            # Try different codecs
            codecs = [
                cv2.VideoWriter_fourcc(*'mp4v'),
                cv2.VideoWriter_fourcc(*'avc1'),
                cv2.VideoWriter_fourcc(*'X264'),
            ]
            
            success = False
            for fourcc in codecs:
                try:
                    out = cv2.VideoWriter(filepath, fourcc, 30.0, (width, height))
                    if out.isOpened():
                        # Write all frames with frame counter
                        for i, frame in enumerate(frames):
                            # Add frame counter to frame
                            temp_frame = frame.copy()
                            cv2.putText(temp_frame, f"Frame: {i+1}/{len(frames)}", 
                                       (temp_frame.shape[1] - 150, 60), 
                                       cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255, 255, 255), 1)
                            out.write(temp_frame)
                        out.release()
                        
                        # Verify file was created
                        if os.path.exists(filepath) and os.path.getsize(filepath) > 0:
                            success = True
                            break
                except Exception as e:
                    logger.warning(f"Codec failed: {e}")
                    continue
            
            if not success:
                # Try saving as AVI as fallback
                avi_path = filepath.replace('.mp4', '.avi')
                out = cv2.VideoWriter(avi_path, cv2.VideoWriter_fourcc(*'XVID'), 30.0, (width, height))
                if out.isOpened():
                    for i, frame in enumerate(frames):
                        temp_frame = frame.copy()
                        cv2.putText(temp_frame, f"Frame: {i+1}/{len(frames)}", 
                                   (temp_frame.shape[1] - 150, 60), 
                                   cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255, 255, 255), 1)
                        out.write(temp_frame)
                    out.release()
                    if os.path.exists(avi_path) and os.path.getsize(avi_path) > 0:
                        # Rename to mp4
                        os.rename(avi_path, filepath)
                        success = True
            
            if success and os.path.exists(filepath) and os.path.getsize(filepath) > 0:
                return True
            else:
                logger.error(f"Failed to create video file: {filepath}")
                return False
                
        except Exception as e:
            logger.error(f"Error saving video: {e}")
            return False
    
    def _save_thumbnail(self, frame, clip_id):
        """Save thumbnail image"""
        try:
            if frame is None:
                frame = np.zeros((480, 640, 3), dtype=np.uint8)
            
            thumbnail_path = os.path.join(self.storage_path, f"{clip_id}_thumb.jpg")
            
            # Add text to thumbnail
            thumb_frame = frame.copy()
            cv2.putText(thumb_frame, f"Clip: {clip_id}", (10, 30), 
                       cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
            cv2.putText(thumb_frame, f"Time: {datetime.now().strftime('%Y-%m-%d %H:%M')}", (10, 55), 
                       cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255, 255, 255), 1)
            cv2.putText(thumb_frame, f"Duration: {self.duration}s", (10, 75), 
                       cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255, 255, 255), 1)
            
            cv2.imwrite(thumbnail_path, thumb_frame)
            logger.info(f"Thumbnail saved: {thumbnail_path}")
            return True
        except Exception as e:
            logger.error(f"Error saving thumbnail: {e}")
            return False
    
    def get_clip_info(self, clip_id: str) -> Optional[Dict[str, Any]]:
        """Get clip information"""
        clip_path = os.path.join(self.storage_path, f"{clip_id}.mp4")
        if os.path.exists(clip_path):
            return {
                'clip_id': clip_id,
                'path': clip_path,
                'size': os.path.getsize(clip_path),
                'duration': self.duration,
                'created': datetime.fromtimestamp(os.path.getctime(clip_path)).isoformat()
            }
        return None

    def get_all_clips(self) -> List[Dict[str, Any]]:
        """Get all clips"""
        clips = []
        clip_dir = Path(self.storage_path)
        if clip_dir.exists():
            for clip_file in sorted(clip_dir.glob("*.mp4"), key=lambda x: x.stat().st_ctime, reverse=True):
                clip_id = clip_file.stem
                thumb_path = clip_dir / f"{clip_id}_thumb.jpg"
                clips.append({
                    'clip_id': clip_id,
                    'filename': clip_file.name,
                    'file_size': clip_file.stat().st_size,
                    'duration': self.duration,
                    'event_type': 'Suspicious Activity',
                    'confidence': 0.8,
                    'views': 0,
                    'created_at': datetime.fromtimestamp(clip_file.stat().st_ctime).isoformat(),
                    'thumbnail': thumb_path.exists()
                })
        return clips

    def get_clip_count(self) -> int:
        """Get total number of clips"""
        clip_dir = Path(self.storage_path)
        if clip_dir.exists():
            return len(list(clip_dir.glob("*.mp4")))
        return 0

    def get_clip_path(self, clip_id: str) -> Optional[str]:
        """Get clip file path"""
        clip_path = os.path.join(self.storage_path, f"{clip_id}.mp4")
        if os.path.exists(clip_path):
            return clip_path
        return None

    def delete_clip(self, clip_id: str) -> bool:
        """Delete a clip and its thumbnail"""
        try:
            clip_path = os.path.join(self.storage_path, f"{clip_id}.mp4")
            thumb_path = os.path.join(self.storage_path, f"{clip_id}_thumb.jpg")
            
            deleted = False
            if os.path.exists(clip_path):
                os.remove(clip_path)
                deleted = True
            if os.path.exists(thumb_path):
                os.remove(thumb_path)
            
            return deleted
        except Exception as e:
            logger.error(f"Error deleting clip {clip_id}: {e}")
            return False

    def clean_old_clips(self, days: int = 30) -> int:
        """Delete clips older than specified days"""
        try:
            clip_dir = Path(self.storage_path)
            if not clip_dir.exists():
                return 0
            
            cutoff_time = datetime.now().timestamp() - (days * 24 * 60 * 60)
            deleted = 0
            
            for clip_file in clip_dir.glob("*.mp4"):
                if clip_file.stat().st_ctime < cutoff_time:
                    # Delete video file
                    clip_file.unlink()
                    # Delete thumbnail if exists
                    thumb_path = clip_dir / f"{clip_file.stem}_thumb.jpg"
                    if thumb_path.exists():
                        thumb_path.unlink()
                    deleted += 1
            
            logger.info(f"Cleaned up {deleted} old clips")
            return deleted
        except Exception as e:
            logger.error(f"Error cleaning old clips: {e}")
            return 0