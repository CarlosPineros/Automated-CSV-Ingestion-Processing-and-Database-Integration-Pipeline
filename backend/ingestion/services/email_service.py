import os
import io
import base64
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.application import MIMEApplication
from typing import Optional, Tuple

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build

from django.conf import settings


_GMAIL_SCOPES = ["https://www.googleapis.com/auth/gmail.modify"]


class EmailService:
    """handles gmail api interactions: downloading attachments and
    sending emails with csv attachments."""

    def __init__(self):
        self.service = self._build_service()

    def _build_service(self):
        creds = None
        token_path = settings.GMAIL_TOKEN_PATH or "token.json"
        creds_path = settings.GMAIL_CREDENTIALS_PATH or "credentials.json"

        if os.path.exists(token_path):
            creds = Credentials.from_authorized_user_file(token_path, _GMAIL_SCOPES)

        if not creds or not creds.valid:
            if creds and creds.expired and creds.refresh_token:
                creds.refresh(Request())
            else:
                flow = InstalledAppFlow.from_client_secrets_file(
                    creds_path, _GMAIL_SCOPES
                )
                creds = flow.run_local_server(port=0)
                with open(token_path, "w") as f:
                    f.write(creds.to_json())

        return build("gmail", "v1", credentials=creds)

    def download_attachment(
        self, sender: str, id_file: str, ext: str = ".csv"
    ) -> Tuple[Optional[io.BytesIO], Optional[str]]:
        query = f"from:{sender} filename:{id_file}{ext}"
        results = (
            self.service.users()
            .messages()
            .list(userId="me", q=query)
            .execute()
        )
        messages = results.get("messages", [])
        if not messages:
            return None, None

        msg_id = messages[0]["id"]
        msg = (
            self.service.users()
            .messages()
            .get(userId="me", id=msg_id)
            .execute()
        )
        parts = msg.get("payload", {}).get("parts", [])
        for part in parts:
            fname = (part.get("filename") or "").lower()
            if id_file.lower() in fname and fname.endswith(ext):
                att_id = part["body"].get("attachmentId")
                att = (
                    self.service.users()
                    .messages()
                    .attachments()
                    .get(userId="me", messageId=msg_id, id=att_id)
                    .execute()
                )
                data = base64.urlsafe_b64decode(att["data"])
                return io.BytesIO(data), part["filename"]

        return None, None

    def send_email(
        self,
        to: str,
        subject: str,
        body: str,
        attachment_buffer: Optional[io.BytesIO] = None,
        attachment_filename: str = "report.csv",
    ) -> None:
        message = MIMEMultipart()
        message["to"] = to
        message["subject"] = subject
        message.attach(MIMEText(body, "plain"))

        if attachment_buffer:
            attachment_buffer.seek(0)
            part = MIMEApplication(
                attachment_buffer.read(), Name=attachment_filename
            )
            part["Content-Disposition"] = f'attachment; filename="{attachment_filename}"'
            message.attach(part)

        raw = base64.urlsafe_b64encode(message.as_bytes()).decode()
        self.service.users().messages().send(userId="me", body={"raw": raw}).execute()
