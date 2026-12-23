# TUNCAR Catalog Harvest

The Supabase Edge Function `catalog-harvest` is deployed in project `wgubtckuwyoyrxvzoczw`.

## Purpose

Owner-only, batch-oriented importer for product pages from the owner-authorized sources already registered in `public.catalog_sources`:

- `karhabtek` — `karhabtk.tn`
- `autopart` — `autopart.tn`
- `vidange` — `vidange.tn`

It reads category pagination, follows product pages, extracts structured product data (JSON-LD and common PrestaShop fields), and stores records in `public.parts`. It only imports a product when a manufacturer reference/SKU and product name are found. Unknown fitments and OEM cross-references are left empty; they are never guessed.

## Request

POST to:

`https://wgubtckuwyoyrxvzoczw.supabase.co/functions/v1/catalog-harvest`

Headers:
- `Authorization: Bearer <owner-user-access-token>`
- `apikey: <project-anon-key>`
- `Content-Type: application/json`

Example dry run (no database writes):

```json
{
  "sourceSlug": "karhabtek",
  "categoryUrl": "https://www.karhabtk.tn/206-plaquettes-de-frein",
  "categoryId": "ce2717ea-4c41-4002-bdc0-0d7979596ffe",
  "startPage": 1,
  "pages": 2,
  "pageParam": "page",
  "dryRun": true
}
```

After checking the preview and counts, use `"dryRun": false` to insert. `pages` is capped at 10 per request and product detail reads are capped at 150 per request. The function checks for existing references from the same source before inserting. It requires a valid Supabase JWT and checks that the caller's `profiles.role` is `owner` and the account is not suspended.

## Response fields

- `discovered_product_pages`: product URLs found in category pages
- `detail_pages_read`: product pages successfully read
- `records_with_reference`: pages with both a reference and a name
- `duplicates_skipped`: same-source references already present
- `ready_to_insert`: records eligible for insertion
- `inserted`: rows actually written (zero in dry-run mode)

## Important limitations

- This is a batch importer, not a background crawler. Each request processes only the requested pages.
- Source HTML layouts vary. Run a dry-run per source/category first; selectors may need source-specific tuning.
- A successful deployment does not mean the catalogue has been imported. Verify the database count after each real import.
- Owner permission for a shop's own product data does not automatically grant rights to third-party licensed datasets embedded in a shop's catalogue (for example, TecDoc/TecAlliance data). Import only fields covered by the source owner's authorization and applicable third-party licenses.
- Product images are retained as source metadata URLs; image files are not downloaded into Supabase Storage by this function.
