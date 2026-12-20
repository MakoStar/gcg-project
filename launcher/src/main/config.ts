import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { LauncherConfig } from '../shared/ipc';
import { info, warn } from './logger';
import { configPath, findGameExe, GAME_EXE } from './paths';

const defaults: LauncherConfig = {
  gameDir: '',
  unityExecutable: '',
  unityProject: '',
  fullscreen: true,
  windowSize: 'fullscreen',
  extraArgs: '-gcg-save-path'
};

/** 探测打包游戏路径 */
function detectGame(): string {
  const path = findGameExe();
  if (path) {
    info('config', `game detected - ${path}`);
  }
  return path;
}

/** 读取配置 不存在则返回默认值 */
export function loadConfig(): LauncherConfig {
  const file = configPath();
  let config: LauncherConfig = { ...defaults };
  if (existsSync(file)) {
    try {
      const raw = readFileSync(file, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<LauncherConfig>;
      config = { ...defaults, ...parsed };
    } catch {
      warn('config', 'parse failed use defaults');
    }
  } else {
    info('config', 'not found use defaults');
  }
  if (!config.unityExecutable) {
    config.unityExecutable = detectGame();
  }
  if (!config.gameDir && config.unityExecutable) {
    const exe = config.unityExecutable;
    config.gameDir = exe.endsWith(GAME_EXE) ? dirname(exe) : exe;
  }
  return config;
}

/** 保存配置到文件 */
export function saveConfig(config: LauncherConfig): void {
  const file = configPath();
  mkdirSync(dirname(file), { recursive: true });
  if (config.gameDir) {
    config.unityExecutable = join(config.gameDir, GAME_EXE);
  }
  writeFileSync(file, JSON.stringify(config, null, 2), 'utf-8');
  info('config', 'saved');
}
