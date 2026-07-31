import os
import boto3
import io
from typing import Optional, List
from botocore.exceptions import ClientError
from django.conf import settings


class S3Service:
    """abstraction over s3 compatible storage (localstack / aws s3).
    in development S3_ENDPOINT points to localstack."""

    def __init__(self):
        self.client = boto3.client(
            "s3",
            endpoint_url=settings.S3_ENDPOINT,
            aws_access_key_id=settings.S3_ACCESS_KEY,
            aws_secret_access_key=settings.S3_SECRET_KEY,
            region_name=settings.S3_REGION,
        )
        self.bucket = settings.S3_BUCKET

    def _ensure_bucket(self) -> None:
        try:
            self.client.head_bucket(Bucket=self.bucket)
        except ClientError:
            self.client.create_bucket(Bucket=self.bucket)

    def upload_object(self, local_path: str, s3_key: Optional[str] = None) -> bool:
        self._ensure_bucket()
        key = s3_key or os.path.basename(local_path)
        try:
            self.client.upload_file(local_path, self.bucket, key)
            return True
        except ClientError:
            return False

    def upload_buffer(
        self, buffer: io.BytesIO, s3_key: str, content_type: str = "text/csv"
    ) -> bool:
        self._ensure_bucket()
        try:
            self.client.put_object(
                Bucket=self.bucket,
                Key=s3_key,
                Body=buffer.getvalue(),
                ContentType=content_type,
            )
            return True
        except ClientError:
            return False

    def download_object(self, s3_key: str) -> Optional[io.BytesIO]:
        try:
            obj = self.client.get_object(Bucket=self.bucket, Key=s3_key)
            return io.BytesIO(obj["Body"].read())
        except ClientError:
            return None

    def list_objects(self, prefix: str = "") -> List[dict]:
        try:
            resp = self.client.list_objects_v2(
                Bucket=self.bucket, Prefix=prefix
            )
            return resp.get("Contents", [])
        except ClientError:
            return []

    def delete_object(self, s3_key: str) -> bool:
        try:
            self.client.delete_object(Bucket=self.bucket, Key=s3_key)
            return True
        except ClientError:
            return False
