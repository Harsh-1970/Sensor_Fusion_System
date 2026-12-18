"""
Audio Processing Module - Librosa + PyAudio
"""

import numpy as np
import librosa
import pyaudio
import logging
from collections import deque
import time

logger = logging.getLogger(__name__)


class AudioProcessor:
    def __init__(self, sample_rate=16000, chunk_size=1024, channels=1):
        """Initialize audio processor"""
        self.sample_rate = sample_rate
        self.chunk_size = chunk_size
        self.channels = channels
        
        self.audio_buffer = deque(maxlen=100)
        self.feature_buffer = deque(maxlen=100)
        
        self.p = None
        self.stream = None
        self.is_streaming = False
        self.feature_extraction_time = 0
        
        logger.info("Audio Processor initialized")
    
    def start_stream(self):
        """Start audio stream"""
        try:
            self.p = pyaudio.PyAudio()
            self.stream = self.p.open(
                format=pyaudio.paInt16,
                channels=self.channels,
                rate=self.sample_rate,
                input=True,
                frames_per_buffer=self.chunk_size
            )
            self.is_streaming = True
            logger.info("✅ Audio stream started")
            return self.stream
        except Exception as e:
            logger.error(f"❌ Error starting audio stream: {e}")
            return None
    
    def stop_stream(self):
        """Stop audio stream"""
        try:
            if self.stream:
                self.stream.stop_stream()
                self.stream.close()
            if self.p:
                self.p.terminate()
            self.is_streaming = False
            logger.info("Audio stream stopped")
        except Exception as e:
            logger.error(f"Error stopping audio stream: {e}")
    
    def read_chunk(self):
        """Read audio chunk from stream"""
        if self.stream is None or not self.is_streaming:
            return None
        
        try:
            data = self.stream.read(self.chunk_size, exception_on_overflow=False)
            audio_data = np.frombuffer(data, dtype=np.int16).astype(np.float32) / 32768.0
            self.audio_buffer.append(audio_data)
            return audio_data
        except Exception as e:
            logger.error(f"Error reading audio: {e}")
            return None
    
    def extract_features(self, audio_data):
        """Extract audio features"""
        if audio_data is None or len(audio_data) == 0:
            return None
        
        start_time = time.time()
        
        try:
            if len(audio_data) < 512:
                audio_data = np.pad(audio_data, (0, 512 - len(audio_data)))
            
            # MFCC features
            mfccs = librosa.feature.mfcc(y=audio_data, sr=self.sample_rate, n_mfcc=13)
            mfccs_mean = np.mean(mfccs, axis=1)
            mfccs_std = np.std(mfccs, axis=1)
            
            # Spectral features
            spectral_centroids = librosa.feature.spectral_centroid(y=audio_data, sr=self.sample_rate)
            spectral_bandwidth = librosa.feature.spectral_bandwidth(y=audio_data, sr=self.sample_rate)
            spectral_rolloff = librosa.feature.spectral_rolloff(y=audio_data, sr=self.sample_rate)
            
            # RMS energy
            rms = librosa.feature.rms(y=audio_data)
            
            # Zero crossing rate
            zcr = librosa.feature.zero_crossing_rate(audio_data)
            
            # Energy
            energy = np.sum(audio_data ** 2)
            max_amplitude = np.max(np.abs(audio_data))
            
            features = {
                'mfcc_mean': mfccs_mean.tolist(),
                'mfcc_std': mfccs_std.tolist(),
                'spectral_centroid': float(np.mean(spectral_centroids)),
                'spectral_bandwidth': float(np.mean(spectral_bandwidth)),
                'spectral_rolloff': float(np.mean(spectral_rolloff)),
                'rms_energy': float(np.mean(rms)),
                'zcr': float(np.mean(zcr)),
                'energy': float(energy),
                'max_amplitude': float(max_amplitude)
            }
            
            self.feature_buffer.append(features)
            self.feature_extraction_time = time.time() - start_time
            
            return features
            
        except Exception as e:
            logger.error(f"Error extracting audio features: {e}")
            return None
    
    def get_audio_level(self):
        """Get current audio level"""
        if not self.audio_buffer:
            return 0
        recent = np.concatenate(list(self.audio_buffer)[-10:]) if len(self.audio_buffer) >= 10 else np.concatenate(list(self.audio_buffer))
        return np.sqrt(np.mean(recent ** 2))
    
    def get_performance_stats(self):
        """Get performance statistics"""
        return {
            'buffer_size': len(self.audio_buffer),
            'feature_extraction_time': round(self.feature_extraction_time * 1000, 2),
            'is_streaming': self.is_streaming,
            'sample_rate': self.sample_rate
        }