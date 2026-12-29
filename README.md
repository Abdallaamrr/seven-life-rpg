# SEVEN — The Year I Become

An interactive life RPG. Create a local character, choose starter worlds, and record real tasks as quests. Exploring alone never grants XP.

## Play

- **Islands** is the default map with photorealistic fantasy artwork, an orbit camera and glowing connections. **3D** shows modeled buildings. **2D** provides a lightweight map. Dashboard provides direct record access.
- Choose a world and select **Enter building**. Walk with WASD, the arrow keys or the touch pad. Approach the crystal and press E to open a mission. Escape returns to the world.
- Use **New quest** or Ctrl+K. Open Settings to adjust rewards, add worlds and back up game data.
- The public Cloudflare edition stores one game locally in IndexedDB per browser profile and site origin. Other people using the same profile can see it. Clearing site data removes your game. Export a JSON backup before changing browser, device or domain. Backups include attachments and are private.

## Development

Use Node 22.22 or newer with npm. No API keys are required for the public build.

```sh
npm ci
npm run dev
npm run build
npm run preview -- --port 4190
```

Run the public browser smoke test in a separate terminal with Edge installed.

```sh
TEST_URL=http://localhost:4190 npm test
```

PowerShell users can use `$env:TEST_URL='http://localhost:4190'; npm.cmd test`. Tests use an isolated browser context. They verify scheduling, onboarding, map art, modeled buildings, movement, interaction, XP, reload, offline access and mobile width.

## Cloudflare

Cloudflare serves seven-dist and sends /api/* to worker.mjs. Local play uses IndexedDB. Google accounts use separate Neon saves when enabled. Local games are never automatically imported.

Set DATABASE_URL (pooled seven_app role on neondb), NEON_AUTH_URL and NEON_JWKS_URL with Wrangler secrets. Match ORIGIN and the connect-src host in public/_headers to your deployment. Configure the trusted origin and a dedicated Google client in Neon Auth before setting PRODUCTION_GOOGLE_READY to true in wrangler.jsonc. Run npm run deploy with Wrangler installed. Check /api/health for database access and active row security.

The local Node backend uses the same schema and server environment variables. Run npm start after building. Set VITE_STATIC_ONLY=true for a standalone static build. Keep credentials and private backups outside the repository.

Cloud saves require a connection. File uploads, offline cloud writes and live subscriptions are unavailable. See [photography credits](PHOTOS.md).
