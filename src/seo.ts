export const GAME_URL = 'https://aramakes.github.io/case-studio/';
export const HUB_URL = 'https://aramakes.github.io/ara-games/';
export const OG_IMAGE = 'https://aramakes.github.io/ara-games/og-card.png';
export const YOUTUBE_CHANNEL = 'https://www.youtube.com/@ARA_Makes';

export const TITLE = 'Case Studio — Free Phone Case Designer Game | ARA Games';
export const DESCRIPTION =
  'Design a colourful phone case in this free, ad-free browser game by ARA Games. Spray paint, brush, pen, and glitter, blend and smudge, dry with a hair dryer, add stickers, save designs, and show them off in 3D.';

export const CF_BEACON_TOKEN = '504e2c02cff5484c8492e10f00df7e23';
export const CF_BEACON_SCRIPT = `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${CF_BEACON_TOKEN}"}'></script>`;

export function buildJsonLd(): string {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'VideoGame',
        name: 'Case Studio',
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
          name: 'ARA Games',
          url: HUB_URL,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'ARA Games',
            item: HUB_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Case Studio',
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
