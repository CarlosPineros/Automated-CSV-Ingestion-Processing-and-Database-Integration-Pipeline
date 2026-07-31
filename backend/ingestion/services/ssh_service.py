import paramiko
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class SshService:
    """fetch CSV files from remote servers via SFTP over SSH."""

    def __init__(self, host: str, port: int = 22,
                 username: str = "", password: str = "",
                 key_file: str = ""):
        self.host = host
        self.port = port
        self.username = username
        self.password = password
        self.key_file = key_file

    def fetch_file(self, remote_path: str) -> Optional[bytes]:
        client = paramiko.SSHClient()
        client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
        try:
            if self.key_file:
                key = paramiko.RSAKey.from_private_key_file(self.key_file)
                client.connect(self.host, port=self.port,
                               username=self.username, pkey=key)
            else:
                client.connect(self.host, port=self.port,
                               username=self.username,
                               password=self.password)

            sftp = client.open_sftp()
            with sftp.file(remote_path, "rb") as f:
                data = f.read()
            sftp.close()
            client.close()
            logger.info("Fetched %s from %s", remote_path, self.host)
            return data
        except Exception as exc:
            logger.error("SSH fetch error: %s", exc)
            raise

    def list_csv_files(self, remote_dir: str) -> list[str]:
        client = paramiko.SSHClient()
        client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
        try:
            if self.key_file:
                key = paramiko.RSAKey.from_private_key_file(self.key_file)
                client.connect(self.host, port=self.port,
                               username=self.username, pkey=key)
            else:
                client.connect(self.host, port=self.port,
                               username=self.username,
                               password=self.password)

            sftp = client.open_sftp()
            files = [
                f for f in sftp.listdir(remote_dir)
                if f.lower().endswith(".csv")
            ]
            sftp.close()
            client.close()
            return files
        except Exception as exc:
            logger.error("SSH list error: %s", exc)
            raise
