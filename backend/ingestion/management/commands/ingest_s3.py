from django.core.management.base import BaseCommand
from ingestion.services.s3_service import S3Service
from ingestion.services.db_service import DbService


class Command(BaseCommand):
    help = "fetch csv from s3/localstack and ingest into database"

    def add_arguments(self, parser):
        parser.add_argument("key", help="s3 object key")

    def handle(self, *args, **options):
        s3 = S3Service()
        buffer = s3.download_object(options["key"])
        if buffer is None:
            self.stdout.write(self.style.ERROR(f"key {options['key']} not found"))
            return

        db = DbService()
        log = db.ingest_from_buffer(buffer, f"s3://{options['key']}")
        self.stdout.write(
            self.style.SUCCESS(
                f"ingestion {log.id}: {log.inserted_rows} rows inserted"
            )
        )
