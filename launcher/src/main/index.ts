import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { IPC } from '../shared/ipc';
import { onMessage, startBridge, stopBridge } from './bridge';
import { loadConfig, saveConfig } from './config';
import { getStatus, onLog, onState, startGame, stopGame } from './game';
import { info } from './logger';
import { GAME_EXE, playerLogPath } from './paths';

let mainWindow: BrowserWindow | null = null;

/** 创建主窗口 */
function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 1280,
    maxWidth: 1280,
    minHeight: 720,
    maxHeight: 720,
    resizable: false,
    frame: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL']);
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
  info('window', 'created');
}

/** 注册 IPC 处理器 */
function registerIpc(): void {
  ipcMain.handle(IPC.getStatus, () => getStatus());
  ipcMain.handle(IPC.startGame, () => {
    startGame(loadConfig());
  });
  ipcMain.handle(IPC.stopGame, () => stopGame());
  ipcMain.handle(IPC.getConfig, () => loadConfig());
  ipcMain.handle(IPC.setConfig, (_event, config) => {
    saveConfig(config);
  });
  ipcMain.handle(IPC.selectUnityPath, async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: 'Executable', extensions: ['exe'] }]
    });
    return result.canceled ? null : (result.filePaths[0] ?? null);
  });
  ipcMain.handle(IPC.selectGameDir, async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory']
    });
    return result.canceled ? null : (result.filePaths[0] ?? null);
  });
  ipcMain.on(IPC.winMinimize, () => {
    mainWindow?.minimize();
  });
  ipcMain.on(IPC.winClose, () => {
    mainWindow?.close();
  });
  ipcMain.handle(IPC.openRepo, () => shell.openExternal('https://github.com/MakoStar/gcg-project'));
  ipcMain.handle(IPC.getVersion, () => app.getVersion());
  ipcMain.handle(IPC.isGameInstalled, () => {
    const config = loadConfig();
    const exe = config.gameDir ? join(config.gameDir, GAME_EXE) : config.unityExecutable;
    return Boolean(exe) && existsSync(exe);
  });
  ipcMain.handle(IPC.openLog, async () => {
    const file = playerLogPath();
    if (!existsSync(file)) {
      writeFileSync(file, '');
    }
    const result = await shell.openPath(file);
    if (result) {
      info('log', `open failed - ${result}`);
    }
  });

  onState((status) => {
    mainWindow?.webContents.send(IPC.gameState, status);
  });
  onLog((line) => {
    mainWindow?.webContents.send(IPC.gameLog, line);
  });
  onMessage((line) => {
    mainWindow?.webContents.send(IPC.gameLog, `game: ${line}`);
  });
}

app.whenReady().then(() => {
  registerIpc();
  startBridge();
  createWindow();
  info('app', 'ready');
});

app.on('window-all-closed', () => {
  stopGame();
  stopBridge();
  app.quit();
});

app.on('web-contents-created', (_event, contents) => {
  contents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
});
