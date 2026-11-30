# Deployment Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start how-it-deploys -->
Pushes to `main` run `.github/workflows/deploy.yml`, which builds the API image (if there is a backend) and deploys the SPA to AWS Amplify. Commits touching only `docs/sdlc/**` don't deploy. Deployments can also be started from the platform's Deployment tab.
<!-- sdlc:auto:end how-it-deploys -->

<!-- sdlc:auto:start environments -->
| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| Web SPA Host | React static site (S3 + CloudFront) | Static assets | CDN-distributed | dev |
| API Server | FastAPI on EC2 (small instance) | Python 3.12 + Uvicorn | Single small instance for dev | dev |
| Database | Amazon RDS for PostgreSQL 16 | PostgreSQL 16 | Single small instance, encrypted at rest | dev |
| Email Service | SendGrid | SaaS HTTPS API | Managed | dev |
<!-- sdlc:auto:end environments -->

<!-- sdlc:auto:start live -->
_Not deployed yet._
<!-- sdlc:auto:end live -->

<!-- sdlc:auto:start topology -->
```mermaid
graph LR
  n_Web_SPA_Host["Web SPA Host<br/>React static site (S3 + CloudFront)"]
  n_API_Server["API Server<br/>FastAPI on EC2 (small instance)"]
  n_Database["Database<br/>Amazon RDS for PostgreSQL 16"]
  n_Email_Service["Email Service<br/>SendGrid"]
  n_Web_SPA_Host -->|"HTTPS"| n_API_Server
  n_API_Server -->|"TLS/PostgreSQL"| n_Database
  n_API_Server -->|"HTTPS"| n_Email_Service
```
<!-- sdlc:auto:end topology -->
