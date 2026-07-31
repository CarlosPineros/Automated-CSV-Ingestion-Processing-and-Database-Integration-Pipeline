from django.db import transaction
from django.utils.timezone import now
from .csv_processor import CsvProcessor
from ..models import Client, IngestionLog


class DbService:
    """orchestrates the full pipeline: read -> process (ram) -> write (db)."""

    def __init__(self):
        self.processor = CsvProcessor()

    def ingest_from_buffer(self, buffer, filename: str) -> IngestionLog:
        log = IngestionLog.objects.create(
            filename=filename, status="processing"
        )
        try:
            result = self.processor.process_buffer(buffer)

            with transaction.atomic():
                clients = [Client(**row) for row in result["records"]]
                if clients:
                    Client.objects.bulk_create(clients, batch_size=500)

            log.total_rows = result["total_rows"]
            log.inserted_rows = len(clients)
            log.failed_rows = result["failed_rows"]
            log.status = "completed"
            log.completed_at = now()
            log.save(update_fields=[
                "total_rows", "inserted_rows", "failed_rows",
                "status", "completed_at",
            ])
        except Exception as exc:
            log.status = "failed"
            log.error_detail = str(exc)
            log.completed_at = now()
            log.save(update_fields=["status", "error_detail", "completed_at"])
        return log

    def ingest_from_bytes(self, raw: bytes, filename: str) -> IngestionLog:
        import io
        return self.ingest_from_buffer(io.BytesIO(raw), filename)
