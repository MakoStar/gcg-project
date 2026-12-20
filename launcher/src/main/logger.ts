import { appendFileSync, existsSync, mkdirSync, renameSync, unlinkSync } from 'node:fs';
import { dirname } from 'node:path';
import { cacheDir, playerLogPath, playerPrevLogPath } from './paths';

let rotated = false;

/** 轮转日志 保留当前与上一份 */
function rotate(): void {
  if (rotated) return;
  rotated = true;
  try {
    const current = playerLogPath();
    const previous = playerPrevLogPath();
    mkdirSync(dirname(current), { recursive: true });
    mkdirSync(cacheDir(), { recursive: true });
    if (existsSync(current)) {
      if (existsSync(previous)) unlinkSync(previous);
      renameSync(current, previous);
    }
  } catch {
    console.log('error: logger - rotate failed');
  }
}

/** 写一行到 Player.log */
export function writeRaw(line: string): void {
  rotate();
  try {
    appendFileSync(playerLogPath(), `${line}\n`);
  } catch {
    console.log('error: logger - write failed');
  }
}

/** 写一行日志到文件和控制台 */
export function log(level: string, scope: string, message: string): void {
  const line = `${level}: ${scope} - ${message}`;
  console.log(line);
  writeRaw(`${new Date().toISOString()} ${line}`);
}

/** 记录普通信息 */
export function info(scope: string, message: string): void {
  log('info', scope, message);
}

/** 记录警告 */
export function warn(scope: string, message: string): void {
  log('warn', scope, message);
}

/** 记录错误 */
export function error(scope: string, message: string): void {
  log('error', scope, message);
}
