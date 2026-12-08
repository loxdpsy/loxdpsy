# Supabase schema

## Site metrics

The static site has a separate `loxdpsy_site_metrics` RPC for anonymous aggregate visit and calculator-open totals. Its SQL is in `migrations/20261205_site_metrics.sql`. The client remains deliberately paused: `window.__LOXDPSY_SITE_METRICS_ENABLED__` is `false` in `index.html`. Discord history does not enable or depend on site metrics.

## Discord activity history

`migrations/20261205120000_discord_activity_history.sql` adds the RPCs and private tables used by the live Discord card. When Lanyard supplies a live snapshot, the browser sends the fixed published profile's public Spotify/music, game, streaming, watching, and competing activity fields to the configured Supabase project's `loxdpsy_discord_activity_history_sync` RPC. The card reads the latest 30 sessions through `loxdpsy_discord_activity_history_read` and shows a one-year rolling archive. A two-minute browser heartbeat updates active sessions; sessions left open by a closed tab are marked ended after 15 minutes without a heartbeat. This is a static-site collector: it captures only while at least one site tab has a live Lanyard connection and cannot backfill time when no page is connected.

The archive stores activity type, display name, title, subtitle, start/end times, and the public Discord application ID when available; it does not store visitor IDs, page paths, Discord credentials, or service-role keys. Direct table access is revoked and the tables have RLS enabled; browser access is limited to the two fixed-profile RPCs. The history client reads the public URL/key supplied as `window.__LOXDPSY_SUPABASE__`; it does not change the separate metrics flag. Because a static browser client uses a publishable key, treat the archive as a public activity display, not an authenticated audit log.

Migrations are repository-side only and are **not** applied automatically. Before deploying this feature, verify that the configuration-injection target is the intended project and apply the activity-history migration there yourself. The repository work does not contact or alter any remote Supabase project. Do not apply it to the previously connected Atlas project while its ref mismatch remains unresolved.
