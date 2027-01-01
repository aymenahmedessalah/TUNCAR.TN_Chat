# TUNCAR Automotive Knowledge Library

This feature adds the first backend foundation for a private, independently stored repair-document library.

## What is included

- Per-user source registry with approved domains and a recorded permission/licence basis.
- HTML index discovery: scans one supplied index page and returns up to 100 same-domain PDF/HTML/TXT links.
- Import endpoint: downloads a selected document, follows only same-allowlist HTTPS redirects, enforces a 15 MB limit and accepted MIME types, calculates SHA-256, and stores it in a private Supabase Storage bucket.
- Vehicle metadata fields for make, model, generation, year range, engine, subsystem and language.
- RLS isolation: users can access only their own sources, document metadata and files.

## Server configuration

Add this Vercel environment variable before using discovery/import:

- `TUNCAR_LIBRARY_ALLOWED_DOMAINS`: comma-separated host allowlist, for example `charm.li,lemon-manuals.la,example.org`.

Only configure domains you intend to permit. A user's source record may use only domains on this server-side allowlist. The importer also resolves hostnames and rejects private/reserved IP addresses, validates redirects, uses HTTPS only and caps each document at 15 MB.

## Database setup

Review and run `supabase/migrations/20261206000200_automotive_library.sql` in the Supabase SQL editor. It creates the tables, RLS policies and private `automotive-library` bucket.

This migration is committed to the feature branch only. It has **not** been applied to the hosted project. The Garage migration (`20261206000100_garage_mechanic.sql`) is separate and must also be applied if it has not already been applied.

## API

All endpoints require a signed-in Supabase access token in `Authorization: Bearer <token>`.

### Register a source

Insert a row into `automotive_library_sources` using the signed-in user's Supabase client:

- `name`: source label
- `base_url`: source homepage or index
- `allowed_domains`: hostnames allowed for discovery/import (e.g. `["example.org"]`)
- `rights_status`: `pending`, `approved`, or `catalog_only`
- `rights_evidence`: record the actual licence, permission, or other basis for storing and redistributing files

Do not set `approved` unless the permission basis genuinely covers the intended use. Free viewing or downloading alone is not proof of redistribution rights.

### Discover documents

`POST /api/library/discover`

```json
{ "sourceId": "source-uuid", "pageUrl": "https://example.org/repair-manuals/" }
```

Returns same-domain PDF/HTML/TXT links. This is a one-page index discovery pass, not a crawler that bypasses login, paywalls, robots restrictions or anti-bot controls.

### Import one discovered document

`POST /api/library/import`

```json
{
  "sourceId": "source-uuid",
  "url": "https://example.org/manual.pdf",
  "title": "Engine service manual",
  "make": "Volkswagen",
  "model": "Golf",
  "yearFrom": 2009,
  "yearTo": 2013,
  "engine": "1.2 TSI",
  "subsystem": "Engine",
  "language": "en"
}
```

The source must be owned by the current user and have `rights_status = approved` plus non-empty `rights_evidence`. The server enforces HTTPS, approved hostnames, same-allowlist redirects, supported file types and a 15 MB file limit.

## Current limitations / next engineering step

- CHARM and LEMON are not pre-approved download sources. Add them as `catalog_only` or `pending` until the specific files and intended storage/redistribution use have a verified permission basis.
- Discovery is currently one HTML page at a time. A durable queue/worker, sitemap support, pagination adapters, retry policy, deduplication across sources and PDF text/OCR indexing are the next phase.
- The API stores the original document; it does not yet extract PDF text or feed the AI Mechanic. That requires a separate indexing pipeline and a storage/compute budget.
- Keep the library bucket private. Use authenticated, short-lived signed URLs in the future document viewer.
