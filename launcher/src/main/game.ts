import { spawn, type ChildProcess } from 'node:child_process';
import type { GameState, GameStatus, LauncherConfig } from '../shared/ipc';
import { info, warn, error, writeRaw } from './logger';

type StateListener = (status: GameStatus) => void;
type LogListener = (line: string) => void;

let child: ChildProcess | null = null;
let state: GameState = 'stopped';
const stateListeners = new Set<StateListener>();
const logListeners = new Set<LogListener>();

/** 广播状态变化 */
function setState(next: GameState): void {
  state = next;
  const status = getStatus();
  for (const listener of stateListeners) listener(status);
}

/** 广播日志行 */
function emitLog(line: string): void {
  writeRaw(line);
  for (const listener of logListeners) listener(line);
}

/** 构造 Unity 启动参数 */
function buildArgs(config: LauncherConfig): string[] {
  const args: string[] = [];
  if (config.unityProject) {
    args.push('-projectpath', config.unityProject);
  }
  if (config.windowSize === 'fullscreen') {
    args.push('-screen-fullscreen', '1');
  } else if (config.windowSize) {
    const parts = config.windowSize.split('x');
    if (parts.length === 2) {
      const width = Number(parts[0]);
      const height = Number(parts[1]);
      if (width > 0 && height > 0) {
        args.push('-screen-fullscreen', '0');
        args.push('-screen-width', String(width), '-screen-height', String(height));
      }
    }
  }
  if (config.extraArgs) {
    args.push(...config.extraArgs.split(/\s+/).filter(Boolean));
  }
  return args;
}

/** 启动 Unity 游戏进程 */
export function startGame(config: LauncherConfig): void {
  if (child) {
    warn('game', 'already running');
    return;
  }
  if (!config.unityExecutable) {
    error('game', 'executable not set');
    return;
  }
  const args = buildArgs(config);
  info('game', `starting - ${config.unityExecutable}`);
  child = spawn(config.unityExecutable, args, {
    cwd: config.unityProject || undefined,
    stdio: ['ignore', 'pipe', 'pipe']
  });
  child.stdout?.on('data', (chunk: Buffer) => emitLog(chunk.toString().trimEnd()));
  child.stderr?.on('data', (chunk: Buffer) => emitLog(chunk.toString().trimEnd()));
  child.on('error', (err) => {
    error('game', `spawn failed - ${err.message}`);
    child = null;
    setState('stopped');
  });
  child.on('exit', (code) => {
    info('game', `exited - code ${code}`);
    child = null;
    setState('stopped');
  });
  setState('running');
}

/** 停止 Unity 游戏进程 */
export function stopGame(): void {
  if (!child) {
    warn('game', 'not running');
    return;
  }
  info('game', 'stopping');
  setState('stopping');
  child.kill();
}

/** 获取当前游戏状态 */
export function getStatus(): GameStatus {
  return {
    state,
    pid: child?.pid ?? null
  };
}

/** 订阅状态变化 返回取消订阅函数 */
export function onState(listener: StateListener): () => void {
  stateListeners.add(listener);
  return () => stateListeners.delete(listener);
}

/** 订阅游戏日志 返回取消订阅函数 */
export function onLog(listener: LogListener): () => void {
  logListeners.add(listener);
  return () => logListeners.delete(listener);
}
