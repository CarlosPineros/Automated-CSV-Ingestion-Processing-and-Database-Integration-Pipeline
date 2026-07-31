#!/bin/sh
set -e

ADMIN_USERNAME="${ADMIN_USERNAME:-admin}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@example.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin123}"

python manage.py makemigrations ingestion
python manage.py migrate
python manage.py shell -c "
from django.contrib.auth.models import User
from ingestion.models import Administrator
username = '$ADMIN_USERNAME'
if not User.objects.filter(username=username).exists():
    u = User.objects.create_superuser(username, '$ADMIN_EMAIL', '$ADMIN_PASSWORD')
    Administrator.objects.create(user=u, department='Sistema')
    print('Admin created')
else:
    print('Admin already exists')
"
exec python manage.py runserver 0.0.0.0:8000
