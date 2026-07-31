from django.core.management.base import BaseCommand
from ingestion.services.email_service import EmailService
from ingestion.services.db_service import DbService


class Command(BaseCommand):
    help = "fetch csv from gmail and ingest into database"

    def add_arguments(self, parser):
        parser.add_argument("--sender", default="", help="sender email filter")
        parser.add_argument("--id", dest="attachment_id", default="csv")

    def handle(self, *args, **options):
        svc = EmailService()
        buffer, filename = svc.download_attachment(
            sender=options["sender"], id_file=options["attachment_id"]
        )
        if buffer is None:
            self.stdout.write(self.style.WARNING("no attachment found"))
            return

        db = DbService()
        log = db.ingest_from_buffer(buffer, filename or "unknown.csv")
        self.stdout.write(
            self.style.SUCCESS(
                f"ingestion {log.id}: {log.inserted_rows} rows inserted"
            )
        )
