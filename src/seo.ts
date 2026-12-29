export const GAME_NAME = 'Case Studio';
export const SITE_NAME = 'ARA Games';
export const GAME_URL = 'https://aramakes.github.io/case-studio/';
export const HUB_URL = 'https://aramakes.github.io/ara-games/';
export const OG_IMAGE = 'https://aramakes.github.io/ara-games/og-card.png';
export const YOUTUBE_CHANNEL = 'https://www.youtube.com/@ARA_Makes';

export const TITLE = `${GAME_NAME} — Free Phone Case Designer Game | ${SITE_NAME}`;
export const DESCRIPTION =
  'Design a colourful phone case in this free, ad-free browser game by ARA Games. Spray paint, brush, pen, and glitter, blend and smudge, dry with a hair dryer, add stickers, save designs, and show them off in 3D.';
export const THEME_COLOR = '#04080f';

export const CF_BEACON_TOKEN = '504e2c02cff5484c8492e10f00df7e23';
export const CF_BEACON_SCRIPT = `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${CF_BEACON_TOKEN}"}'></script>`;

export const SEO_HEAD_MARKER = '<!-- seo:head -->';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildJsonLd(): string {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'VideoGame',
        name: GAME_NAME,
        description: DESCRIPTION,
        url: GAME_URL,
        image: OG_IMAGE,
        genre: 'Creative DIY',
        applicationCategory: 'Game',
        operatingSystem: 'Web Browser',
        playMode: 'SinglePlayer',
        isAccessibleForFree: true,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        isPartOf: {
          '@type': 'CollectionPage',
          name: SITE_NAME,
          url: HUB_URL,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: SITE_NAME,
            item: HUB_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: GAME_NAME,
            item: GAME_URL,
          },
        ],
      },
    ],
  };
  return JSON.stringify(graph).replace(/</g, '\\u003c');
}

export function jsonLdScriptTag(): string {
  return `<script type="application/ld+json">${buildJsonLd()}</script>`;
}

export function buildSeoHeadHtml(): string {
  const title = escapeHtml(TITLE);
  const description = escapeHtml(DESCRIPTION);
  const gameUrl = escapeHtml(GAME_URL);
  const ogImage = escapeHtml(OG_IMAGE);
  const siteName = escapeHtml(SITE_NAME);
  const themeColor = escapeHtml(THEME_COLOR);

  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}">`,
    `<link rel="canonical" href="${gameUrl}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${siteName}">`,
    `<meta property="og:url" content="${gameUrl}">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:image" content="${ogImage}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${title}">`,
    `<meta name="twitter:description" content="${description}">`,
    `<meta name="twitter:image" content="${ogImage}">`,
    `<meta name="theme-color" content="${themeColor}">`,
    jsonLdScriptTag(),
    CF_BEACON_SCRIPT,
  ].join('\n');
}

export function injectSeoHead(html: string): string {
  const count = html.split(SEO_HEAD_MARKER).length - 1;
  if (count !== 1) {
    throw new Error(`Expected exactly one ${SEO_HEAD_MARKER} marker in index.html, found ${count}`);
  }
  return html.replace(SEO_HEAD_MARKER, () => buildSeoHeadHtml());
}
