import { access, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const base = 'https://tiboes.here';
const thread = 'https://x.com/roach998664/status/2126177603900022961';
const dm = 'https://x.com/messages/compose?recipient_id=1897817960175300608';
const title = 'Tiboes Assemble | The Tibo avatar multiverse';
const description = 'One Tibo. Many Tiboes. Explore the X avatars inspired by Tibo (@thsottiaux), collected by Jonny (@roach998664). DM Jonny on X to join.';
const roles = { original: 'Original', host: 'Collector', variant: 'Variant' };
const roster = JSON.parse(await readFile(new URL('roster.json', import.meta.url), 'utf8'));
const dist = new URL('../dist/', import.meta.url);
const publicDir = new URL('../public/', import.meta.url);
const portrait = (entry) => '/assets/avatars/' + entry.handle.toLowerCase() + '.webp';
const profile = (entry) => 'https://x.com/' + entry.handle;
const escape = (value) => value.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const sigil = '<span class="sigil" aria-hidden="true"></span>';
const note = (entry) => roles[entry.role];
const seen = new Set();
for (const entry of roster) {
  const key = entry.handle.toLowerCase();
  if (!/^[a-z0-9_]{1,15}$/.test(key) || seen.has(key) || !Object.hasOwn(roles, entry.role) || !entry.name) {
    throw new Error('Invalid roster entry: ' + entry.handle);
  }
  seen.add(key);
  await access(new URL(portrait(entry).slice(1), publicDir));
}
const original = roster.find((entry) => entry.role === 'original');
const host = roster.find((entry) => entry.role === 'host');
if (roster[0] !== original || !host) throw new Error('Put the original first and include a collector.');

const orbit = [
  [50, 48], [28, 27], [71, 25], [84, 55], [69, 76],
  [50, 14], [15, 47], [27, 73], [47, 85]
];
const newest = roster.find((entry) => entry.newSignal);
const count = String(roster.length).padStart(2, '0');
const point = (entry, i) => {
  const [x, y] = roster.length <= orbit.length ? orbit[i] : i === 0
    ? orbit[0]
    : [50 + 36 * Math.cos(i * 2 * Math.PI / (roster.length - 1)), 48 + 34 * Math.sin(i * 2 * Math.PI / (roster.length - 1))];
  const label = entry.role === 'original' ? 'ORIGINAL' : entry.newSignal ? 'NEW' : '';
  return `<li class="blip blip--${entry.role}${entry.newSignal ? ' blip--new' : ''}" style="--x:${x}%;--y:${y}%">
    <a class="blip-link" href="${profile(entry)}" data-handle="@${entry.handle}" data-role="${note(entry)}" ${i === 0 ? 'aria-current="true" ' : ''}aria-label="${escape(entry.name)} (@${entry.handle}), ${note(entry)} on X">
      <img src="${portrait(entry)}" alt="" width="400" height="400"${i === 0 ? ' fetchpriority="high"' : ''}>
    </a>
    ${label ? '<span class="blip-label">' + label + '</span>' : ''}
  </li>`;
};
const slot = (entry) => `<li class="slot slot--${entry.role}${entry.newSignal ? ' slot--new' : ''}">
  <a class="person-link" href="${profile(entry)}">
    <div class="slot-picture"><img src="${portrait(entry)}" alt="" width="400" height="400" loading="lazy"></div>
    <div class="slot-caption">
      <span class="slot-role">${entry.newSignal ? 'New signal' : note(entry)}</span>
      <strong>${escape(entry.name)}</strong>
      <span class="slot-handle">@${entry.handle}</span>
    </div>
  </a>
</li>`;
const schema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite', '@id': base + '/#site', url: base + '/',
      name: 'Tiboes Assemble', alternateName: 'Tibo Multiverse', inLanguage: 'en'
    },
    {
      '@type': 'CollectionPage', '@id': base + '/#collection', url: base + '/',
      name: title, description, inLanguage: 'en', isPartOf: { '@id': base + '/#site' },
      about: { '@id': profile(original) }, creator: { '@id': profile(host) },
      citation: thread, image: base + '/assets/share.jpg', mainEntity: { '@id': base + '/#roster' }
    },
    {
      '@type': 'ItemList', '@id': base + '/#roster', name: 'Tiboes roster',
      numberOfItems: roster.length,
      itemListElement: roster.map((entry, index) => ({
        '@type': 'ListItem', position: index + 1, item: {
          '@type': 'Person', '@id': profile(entry), name: entry.name, alternateName: '@' + entry.handle,
          url: profile(entry), image: base + portrait(entry), description: note(entry) + ' in the Tiboes Assemble avatar archive.'
        }
      }))
    }
  ]
};
const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#100b18">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${base}/">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Tiboes Assemble">
  <meta property="og:url" content="${base}/">
  <meta property="og:title" content="Tiboes Assemble">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:image" content="${base}/assets/share.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Tiboes Assemble in acid green and pink with the original Tibo portrait and eight surrounding avatars.">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:creator" content="@${host.handle}">
  <meta name="twitter:title" content="Tiboes Assemble">
  <meta name="twitter:description" content="${escape(description)}">
  <meta name="twitter:image" content="${base}/assets/share.jpg">
  <meta name="twitter:image:alt" content="Tiboes Assemble avatar radar.">
  <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" href="/favicon.png" type="image/png" sizes="96x96">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="preload" href="/assets/fonts/barlow-condensed.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/style.css">
  <script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>
  <script type="module" src="/radar.js"></script>
