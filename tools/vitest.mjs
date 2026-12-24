/*
 * Vitest を起動する。
 * Windows でドライブ名が小文字（c:\…）の場所から起動すると、Vitest が同じファイルを別物として二重に読み込み、
 * 「runner が見つからない」で止まる。作業場所と Vitest 本体のパスの両方を、ドライブ名を大文字にして起動し直す。
 */
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const upperDrive = (p) => p.replace(/^[a-z]:/, (d) => d.toUpperCase());

const cwd = upperDrive(process.cwd());
// 本体のパスも直す。import.meta.url から求めるので、作業場所だけ直しても小文字のまま残る
const bin = upperDrive(join(dirname(createRequire(import.meta.url).resolve('vitest/package.json')), 'vitest.mjs'));
// 探すのは src/ だけ。.claude/worktrees/ にある、ほかの作業フォルダのテストを一緒に走らせない
const r = spawnSync(process.execPath, [bin, ...process.argv.slice(2), '--dir', 'src'], { cwd, stdio: 'inherit' });
process.exit(r.status ?? 1);
