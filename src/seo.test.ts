import { describe, expect, it } from 'vitest';
import {
  CF_BEACON_SCRIPT,
  CF_BEACON_TOKEN,
  DESCRIPTION,
  GAME_URL,
  HUB_URL,
  OG_IMAGE,
  SEO_HEAD_MARKER,
  THEME_COLOR,
  TITLE,
  buildJsonLd,
  buildSeoHeadHtml,
  injectSeoHead,
  jsonLdScriptTag,
} from './seo.ts';

describe('SEO constants', () => {
  it('uses the correct game URL and hub URL', () => {
    expect(GAME_URL).toBe('https://aramakes.github.io/case-studio/');
    expect(HUB_URL).toBe('https://aramakes.github.io/ara-games/');
  });

  it('has a non-empty title and description', () => {
    expect(TITLE).toContain('Case Studio');
    expect(DESCRIPTION.length).toBeGreaterThan(50);
  });

  it('has the Cloudflare beacon token and script', () => {
    expect(CF_BEACON_TOKEN).toMatch(/^[a-f0-9]{32}$/);
    expect(CF_BEACON_SCRIPT).toContain('static.cloudflareinsights.com/beacon.min.js');
    expect(CF_BEACON_SCRIPT).toContain(CF_BEACON_TOKEN);
  });
});

describe('buildJsonLd', () => {
  it('produces valid JSON-LD with VideoGame and BreadcrumbList', () => {
    const json = buildJsonLd();
    const parsed = JSON.parse(json);

    expect(parsed['@context']).toBe('https://schema.org');
    expect(parsed['@graph']).toHaveLength(2);

    const videoGame = parsed['@graph'][0];
    expect(videoGame['@type']).toBe('VideoGame');
    expect(videoGame.name).toBe('Case Studio');
    expect(videoGame.url).toBe(GAME_URL);
    expect(videoGame.image).toBe(OG_IMAGE);
    expect(videoGame.genre).toBe('Creative DIY');
    expect(videoGame.isAccessibleForFree).toBe(true);
    expect(videoGame.offers.price).toBe('0');
    expect(videoGame.isPartOf['@type']).toBe('CollectionPage');
    expect(videoGame.isPartOf.url).toBe(HUB_URL);

    const breadcrumb = parsed['@graph'][1];
    expect(breadcrumb['@type']).toBe('BreadcrumbList');
    expect(breadcrumb.itemListElement).toHaveLength(2);
    expect(breadcrumb.itemListElement[0].name).toBe('ARA Games');
    expect(breadcrumb.itemListElement[1].name).toBe('Case Studio');
  });

  it('escapes < characters for safe HTML embedding', () => {
    const json = buildJsonLd();
    expect(json).not.toContain('<');
  });
});

describe('jsonLdScriptTag', () => {
  it('wraps JSON-LD in a script tag', () => {
    const tag = jsonLdScriptTag();
    expect(tag).toMatch(/^<script type="application\/ld\+json">/);
    expect(tag).toMatch(/<\/script>$/);
    expect(tag).toContain('VideoGame');
  });
});

describe('buildSeoHeadHtml and injectSeoHead', () => {
  it('renders meta tags, theme color, JSON-LD, and beacon script', () => {
    const head = buildSeoHeadHtml();
    expect(head).toContain(`<title>${TITLE}</title>`);
    expect(head).toContain(`<meta name="theme-color" content="${THEME_COLOR}">`);
    expect(head).toContain(jsonLdScriptTag());
    expect(head).toContain(CF_BEACON_SCRIPT);
  });

  it('replaces exactly one SEO marker in HTML', () => {
    const result = injectSeoHead(`<head>\n${SEO_HEAD_MARKER}\n</head>`);
    expect(result).not.toContain(SEO_HEAD_MARKER);
    expect(result).toContain(CF_BEACON_SCRIPT);
  });

  it('throws when the SEO marker is missing or duplicated', () => {
    expect(() => injectSeoHead('<head></head>')).toThrow(/found 0/);
    expect(() => injectSeoHead(`<head>${SEO_HEAD_MARKER}${SEO_HEAD_MARKER}</head>`)).toThrow(/found 2/);
  });
});
