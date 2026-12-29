import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import viteConfig from '../vite.config.ts';
import {
  CF_BEACON_SCRIPT,
  CF_BEACON_TOKEN,
  DESCRIPTION,
  GAME_NAME,
  GAME_URL,
  HUB_URL,
  OG_IMAGE,
  SEO_HEAD_MARKER,
  TITLE,
  YOUTUBE_CHANNEL,
  buildJsonLd,
  jsonLdScriptTag,
} from './seo.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

function transformWithViteConfig(html: string): string {
  const plugins = viteConfig.plugins ?? [];
  const seoPlugin = plugins.find(
    (
      plugin,
    ): plugin is {
      name: string;
      transformIndexHtml: { order: 'pre' | 'post'; handler: (input: string) => string };
    } =>
      Boolean(
        plugin &&
          typeof plugin === 'object' &&
          'name' in plugin &&
          plugin.name === 'inject-seo-head' &&
          'transformIndexHtml' in plugin,
      ),
  );
  if (!seoPlugin) {
    throw new Error('inject-seo-head plugin missing from vite.config.ts');
  }
  return seoPlugin.transformIndexHtml.handler(html);
}

describe('static SEO files', () => {
  it('robots.txt allows all bots and points to the sitemap', () => {
    const robots = read('public/robots.txt');
    expect(robots).toContain('User-agent: *');
    expect(robots).toContain('Allow: /');
    expect(robots).toContain(`Sitemap: ${GAME_URL}sitemap.xml`);
    for (const bot of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Claude-SearchBot']) {
      expect(robots).toContain(`User-agent: ${bot}`);
    }
  });

  it('sitemap.xml lists the case-studio URL', () => {
    const sitemap = read('public/sitemap.xml');
    expect(sitemap).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(sitemap).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(sitemap).toContain(`<loc>${GAME_URL}</loc>`);
  });

  it('llms.txt describes Case Studio and accurately discloses analytics', () => {
    const llms = read('public/llms.txt');
    expect(llms).toContain(`# ${GAME_NAME}`);
    expect(llms).toContain(GAME_URL);
    expect(llms).toContain(HUB_URL);
    expect(llms).toContain(YOUTUBE_CHANNEL);
    expect(llms).toContain('Cloudflare Web Analytics');
    expect(llms).toContain('cookie-free');
    expect(llms).toContain('aggregate traffic and performance metrics');
    expect(llms).not.toContain('no cross-site tracking, and no personal data collected');
  });
});

describe('index.html single-source SEO wiring', () => {
  it('keeps SEO metadata and beacon token out of raw index.html', () => {
    const rawHtml = read('index.html');
    expect(rawHtml).toContain(SEO_HEAD_MARKER);
    expect(rawHtml.split(SEO_HEAD_MARKER)).toHaveLength(2);
    expect(rawHtml).not.toContain(CF_BEACON_TOKEN);
    expect(rawHtml).not.toContain('application/ld+json');
    expect(rawHtml).not.toContain('static.cloudflareinsights.com');
    expect(rawHtml).not.toContain('og:title');
  });

  it('injects title, meta tags, JSON-LD, and Cloudflare beacon via vite.config.ts', () => {
    const transformed = transformWithViteConfig(read('index.html'));
    expect(transformed).not.toContain(SEO_HEAD_MARKER);
    expect(transformed).toContain(`<title>${TITLE}</title>`);
    expect(transformed).toContain(`<meta name="description" content="${DESCRIPTION}">`);
    expect(transformed).toContain(`<link rel="canonical" href="${GAME_URL}">`);
    expect(transformed).toContain(`<meta property="og:title" content="${TITLE}">`);
    expect(transformed).toContain(`<meta property="og:description" content="${DESCRIPTION}">`);
    expect(transformed).toContain(`<meta property="og:image" content="${OG_IMAGE}">`);
    expect(transformed).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect(transformed).toContain(jsonLdScriptTag());
    expect(transformed).toContain(CF_BEACON_SCRIPT);

    const parsed = JSON.parse(buildJsonLd());
    expect(parsed['@graph'][0]['@type']).toBe('VideoGame');
    expect(parsed['@graph'][0].name).toBe(GAME_NAME);
  });
});
