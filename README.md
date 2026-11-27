# Tiboes Assemble

An independent avatar archive drawn from [Jonny's X thread](https://x.com/roach998664/status/2126177603900022961). The original portrait is Tibo (@thsottiaux). The collector and DM contact is Jonny (@roach998664).

## Run locally

With Node.js and Python 3 installed:

```sh
npm run build
npm run preview
```

Open http://127.0.0.1:4173. The generated site has no runtime dependencies and the roster is rendered in the HTML.

## Update the roster

Edit `src/roster.json` and add a matching 400×400 WebP to `public/assets/avatars/` using the lowercase X handle as the filename. Record the source post and avatar URL in the entry. Keep the original first so it occupies the radar center. The radar displays the entire roster as an orbit. The separate filmstrip view opens at `/#roster`. Both views fit within the viewport. Mark the latest discovery with `"newSignal": true` and clear the marker from the prior discovery.

The build generates the sitemap, crawler files, and linked data from the roster. Font licenses are included beside the font files.

## Deploy

From an authenticated Cloudflare Wrangler session with access to the domain, run `npm run deploy`. Wrangler serves `dist/` on `tiboes.here` and `tiboes.lxwkm.com` as a static Worker. The canonical URL is `https://tiboes.here/`.
