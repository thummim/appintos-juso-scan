import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { resolve, basename } from 'node:path';
import MarkdownIt from 'markdown-it';
import { loadMeta, rootDir } from './lib/meta.ts';
import { step, header, info } from './lib/log.ts';

const md = new MarkdownIt({ html: true, linkify: true, typographer: true });

const STYLE = `
<style>
  :root { color-scheme: light dark; }
  html { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
  body { max-width: 720px; margin: 0 auto; padding: 32px 20px 80px; line-height: 1.7; color: #191F28; background: #F9FAFB; }
  @media (prefers-color-scheme: dark) { body { background: #0F1318; color: #E5E8EB; } }
  h1 { font-size: 28px; margin-top: 0; }
  h2 { font-size: 20px; margin-top: 32px; border-bottom: 1px solid #E5E8EB; padding-bottom: 6px; }
  table { border-collapse: collapse; width: 100%; margin: 16px 0; }
  th, td { border: 1px solid #E5E8EB; padding: 8px 12px; text-align: left; }
  th { background: rgba(49,130,246,0.08); }
  a { color: #3182F6; }
  hr { border: none; border-top: 1px solid #E5E8EB; margin: 32px 0; }
  code { background: rgba(0,0,0,0.06); padding: 2px 6px; border-radius: 4px; }
</style>
`;

function wrapHtml(title: string, body: string): string {
  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  ${STYLE}
</head>
<body>
${body}
</body>
</html>
`;
}

function render(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? `{{${k}}}`);
}

async function main() {
  header('Build docs');
  const meta = loadMeta();
  const root = rootDir();
  const docsDir = resolve(root, 'docs');
  const buildDir = resolve(docsDir, 'build');
  mkdirSync(buildDir, { recursive: true });

  const today = new Date().toISOString().slice(0, 10);
  const vars: Record<string, string> = {
    appName: meta.appName,
    tagline: meta.tagline,
    description: meta.description,
    developerName: meta.developer.name,
    developerEmail: meta.developer.email,
    date: today,
    year: String(new Date().getFullYear()),
  };

  const tmpls = readdirSync(docsDir).filter((f) => f.endsWith('.md.tmpl'));
  for (const tmpl of tmpls) {
    const name = tmpl.replace('.md.tmpl', '');
    await step(`${name}.html`, () => {
      const raw = readFileSync(resolve(docsDir, tmpl), 'utf-8');
      const filled = render(raw, vars);
      const body = md.render(filled);
      const title = `${name === 'index' ? meta.appName : name === 'privacy' ? '개인정보 처리방침' : name === 'terms' ? '서비스 이용약관' : name} | ${meta.appName}`;
      const out = name === 'index' ? 'index.html' : `${name}.html`;
      writeFileSync(resolve(buildDir, out), wrapHtml(title, body));
      info(`→ docs/build/${out}`);
    });
  }

  // .nojekyll so GitHub Pages serves files as-is
  writeFileSync(resolve(buildDir, '.nojekyll'), '');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
