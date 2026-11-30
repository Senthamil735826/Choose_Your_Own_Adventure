import logging
from typing import Optional

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError

from core.config import settings

logger = logging.getLogger(__name__)


class NeonObjectStorage:
    """S3-compatible client for Neon Object Storage (path-style + SigV4)."""

    @classmethod
    def is_configured(cls) -> bool:
        return bool(
            settings.AWS_ACCESS_KEY_ID
            and settings.AWS_SECRET_ACCESS_KEY
            and settings.AWS_ENDPOINT_URL_S3
        )

    @classmethod
    def _get_client(cls):
        return boto3.client(
            "s3",
            endpoint_url=settings.AWS_ENDPOINT_URL_S3,
            region_name=settings.AWS_REGION or "us-east-1",
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            config=Config(
                signature_version="s3v4",
                s3={"addressing_style": "path"},
                connect_timeout=3,
                read_timeout=5,
                retries={"max_attempts": 1},
            ),
        )

    @classmethod
    def upload_bytes(
        cls,
        key: str,
        data: bytes,
        content_type: str = "application/octet-stream",
    ) -> bool:
        if not cls.is_configured():
            return False
        try:
            client = cls._get_client()
            client.put_object(
                Bucket=settings.NEON_STORAGE_BUCKET,
                Key=key,
                Body=data,
                ContentType=content_type,
                CacheControl="public, max-age=31536000",
            )
            return True
        except (BotoCoreError, ClientError) as exc:
            logger.warning("Neon Object Storage upload failed for %s: %s", key, exc)
            return False

    @classmethod
    def download_bytes(cls, key: str) -> Optional[bytes]:
        if not cls.is_configured():
            return None
        try:
            client = cls._get_client()
            response = client.get_object(
                Bucket=settings.NEON_STORAGE_BUCKET,
                Key=key,
            )
            return response["Body"].read()
        except (BotoCoreError, ClientError) as exc:
            logger.warning("Neon Object Storage download failed for %s: %s", key, exc)
            return None

    @classmethod
    def delete_object(cls, key: str) -> bool:
        if not cls.is_configured():
            return False
        try:
            client = cls._get_client()
            client.delete_object(
                Bucket=settings.NEON_STORAGE_BUCKET,
                Key=key,
            )
            return True
        except (BotoCoreError, ClientError) as exc:
            logger.warning("Neon Object Storage delete failed for %s: %s", key, exc)
            return False

    @classmethod
    def check_bucket(cls) -> bool:
        if not cls.is_configured():
            return False
        try:
            client = cls._get_client()
            client.list_objects_v2(
                Bucket=settings.NEON_STORAGE_BUCKET,
                MaxKeys=1,
            )
            return True
        except (BotoCoreError, ClientError) as exc:
            logger.warning("Neon Object Storage health check failed: %s", exc)
            return False
