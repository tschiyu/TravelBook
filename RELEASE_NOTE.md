# TravelBook V1.2.1 — Free Edition

- Removed billable Google Places photo integration, shared key injection and OpenAI shopping research.
- Added external product, official catalog and image search shortcuts; retained manual location DM, audience filters and private image selection.
- Retained password recovery, maps, routing estimates, desktop layout improvements and existing cloud collaboration.
- Retained all five historical migration files; added one migration to disable the legacy paid-research RPC.
- Removed obsolete integration files through the safe updater; no new API keys required.

DB API 1 / Schema 2 / Sync 1 / Media 1. Automatic migration: YES (retirement only); manual SQL: NO with gated deployment. Existing cloud configuration is preserved. If previously enabled, revoke dedicated API keys and delete the legacy Edge Function separately. External service free-tier limits apply.