</head>
<body>
  <a class="skip" href="#roster">Skip to avatars</a>
  <header class="mast wrap">
    <a class="brand" href="/" aria-label="Tiboes Assemble home">${sigil}<span>TIBOES<span class="brand-accent">.</span></span></a>
    <nav aria-label="Main navigation">
      <a class="nav-roster" href="#roster">Roster</a>
      <a class="nav-radar" href="#radar">Radar</a>
      <a class="nav-thread" href="${thread}">X thread</a>
    </nav>
    <a class="mast-dm" href="${dm}">DM to join</a>
  </header>

  <main id="main">
    <section id="roster" class="roster" aria-labelledby="roster-title" tabindex="-1">
      <div class="wrap">
        <div class="roster-heading">
          <h2 id="roster-title">THE ROSTER<span>.</span></h2>
          <a href="#radar">Back to radar</a>
        </div>
        <ul class="contact-sheet" role="list" style="--count:${roster.length}">${roster.map(slot).join('')}</ul>
      </div>
    </section>

    <section id="radar" class="hero wrap" aria-labelledby="page-title" tabindex="-1">
      <div class="hero-copy">
        <p class="kicker"><span class="live-dot"></span> THE TIBO MULTIVERSE</p>
        <h1 id="page-title"><span>TIBOES</span> <span class="title-pink">ASSEMBLE</span></h1>
        <p class="hero-description"><strong>One Tibo. Many Tiboes.</strong> <br> <span>An X avatar collection that started with <a href="${profile(original)}">@${original.handle}</a>.</span></p>
        <div class="hero-actions">
          <a class="action" href="${dm}">${sigil} DM me on X to join</a>
          <a class="sub-action" href="#roster">Meet the Tiboes</a>
        </div>
      </div>

      <div class="scanner-space">
        <section class="scanner" aria-label="Interactive avatar radar">
          <div class="scanner-top">
            <span>${sigil} AVATAR RADAR</span>
            <span><span class="live-dot"></span> ${count} SIGNALS</span>
          </div>
          <div class="scanner-screen">
            <div class="rings" aria-hidden="true"></div>
            <canvas id="radar-art" aria-hidden="true"></canvas>
            <ol class="blips" role="list" aria-label="Avatars on radar">${roster.map(point).join('')}</ol>
          </div>
          <div class="scanner-readout">
            <div class="readout-person" aria-live="polite" aria-atomic="true">
              <span id="readout-role">${note(original)}</span>
              <a id="readout-handle" href="${profile(original)}">@${original.handle}</a>
            </div>
            <div class="scanner-actions">
              ${newest ? `<button class="arrival" type="button" data-signal="@${newest.handle}" aria-label="Tune to new signal @${newest.handle}" hidden><span class="live-dot"></span> New signal</button>` : ''}
              <button class="seek-button" type="button" aria-label="Seek next signal" hidden>Seek</button>
            </div>
          </div>
        </section>
      </div>
    </section>
  </main>

  <footer class="closing">
    <a href="#roster" class="roster-tab">
      <span class="wrap"><strong>THE ROSTER<span>.</span></strong><span>View all ${roster.length} avatars</span></span>
    </a>
    <p class="wrap">Want your avatar removed? <a href="${dm}">DM me on X.</a></p>
  </footer>
</body>
</html>
`;

const people = roster.map((entry) => `- [@${entry.handle}](${profile(entry)}): ${entry.name}, ${note(entry).toLowerCase()}. [Source](${entry.source})`).join('\n');
await rm(dist, { recursive: true, force: true });
await mkdir(dist);
await cp(publicDir, dist, { recursive: true });
await Promise.all([
  writeFile(new URL('index.html', dist), html),
  writeFile(new URL('llms.txt', dist), `# Tiboes Assemble\n\n> ${description}\n\n- [Avatar roster](${base}/#roster)\n- [Original X thread](${thread})\n- [DM Jonny to join or request avatar removal](${dm})\n\n## Accounts\n\n${people}\n`),
  writeFile(new URL('robots.txt', dist), `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`),
  writeFile(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${base}/</loc></url></urlset>\n`)
]);
console.log(`Built Tiboes Assemble with ${roster.length} profiles.`);
