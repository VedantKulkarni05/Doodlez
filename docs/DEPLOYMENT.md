# Static website deployment

The Doodlez Bits website is a Next.js static export. No API, database, runtime secrets or server process is needed to serve it. Build from the repository root using Node 22 (the tested version is 22.23.2), Python 3.12 or compatible Python 3, and the pinned pnpm version in the root package manifest.

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run web:check
pnpm run web:build
pnpm --filter @doodlez-bits/web preview
```

Serve the contents of `apps/web/out` at the site's root. The host must support directory index pages, a real 404 status using the exported 404 page, and the trailing-slash route convention. Do not rewrite every missing URL to the homepage.

## Optional Vercel configuration

The root `vercel.json` is the verified static-host configuration. Use the repository root as the project root, Other framework preset, Node 22.x, and `ENABLE_EXPERIMENTAL_COREPACK=1` to use the pinned pnpm version. The configuration specifies the frozen install, complete web build and output directory. Verify that the build image exposes both `python` and `python3` (the workspace uses Python for SVG validation), and that pnpm matches the root manifest. Vercel preview and production builds have passed.

Keep staging and preview deployments protected with the provider's access controls. A robots policy is not authentication, nor does a disallow guarantee that an externally linked URL will never appear in search. Connecting a repository can trigger deployment; do not connect until the maintainer has authorized it.

The production origin is `https://doodlez-bits.vercel.app`, and the website is publicly accessible. Keep preview and staging deployments protected. Production indexing is controlled by the approved `DOODLEZ_INDEXABLE` and `DOODLEZ_SITE_URL` build-time settings; a production environment name alone does not imply public access or indexability.

### Vercel Web Analytics

The website includes Vercel's official Next.js App Router integration. To collect data, enable **Web Analytics** for the Vercel project in its dashboard, then deploy the site. No analytics environment variables or custom tracking events are required. Vercel adds its Analytics script and intake routes after deployment, including routes under `/_vercel/insights/*`; this is handled by Vercel and does not change the static export output directory or the Other framework preset. The existing security headers do not set a Content Security Policy or apply immutable caching outside `/_next/static/`.

Vercel describes Web Analytics as aggregated, anonymous measurement that does not use third-party cookies. Page views can include the URL, filtered query parameters, referrer, approximate geolocation, device/browser information and timestamp; visitor identification uses a request hash discarded after 24 hours. Do not place personal or sensitive information in page paths or query parameters. Review the site's privacy disclosures and any consent obligations that apply to its audience before enabling analytics; this implementation does not determine those obligations.

## Search and social previews

An ordinary build emits noindex/nofollow metadata, a disallow-all robots file, and an empty sitemap. It does not contain guessed canonical or social URLs.

Only after an HTTPS production origin is approved and the site is ready to be indexed, set these build-time variables in the production environment:

- `DOODLEZ_INDEXABLE=1`
- `DOODLEZ_SITE_URL`: the approved HTTPS origin, without a path, credentials, custom port, query or fragment.

Do not set these for preview builds. Non-production Vercel environments ignore the indexing switch. The enabled build emits route-specific canonical and social metadata, a branded 1200×630 social image, and a sitemap covering every public page. If the README artwork changes, regenerate the image with `python -B scripts/build_social_preview.py` (requires `rsvg-convert`; not needed for normal builds). Rebuild when changing the domain or these settings. A launch build should never use a placeholder host.

## Verify on the selected host

- Build from a clean checkout with the frozen lockfile.
- Check the home, explorer, all sticker detail and documentation routes and their resources.
- Check direct navigation and refresh, genuine HTTP 404 status and recovery links.
- Check HTTPS, canonical redirects, security headers, immutable hashed Next assets and appropriate HTML caching.
- Verify preview access controls; confirm preview builds do not advertise a public sitemap.
- Verify the public sitemap, robots policy, canonical URLs and social image on the approved production origin.
- Run browser QA against the final candidate and check provider build logs before release.

The build and local QA are separate from hosted verification. No deployment or publication is implied by passing the local checks.
