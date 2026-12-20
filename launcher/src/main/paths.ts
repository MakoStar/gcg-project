import { app } from 'electron';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** 获取安装目录 打包后为 exe 所在目录 开发时为项目根 */
export function installDir(): string {
  if (app.isPackaged) {
    return dirname(app.getPath('exe'));
  }
  return app.getAppPath();
}

/** 获取游戏 exe 文件名 */
export const GAME_EXE = 'GirlCafeGun2.exe';

/** 获取游戏本体目录 优先安装目录上一级的 GCG_Client */
export function findGameExe(): string {
  const base = installDir();
  const parent = dirname(base);
  const grand = dirname(parent);
  const candidates = [
    join(parent, 'GCG_Client', GAME_EXE),
    join(grand, 'GCG_Client', GAME_EXE),
    join(base, 'GCG_Client', GAME_EXE),
    join(base, GAME_EXE)
  ];
  for (const path of candidates) {
    if (existsSync(path)) {
      return path;
    }
  }
  return '';
}

/** 获取日志文件路径 */
export function playerLogPath(): string {
  return join(installDir(), 'Player.log');
}

/** 获取上一份日志文件路径 */
export function playerPrevLogPath(): string {
  return join(installDir(), 'Player-pre.log');
}

/** 获取运行缓存目录 */
export function cacheDir(): string {
  return join(installDir(), 'cache');
}

/** 获取配置文件路径 */
export function configPath(): string {
  return join(installDir(), 'launcher.config.json');
}
