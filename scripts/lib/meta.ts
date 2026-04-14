import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execSync } from 'node:child_process';

export interface AppMeta {
  appName: string;
  version: string;
  category: string;
  tagline: string;
  description: string;
  tags: string[];
  ageRating: string;
  primaryColor: string;
  icon: string;
  developer: { name: string; email: string; type: 'individual' | 'business' };
  urls: { privacy: string; terms: string; support: string; homepage: string };
  screenshots: { name: string; address: string; step: string; caption: string }[];
}

const ROOT = resolve(import.meta.dirname, '../..');

export function loadMeta(): AppMeta {
  const raw = readFileSync(resolve(ROOT, 'app-meta.json'), 'utf-8');
  const meta = JSON.parse(raw) as AppMeta;
  // Resolve __USER__ placeholder using gh CLI (best-effort)
  try {
    const user = execSync('gh api user --jq .login', { encoding: 'utf-8' }).trim();
    if (user) {
      const replaceUser = <T>(v: T): T =>
        typeof v === 'string' ? (v.replaceAll('__USER__', user) as T) : v;
      meta.urls.privacy = replaceUser(meta.urls.privacy);
      meta.urls.terms = replaceUser(meta.urls.terms);
      meta.urls.homepage = replaceUser(meta.urls.homepage);
    }
  } catch {
    // gh not authed yet — leave placeholders, release script will warn
  }
  return meta;
}

export function rootDir(): string {
  return ROOT;
}
