# Supabase schema

The static site calls the `loxdpsy_site_metrics` RPC for anonymous aggregate visit and calculator-open totals. The matching SQL is in `migrations/20261205_site_metrics.sql`.

Before applying it, verify that the Supabase project selected in the dashboard is the same project configured for the website. Database migrations are not run automatically by this repository. The RPC stores one daily aggregate row and does not retain visitor IDs, page paths, or calculator values.

The browser client is deliberately paused: `window.__LOXDPSY_SITE_METRICS_ENABLED__` is `false` in `index.html` until the configured project ref and migration target have been reconciled. Do not enable it or apply this migration to another project until that decision is explicit.
