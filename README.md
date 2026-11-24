# Project 1: B2B Order Management Platform
**Internship:** Arrowstack Full Stack Development (1-Month)  
**Stack:** React (Vite), Django REST Framework, PostgreSQL, JWT, Docker

## Overview
Multi-role B2B distributor ordering system supporting wholesale catalog management, cart workflows, atomic stock-validated order placement, automated invoicing, and audit trails.

## Quick Start (Reproducible Setup)
1. Clone repository & configure environment:
   `cp .env.example .env`
2. Start services via Docker:
   `docker-compose up --build -d`
3. Run migrations & seed demo data:
   `docker-compose exec backend python manage.py migrate`
   `docker-compose exec backend python manage.py seed_data`

## Demo Credentials
- **Admin:** `admin@distributor.com` / `Admin@123`
- **Buyer:** `buyer@retailer.com` / `Buyer@123`

## Project Artifacts
- [Requirements & Acceptance Criteria](docs/requirements.md)
- [Architecture & Decision Log](docs/decision-log.md)
- [Dated Work Log](docs/work-log.md)
- [QA & Validation Evidence](evidence/)
