<!-- sdlc:auto:start adr -->
# ADR-0004: Use AWS for Cloud

Status: Accepted  
Date: 2026-11-30

## Context and Problem Statement

Which Cloud technology does the project use? Decided in architecture v1.

## Considered Options

- AWS
- Google Cloud
- Azure

## Decision Outcome

Chosen option: AWS, because AWS hosts the whole product in one account -- static SPA on S3/CloudFront, the FastAPI server on a small EC2 instance, and PostgreSQL on RDS -- keeping the bill low while usage is light and leaving room to grow.

## Consequences

Single-instance dev nodes are cost-efficient but not highly available; scaling out (load balancer, RDS multi-AZ) is deferred until the product gains traction.
<!-- sdlc:auto:end adr -->