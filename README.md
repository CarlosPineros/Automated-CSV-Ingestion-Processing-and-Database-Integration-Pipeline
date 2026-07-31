<div align="center">

# Automated CSV Ingestion, Processing, and Database Integration Pipeline

**A production-grade pipeline for acquiring, validating, and persisting CSV data from multiple sources — served through a secure REST API and a React dashboard.**

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)
![Django](https://img.shields.io/badge/Django-6.0-092E20?style=flat-square&logo=django&logoColor=white)
![DRF](https://img.shields.io/badge/DRF-3.16-ff1709?style=flat-square)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Data Model](#data-model)
- [API Reference](#api-reference)
- [Authentication & Authorization](#authentication--authorization)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Screenshots](#screenshots)
- [Engineering Decisions](#engineering-decisions)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

This project is a **modular data ingestion pipeline** built on Django. It acquires CSV files from **four distinct sources** — direct HTTP upload, Gmail attachments, S3/LocalStack objects, and remote SFTP/SSH hosts — processes them **entirely in memory** with pandas, validates and normalizes every row, and persists the structured records into **PostgreSQL** in a single atomic bulk write.

A **JWT-secured REST API** exposes the ingested data with pagination, filtering, and analytics, while a **React + TypeScript dashboard** provides a clean operational view: real-time status, client statistics, user registrations, and per-run ingestion logs.

The system also ships a **complete registration flow with role-based access control** — regular users only see the data they uploaded; administrators see everything across the organization.

---

## Features

- **Multi-source ingestion**
  - Direct HTTP file upload
  - Gmail attachment download (Gmail API)
  - S3 object fetch (LocalStack / AWS S3, identical code path)
  - Remote SFTP/SSH fetch (password or private-key authentication)
- **In-memory processing** — zero disk writes; pandas pipelines normalize columns, clean cells (BOM, non-breaking spaces), and drop invalid rows before anything touches the database.
- **Atomic persistence** — validated records are inserted via `bulk_create` (batch size 500), giving PostgreSQL a single multi-row `INSERT` per run.
- **Complete audit trail** — every run writes an `IngestionLog` entry with row counts (total / inserted / failed), status, error detail, and the acting user.
- **JWT authentication** — access (2h) and refresh (7d) tokens via `djangorestframework-simplejwt`.
- **Role-based access control** — a dedicated `Administrator` model grants global visibility; regular users are scoped to their own `Client` and `IngestionLog` records.
- **Input sanitization** — all free-text fields are stripped of dangerous characters and truncated, defense-in-depth on top of Django's parameterized ORM queries.
- **Analytics dashboard** — status distribution, per-country registrations, registration trends, and recent ingestion history.
- **Docker-first deployment** — a single `docker-compose up --build -d` boots PostgreSQL, LocalStack, the API, and the frontend.

---

## Architecture

```mermaid
flowchart LR
    subgraph Sources
        A[HTTP Upload]
        B[Gmail API]
        C[S3 / LocalStack]
        D[SFTP / SSH]
    end

    subgraph Backend [Django REST API]
        P[CsvProcessor<br/>pandas, in-memory]
        V[Validation & Sanitization]
        L[IngestionLog]
    end

    subgraph Storage
        DB[(PostgreSQL)]
        S3[(S3 Bucket)]
    end

    subgraph Frontend [React Dashboard]
        UI[Dashboard / Clients / Upload / Users]
        AUTH[JWT Auth Context]
    end

    A --> P
    B --> P
    C --> P
    D --> P
    P --> V --> L
    L --> DB
    S3 <--> C
    DB --> UI
    AUTH --> UI
```

### Data Flow

1. **Acquisition** — a CSV arrives from one of the four sources.
2. **Processing** — `CsvProcessor` reads the bytes into a pandas `DataFrame`:
   - Column names are normalized via a lookup dictionary.
   - Cells are cleaned (BOM, non-breaking spaces, whitespace).
   - The `status` field is normalized to a controlled vocabulary (`Activo` / `Inactivo` / `Pendiente`).
   - Rows without a name are rejected.
3. **Persistence** — validated records are `bulk_create`-inserted in batches of 500 inside a single transaction.
4. **Observation** — the DRF API serves paginated, filtered data to the React dashboard, which also reports live ingestion status.

---

## Tech Stack

| Layer            | Technology                                                              |
|------------------|-------------------------------------------------------------------------|
| Backend          | Python 3.12, Django 6.0, Django REST Framework 3.16                     |
| Auth             | `djangorestframework-simplejwt` (JWT)                                   |
| Data processing  | pandas, numpy (in-memory only)                                          |
| Database         | PostgreSQL 16 (psycopg2-binary)                                         |
| Object storage   | boto3 + LocalStack (drop-in compatible with AWS S3)                     |
| Email            | Gmail API (`google-api-python-client`, OAuth2)                          |
| Remote fetch     | paramiko (SFTP/SSH)                                                     |
| Frontend         | React 18, TypeScript, Vite, Axios, React Router                         |
| Deployment       | Docker Compose (multi-container)                                        |

---

## Project Structure

```
.
├── backend/
│   ├── config/                  # Django settings, WSGI/ASGI, root URLs
│   ├── ingestion/
│   │   ├── models.py            # Client, IngestionLog, RegisteredUser, Administrator
│   │   ├── serializers.py       # Input sanitization + registration logic
│   │   ├── views.py             # DRF viewsets (role-scoped querysets)
│   │   ├── permissions.py       # IsAdmin / IsOwnerOrAdmin
│   │   ├── services/
│   │   │   ├── csv_processor.py # In-memory pandas pipeline
│   │   │   ├── db_service.py    # Orchestration layer
│   │   │   ├── email_service.py # Gmail API client
│   │   │   ├── s3_service.py    # S3 client (LocalStack / AWS)
│   │   │   ├── ssh_service.py   # Paramiko SFTP client
│   │   │   └── logger.py
│   │   ├── management/commands/ # Django management commands
│   │   └── migrations/
│   ├── entrypoint.sh            # Migrations + admin bootstrap
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/          # Auth, Dashboard, Clients, Upload, Users, Layout
│   │   ├── services/api.ts      # Typed API client with JWT refresh
│   │   ├── types/               # TypeScript interfaces
│   │   ├── hooks/               # useAsync
│   │   └── utils/
│   └── package.json
├── docker/
├── docs/
│   ├── documentation.tex        # LaTeX technical documentation
│   └── screenshots/             # Screenshots for this README
├── scripts/                     # start / firewall helpers
├── docker-compose.yml
└── .env.example                 # Environment template
```

---

## Data Model

| Model             | Purpose                                             | Notable fields                                              |
|-------------------|-----------------------------------------------------|-------------------------------------------------------------|
| `Client`          | The normalized entity extracted from every CSV row  | `name`, `email`, `phone`, `city`, `status`, `raw_data` (JSON), `uploaded_by` (FK), composite indexes on `(status, created_at)` and `email` |
| `IngestionLog`    | Audit trail for every ingestion run                 | `filename`, `total_rows`, `inserted_rows`, `failed_rows`, `status`, `error_detail`, `uploaded_by` (FK) |
| `RegisteredUser`  | Extended user profile for the registration flow     | Spanish-language fields: `primer_nombre`, `segundo_apellido`, `correo_principal`, `pais_o_region`, `fecha_de_registro`; OneToOne to `auth.User` |
| `Administrator`   | The exclusive admin table (drives RBAC)             | OneToOne to `auth.User`, `department`, `phone` |

```mermaid
erDiagram
    auth_USER ||--o| RegisteredUser : "profile"
    auth_USER ||--o| Administrator : "admin_profile"
    auth_USER ||--o{ Client : "clients"
    auth_USER ||--o{ IngestionLog : "ingestions"
```

---

## API Reference

All endpoints require a `Authorization: Bearer <access_token>` header, except `/api/auth/*`.

| Method | Endpoint                       | Description                                      |
|--------|--------------------------------|--------------------------------------------------|
| POST   | `/api/auth/login/`             | Authenticate, returns JWT pair + `is_admin` flag |
| POST   | `/api/auth/register/`          | Create `auth.User` + `RegisteredUser` profile    |
| POST   | `/api/token/refresh/`          | Exchange a refresh token for a new access token  |
| GET    | `/api/clients/`                | Paginated client list (filter by `status`, `search`) |
| GET    | `/api/clients/stats/`          | Counts by status (total / active / inactive / pending / incomplete) |
| GET    | `/api/clients/incomplete/`     | Clients missing `city`, `email`, or `phone`      |
| GET    | `/api/ingestions/`             | Ingestion history (audit trail)                  |
| POST   | `/api/upload/csv/`             | Upload a CSV file directly                       |
| POST   | `/api/upload/from_email/`      | Pull a CSV attachment from Gmail                 |
| POST   | `/api/upload/from_s3/`         | Pull a CSV object from S3/LocalStack             |
| POST   | `/api/upload/from_ssh/`        | Pull a CSV from a remote SFTP/SSH host           |
| GET    | `/api/users/`                  | Registered users (admin: all; user: own profile) |
| GET    | `/api/users/me/`               | Current user's registration profile              |
| GET    | `/api/users/analytics/`        | Registration analytics by country and over time  |

---

## Authentication & Authorization

- **JWT lifecycle** — access tokens expire after 2 hours; the frontend transparently refreshes them using the 7-day refresh token on `401` responses.
- **Admin detection** — a user is an administrator if and only if a corresponding `Administrator` record exists. This keeps auth logic explicit and auditable.
- **Data scoping** — non-admin querysets are filtered by `uploaded_by = request.user` on `Client`, `IngestionLog`, and `RegisteredUser`; admins bypass the filter and see everything.
- **Sanitization** — free-text inputs are stripped of `< > & " ' ; \` and capped at 500 characters before being passed to the ORM (parameterized queries prevent SQL injection).

---

## Getting Started

### Prerequisites

- Docker Engine + Docker Compose (with the Compose plugin)

### 1. Clone & configure

```bash
git clone https://github.com/CarlosPineros/Automated-CSV-Ingestion-Processing-and-Database-Integration-Pipeline.git
cd Automated-CSV-Ingestion-Processing-and-Database-Integration-Pipeline

cp .env.example .env
```

### 2. Launch the stack

```bash
docker compose up --build -d
```

On startup the backend runs migrations and bootstraps a superuser with the credentials defined in `ADMIN_*` (see [Configuration](#configuration)).

### 3. Create the S3 bucket (once)

```bash
docker compose exec localstack aws --endpoint http://localhost:4566 s3 mb s3://csv-ingestion-bucket
```

### 4. Open the app

| Service  | URL                           |
|----------|-------------------------------|
| Frontend | http://localhost:5173         |
| Backend  | http://localhost:8000         |
| S3       | http://localhost:4566         |

Log in with the admin account defined in your `.env`, or use the public registration form.

### Optional: run a management command

```bash
docker compose exec backend python manage.py ingest_s3 incoming/clients.csv
```

---

## Configuration

All configuration flows through environment variables. See `.env.example` for the full template.

| Variable              | Default                         | Description                                  |
|-----------------------|---------------------------------|----------------------------------------------|
| `SECRET_KEY`          | dev placeholder                 | Django secret key (change in production)     |
| `DEBUG`               | `true`                          | Django debug mode                            |
| `ALLOWED_HOSTS`       | `*`                             | Comma-separated allowed hosts                |
| `DB_NAME` / `DB_USER` / `DB_PASSWORD` | `pipeline_db` / `pipeline_user` / `pipeline_pass` | PostgreSQL connection   |
| `DB_HOST` / `DB_PORT` | `localhost` / `5432`            | Database host and port                       |
| `S3_ENDPOINT`         | `http://localhost:4566`         | S3 endpoint (LocalStack or AWS)              |
| `S3_BUCKET`           | `csv-ingestion-bucket`          | Default bucket name                          |
| `S3_ACCESS_KEY` / `S3_SECRET_KEY` | `test` / `test`      | S3 credentials (LocalStack accepts any)      |
| `GMAIL_CREDENTIALS_PATH` / `GMAIL_TOKEN_PATH` | `credentials.json` / `token.json` | Gmail OAuth files |
| `ADMIN_USERNAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin` / `admin@example.com` / `admin123` | Bootstrap superuser |

> **Security note:** the `ADMIN_PASSWORD` default exists for local development only. Override it in `.env` before exposing the service anywhere outside your machine.

---

## Screenshots

> Drop your screenshots into `docs/screenshots/` and reference them below to make this README visual.

### Dashboard

<p align="center">
  <img src="docs/screenshots/dashboard.png" alt="Dashboard" width="720" />
</p>

### Client List

<p align="center">
  <img src="docs/screenshots/clients.png" alt="Client list" width="720" />
</p>

### Upload Center

<p align="center">
  <img src="docs/screenshots/upload.png" alt="Upload center" width="720" />
</p>

### User Registration

<p align="center">
  <img src="docs/screenshots/register.png" alt="User registration" width="720" />
</p>

### Login

<p align="center">
  <img src="docs/screenshots/login.png" alt="Login" width="720" />
</p>

---

## Engineering Decisions

- **RAM-first processing.** Parsing and transformation happen on pandas DataFrames in memory; nothing touches disk. Records are written only after full validation, which keeps each run atomic and avoids partial writes.
- **Batched bulk inserts.** `Client.objects.bulk_create(..., batch_size=500)` collapses thousands of rows into a handful of multi-row `INSERT` statements — an order-of-magnitude reduction in round-trips on PostgreSQL.
- **Indexes aligned with query patterns.** Composite indexes on `(status, created_at)` and `(email)` for clients, and `(status)` / `(started_at)` for ingestion logs, mirror the exact filters the dashboard issues.
- **LocalStack / AWS parity.** The S3 client is identical for both backends — only the endpoint URL changes — which means the codebase is deployable to AWS without modification.
- **RBAC kept explicit.** Rather than scattering `is_staff` checks, a purpose-built `Administrator` model answers the single question "can this user see everything?", and every queryset enforces the scope in one place.
- **Auditable by design.** Every ingestion run — successful or not — is recorded in `IngestionLog`, giving operators row-level insight into what was inserted and why a run failed.

---

## Contributing

1. Fork the repository.
2. Create a feature branch: `git checkout -b feat/my-feature`.
3. Commit your changes with a clear message.
4. Push and open a pull request.

Bug reports and feature requests are welcome via the issue tracker.

---

## License

Distributed under the MIT License.
