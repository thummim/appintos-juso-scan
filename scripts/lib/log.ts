const C = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  bold: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
};

export async function step<T>(name: string, fn: () => Promise<T> | T): Promise<T> {
  const start = Date.now();
  process.stdout.write(`${C.cyan}▸${C.reset} ${C.bold}${name}${C.reset} ${C.dim}...${C.reset}\n`);
  try {
    const result = await fn();
    const ms = Date.now() - start;
    process.stdout.write(`  ${C.green}✓${C.reset} ${C.dim}${ms}ms${C.reset}\n`);
    return result;
  } catch (e) {
    process.stdout.write(`  ${C.red}✗ ${(e as Error).message}${C.reset}\n`);
    throw e;
  }
}

export function info(msg: string): void {
  process.stdout.write(`  ${C.dim}${msg}${C.reset}\n`);
}

export function warn(msg: string): void {
  process.stdout.write(`  ${C.yellow}⚠ ${msg}${C.reset}\n`);
}

export function header(msg: string): void {
  process.stdout.write(`\n${C.bold}━━━ ${msg} ━━━${C.reset}\n\n`);
}
