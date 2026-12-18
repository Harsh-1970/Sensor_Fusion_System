"""
Alert System for Notifications with Email Support
"""

import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime
from typing import List, Dict, Any
import os
from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger(__name__)


class AlertSystem:
    def __init__(self):
        """Initialize alert system with email configuration from .env"""
        self.alert_history = []
        
        # Email configuration from .env
        self.email_enabled = os.getenv('EMAIL_ALERTS_ENABLED', 'false').lower() == 'true'
        self.smtp_host = os.getenv('SMTP_HOST', 'smtp.gmail.com')
        self.smtp_port = int(os.getenv('SMTP_PORT', 587))
        self.smtp_username = os.getenv('SMTP_USER', '')
        self.smtp_password = os.getenv('SMTP_PASSWORD', '')
        
        # Parse email recipients (comma separated)
        recipients_str = os.getenv('ALERT_EMAIL_RECIPIENTS', '')
        self.alert_email_recipients = [r.strip() for r in recipients_str.split(',') if r.strip()]
        
        # SMS configuration from .env
        self.sms_enabled = os.getenv('SMS_ALERTS_ENABLED', 'false').lower() == 'true'
        self.twilio_account_sid = os.getenv('TWILIO_ACCOUNT_SID', '')
        self.twilio_auth_token = os.getenv('TWILIO_AUTH_TOKEN', '')
        self.twilio_phone_number = os.getenv('TWILIO_PHONE_NUMBER', '')
        
        # Parse SMS recipients
        sms_recipients_str = os.getenv('ALERT_SMS_RECIPIENTS', '')
        self.alert_sms_recipients = [r.strip() for r in sms_recipients_str.split(',') if r.strip()]
        
        # Alert channels from .env
        channels_str = os.getenv('ALERT_CHANNELS', 'dashboard,console')
        self.default_channels = [c.strip() for c in channels_str.split(',') if c.strip()]
        
        # Log configuration
        logger.info("Alert System initialized")
        logger.info(f"Email alerts: {'Enabled' if self.email_enabled else 'Disabled'}")
        if self.email_enabled:
            logger.info(f"Email sender: {self.smtp_username}")
            logger.info(f"Email recipients: {self.alert_email_recipients}")
        logger.info(f"SMS alerts: {'Enabled' if self.sms_enabled else 'Disabled'}")
        logger.info(f"Default channels: {self.default_channels}")
    
    def send_alert(self, anomaly: Dict[str, Any], channels: List[str] = None):
        """Send alert through specified channels"""
        if channels is None:
            channels = self.default_channels
        
        alert = {
            'timestamp': datetime.now().isoformat(),
            'anomaly_id': anomaly.get('id'),
            'type': anomaly.get('type'),
            'confidence': anomaly.get('confidence'),
            'description': anomaly.get('description'),
            'detected_objects': anomaly.get('detected_objects', []),
            'clip_id': anomaly.get('clip_id'),
            'channels': channels
        }
        
        # Send to each channel
        for channel in channels:
            if channel == 'dashboard':
                self._send_dashboard(alert)
            elif channel == 'console':
                self._send_console(alert)
            elif channel == 'email':
                self._send_email(alert)
            elif channel == 'sms':
                self._send_sms(alert)
            elif channel == 'push':
                self._send_push(alert)
        
        self.alert_history.append(alert)
        logger.info(f"Alert sent: {alert['type']} via {', '.join(channels)}")
        
        return alert
    
    def _send_dashboard(self, alert):
        """Send alert to dashboard"""
        logger.info(f"Dashboard alert: {alert['description']}")
    
    def _send_console(self, alert):
        """Send alert to console - without emojis"""
        print(f"""
        ╔═══════════════════════════════════════╗
        ║  ALERT DETECTED                      ║
        ╠═══════════════════════════════════════╣
        ║  Type: {alert['type'][:30]:<30} ║
        ║  Confidence: {alert['confidence']:.2f}                        ║
        ║  Objects: {', '.join(alert.get('detected_objects', [])[:3]):<30} ║
        ║  Time: {alert['timestamp'][:19]:<30} ║
        ╚═══════════════════════════════════════╝
        """)
    
    def _send_email(self, alert):
        """Send email alert using .env credentials"""
        # Check if email is enabled
        if not self.email_enabled:
            logger.info("Email alerts disabled in .env")
            return
        
        # Check credentials
        if not self.smtp_username or not self.smtp_password:
            logger.warning("Email credentials not configured in .env")
            logger.warning(f"SMTP_USER: {'Set' if self.smtp_username else 'Not set'}")
            logger.warning(f"SMTP_PASSWORD: {'Set' if self.smtp_password else 'Not set'}")
            return
        
        # Check recipients
        if not self.alert_email_recipients:
            logger.warning("No email recipients configured in .env")
            return
        
        try:
            # Create email message
            subject = f"ALERT: {alert['type']} - Confidence: {alert['confidence']:.2f}"
            
            # HTML email body
            html_body = self._create_email_html(alert)
            
            # Create message
            msg = MIMEMultipart('alternative')
            msg['Subject'] = subject
            msg['From'] = self.smtp_username
            msg['To'] = ', '.join(self.alert_email_recipients)
            
            # Attach HTML body
            msg.attach(MIMEText(html_body, 'html'))
            
            # Send email
            logger.info(f"Sending email via {self.smtp_host}:{self.smtp_port}")
            logger.info(f"From: {self.smtp_username}")
            logger.info(f"To: {', '.join(self.alert_email_recipients)}")
            
            with smtplib.SMTP(self.smtp_host, self.smtp_port) as server:
                server.starttls()
                server.login(self.smtp_username, self.smtp_password)
                server.send_message(msg)
            
            logger.info(f"Email alert sent successfully to {', '.join(self.alert_email_recipients)}")
            
        except smtplib.SMTPAuthenticationError:
            logger.error("SMTP Authentication failed. Check SMTP_USER and SMTP_PASSWORD in .env")
            logger.error("   For Gmail: Use App Password, not your regular password")
        except smtplib.SMTPException as e:
            logger.error(f"SMTP error: {e}")
        except Exception as e:
            logger.error(f"Failed to send email alert: {e}")
    
    def _create_email_html(self, alert):
        """Create HTML email body"""
        # Determine severity color
        confidence = alert.get('confidence', 0)
        if confidence > 0.8:
            severity_color = '#e94560'
            severity_badge = 'Critical'
        elif confidence > 0.6:
            severity_color = '#f5a623'
            severity_badge = 'High'
        else:
            severity_color = '#2ecc71'
            severity_badge = 'Low'
        
        # Get detected objects
        detected_objects = alert.get('detected_objects', [])
        objects_html = ', '.join(detected_objects) if detected_objects else 'None'
        
        return f"""
        <html>
        <head>
            <style>
                body {{ font-family: Arial, sans-serif; background: #1a1a2e; color: #fff; padding: 20px; }}
                .container {{ max-width: 600px; margin: 0 auto; background: #16213e; padding: 30px; border-radius: 10px; }}
                .header {{ border-bottom: 2px solid {severity_color}; padding-bottom: 10px; }}
                .title {{ color: {severity_color}; font-size: 24px; }}
                .field {{ margin: 15px 0; padding: 10px; background: #0f3460; border-radius: 5px; }}
                .label {{ color: #aaa; font-size: 14px; }}
                .value {{ color: #fff; font-size: 18px; font-weight: bold; }}
                .objects {{ color: #00d2ff; }}
                .footer {{ margin-top: 20px; padding-top: 10px; border-top: 1px solid #333; color: #666; font-size: 12px; }}
                .badge {{ background: {severity_color}; color: #fff; padding: 2px 10px; border-radius: 12px; font-size: 14px; display: inline-block; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1 class="title">Sensor Fusion Alert</h1>
                    <span class="badge">{severity_badge}</span>
                </div>
                
                <div class="field">
                    <div class="label">Alert Type</div>
                    <div class="value">{alert['type']}</div>
                </div>
                
                <div class="field">
                    <div class="label">Confidence</div>
                    <div class="value">{alert['confidence']:.2%}</div>
                </div>
                
                <div class="field">
                    <div class="label">Description</div>
                    <div class="value" style="font-size: 16px;">{alert['description']}</div>
                </div>
                
                <div class="field">
                    <div class="label">Detected Objects</div>
                    <div class="value objects">{objects_html}</div>
                </div>
                
                <div class="field">
                    <div class="label">Time</div>
                    <div class="value" style="font-size: 16px;">{alert['timestamp'][:19]}</div>
                </div>
                
                <div class="field">
                    <div class="label">Clip ID</div>
                    <div class="value" style="font-size: 16px; color: #00d2ff;">{alert.get('clip_id', 'N/A')}</div>
                </div>
                
                <div class="footer">
                    This is an automated alert from your Sensor Fusion System.
                    <br>© {datetime.now().year} Sensor Fusion System
                </div>
            </div>
        </body>
        </html>
        """
    
    def _send_sms(self, alert):
        """Send SMS alert using Twilio"""
        if not self.sms_enabled:
            logger.info("SMS alerts disabled in .env")
            return
        
        if not self.twilio_account_sid or not self.twilio_auth_token:
            logger.warning("Twilio credentials not configured in .env")
            return
        
        if not self.alert_sms_recipients:
            logger.warning("No SMS recipients configured in .env")
            return
        
        try:
            from twilio.rest import Client
            
            # Create Twilio client
            client = Client(self.twilio_account_sid, self.twilio_auth_token)
            
            # Create message
            message_body = f"""
            ALERT: {alert['type']}
            Confidence: {alert['confidence']:.2%}
            Objects: {', '.join(alert.get('detected_objects', [])[:3])}
            Time: {alert['timestamp'][:19]}
            Clip: {alert.get('clip_id', 'N/A')}
            """
            
            # Send to each recipient
            for recipient in self.alert_sms_recipients:
                if recipient.strip():
                    message = client.messages.create(
                        body=message_body,
                        from_=self.twilio_phone_number,
                        to=recipient.strip()
                    )
                    logger.info(f"SMS sent to {recipient}: {message.sid}")
            
        except Exception as e:
            logger.error(f"Failed to send SMS alert: {e}")
    
    def _send_push(self, alert):
        """Send push notification"""
        # Implement push notification logic (e.g., Firebase, OneSignal)
        logger.info(f"Push notification: {alert['description'][:50]}...")
    
    def get_alert_history(self, limit: int = 100):
        """Get alert history"""
        return self.alert_history[-limit:]