import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

describe('static SEO files', () => {
  it('robots.txt allows all bots and points to the sitemap', () => {
    const robots = read('public/robots.txt');
    expect(robots).toContain('User-agent: *');
    expect(robots).toContain('Allow: /');
    expect(robots).toContain('Sitemap: https://aramakes.github.io/case-studio/sitemap.xml');
    for (const bot of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Claude-SearchBot']) {
      expect(robots).toContain(`User-agent: ${bot}`);
    }
  });

  it('sitemap.xml lists the case-studio URL', () => {
    const sitemap = read('public/sitemap.xml');
    expect(sitemap).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(sitemap).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(sitemap).toContain('<loc>https://aramakes.github.io/case-studio/</loc>');
  });

  it('llms.txt describes Case Studio and discloses analytics', () => {
    const llms = read('public/llms.txt');
    expect(llms).toContain('# Case Studio');
    expect(llms).toContain('https://aramakes.github.io/case-studio/');
    expect(llms).toContain('https://aramakes.github.io/ara-games/');
    expect(llms).toContain('Cloudflare Web Analytics');
    expect(llms).toContain('cookie-free');
    expect(llms).toContain('anonymous, aggregate');
    expect(llms).toContain('no cross-site tracking');
    expect(llms).toContain('no personal data');
  });
});

describe('index.html SEO wiring', () => {
  it('has JSON-LD VideoGame script and Cloudflare beacon', () => {
    const html = read('index.html');
    expect(html).toContain('application/ld+json');
    expect(html).toContain('"@type":"VideoGame"');
    expect(html).toContain('"name":"Case Studio"');
    expect(html).toContain('static.cloudflareinsights.com/beacon.min.js');
    expect(html).toContain('data-cf-beacon');
    expect(html).toContain('504e2c02cff5484c8492e10f00df7e23');
  });

  it('has Open Graph and Twitter meta tags', () => {
    const html = read('index.html');
    expect(html).toContain('og:title');
    expect(html).toContain('og:description');
    expect(html).toContain('og:image');
    expect(html).toContain('twitter:card');
    expect(html).toContain('rel="canonical"');
  });
});
