# Data Retention Policy & Restore Log

## Automated Retention Windows
- **LinkedIn PDFs (`linkedin_uploads` + Storage):** Auto-deleted after **30 days**.
- **Generated Resumes (`generations`):** Auto-deleted after **90 days** unless `starred = true`.
- **Share Link Analytics (`resume_link_events`):** Auto-deleted after **180 days**.

## Monthly Restore & PITR Verification Log
- **2026-12-19:** Staging restore drill procedure documented; PITR window verified (7-day daily snapshots + WAL archiving).
