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

Cloudflare Workers serves only the compiled files in `seven-dist`. With Wrangler installed and signed in, run `npm run deploy`. The configuration includes SPA fallback and static response headers. To deploy directly from GitHub using Workers Builds, connect this repository in the Cloudflare dashboard, select main, set the build command to `npm run build` and use `npx wrangler deploy` as the deploy command. Do not upload the source directory as site assets.

## Optional backend

The Node server and PostgreSQL migrations are separate from the public static edition. They are provided for development with a dedicated Neon project and managed Google sign-in. Keep all credentials on the server. No database or private planner snapshot is included. The server requires the non-owner role seven_app, DB neondb and managed Neon Auth. Review migration dependencies and permissions before use. Override VITE_STATIC_ONLY=false during the optional backend build. Set DATABASE_URL, NEON_AUTH_URL, NEON_JWKS_URL and ORIGIN via server environment variables and start with `npm start`. Do not enable public registration until provider configuration and security testing are complete.

The development backend does not support uploading attachments, live multi-device subscriptions or queued offline cloud writes. External calendar sync, push and real-time collaboration are not included. See [photography credits](PHOTOS.md).
