#!/usr/bin/env bash
echo "starting pipeline stack..."
docker-compose up --build -d
echo ""
echo "backend:  http://localhost:8000"
echo "frontend: http://localhost:5173"
echo "s3:       http://localhost:4566"
echo ""
echo "to stop: docker-compose down"
