# Audio-Visual Sensor Fusion System

An academic prototype that combines live camera observations and microphone features to flag potential anomalies, produce event clips, and display system activity in a React dashboard.

## Case study objectives

| Requirement | Implementation |
| --- | --- |
| Display visual and audio data | OpenCV camera frames, YOLO object detection, PyAudio and Librosa features, React live feed and audio visualization |
| Sensor fusion | Six-state Kalman filter with four-dimensional observations, prediction and correction using FilterPy |
| Dashboard and auto-generated suspicious-event clips | FastAPI REST and WebSocket updates, React dashboard, anomaly history, OpenCV video writer and thumbnails |
| Automated alerts | Dashboard and console notifications, optional SMTP email and Twilio SMS integrations |

## Architecture

```mermaid
flowchart TD
    V[Camera] --> O[OpenCV and YOLO]
    A[Microphone] --> F[PyAudio and Librosa]
    O --> K[Kalman filter]
    F --> K
    K --> D[Anomaly detector]
    D --> C[Event clips]
    D --> N[Alert channels]
    D --> P[PostgreSQL]
    O --> B[FastAPI]
    F --> B
    D --> B
    C --> B
    P --> B
    B --> R[React dashboard via REST and WebSocket]
```

The anomaly detector uses Isolation Forest, statistical z-scores and object-based rules. The fusion implementation combines the latest visual center coordinates and audio features (mean MFCC and spectral centroid), and exposes its estimated state, covariance, Kalman gain and innovation.

## Repository structure

```
backend/
  app.py                   FastAPI entry point and sensor processing loop
  config/config.yaml       Reference configuration
  models/                  Model loader support
  src/                     Processing, fusion, anomalies, clips, alerts and database
  requirements.txt         Original dependency manifest
  requirements-fixed.txt   Alternate pinned dependency manifest
frontend/frontend/
  src/                     React dashboard, components, hooks and services
  package.json             JavaScript dependencies and scripts
  package-lock.json        Locked dependency versions
  vite.config.js           Local API and WebSocket proxy
```

## Local setup

### Prerequisites

- Python 3.11 is a suggested starting point for the older pinned dependencies; the archived environment used Python 3.12.6. Compatibility of the manifests has not been tested on a clean installation.
- A current Node.js LTS release compatible with the Vite version in the package manifest.
- PostgreSQL running locally, with a database named `sensor_fusion_db` and a user allowed to create tables.
- A working webcam and microphone connected to the computer running the backend.
- PortAudio system libraries may be needed to install PyAudio. Network access may be needed for the first YOLO model download.

### Backend (Windows PowerShell)

From the repository root:

```powershell
Set-Location backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements-fixed.txt
Copy-Item .env.example .env
```

Edit the local `.env` and replace `YOUR_PASSWORD` with the correct PostgreSQL credentials. Create the database before starting the application. The database module attempts to initialize its tables during import. The video processor attempts to download the standard YOLOv8n model if local weights are absent.

```powershell
python -m uvicorn app:app --host 127.0.0.1 --port 8000
```

API documentation is available locally at `http://127.0.0.1:8000/docs`.

### Frontend

In a second terminal, from the repository root:

```powershell
Set-Location frontend/frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/ws` to the backend. Use the dashboard controls to start monitoring. Review the live feed, anomaly history and generated clips.

### Alerts

Dashboard and console alerts are enabled by default. Email and SMS require personal local configuration. Set the relevant enable flag, credentials and recipient list in the backend `.env`, then select the desired alert channel in the dashboard. Only configure recipients who have agreed to receive test notifications.

## Privacy, limitations and validation

- This is a local coursework prototype. Camera and microphone access, processing accuracy, end-to-end alerts and dependency installation require live testing.
- The supplied Kalman implementation uses fixed initial weights and a measurement matrix whose fourth row is zero. The spectral centroid is present in the measurement vector but is not independently mapped to a state component. Treat fusion confidence as a heuristic.
- Generated clips contain annotated video frames. The current implementation buffers audio but does not mux an audio track into the exported video.
- Anomaly scores are indications for human review, not proof of suspicious behavior.
- The API does not implement production-grade authentication or access control. The provided default admin seed was removed and local-only server binding is recommended. Never expose the service directly to the public internet.
- The original dependency folders, local configurations, captured clips, thumbnails, logs and downloadable weights are intentionally omitted. The original capture data is not needed to reproduce the source layout.
- Python source syntax and configuration files were checked during repository preparation; full runtime behavior was not verified.

Use the application only with permission to process the camera and microphone feeds.
