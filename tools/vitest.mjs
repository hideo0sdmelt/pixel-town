/*
 * Vitest を起動する。
 * Windows でドライブ名が小文字（c:\…）の場所から起動すると、Vitest が同じファイルを別物として二重に読み込み、
 * 「runner が見つからない」で止まる。ドライブ名を大文字にした場所から起動し直す。
 */
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const cwd = process.cwd().replace(/^[a-z]:/, (d) => d.toUpperCase());
const bin = join(dirname(createRequire(import.meta.url).resolve('vitest/package.json')), 'vitest.mjs');
const r = spawnSync(process.execPath, [bin, ...process.argv.slice(2)], { cwd, stdio: 'inherit' });
process.exit(r.status ?? 1);
