import { contextBridge, ipcRenderer } from 'electron';
import { IPC, type GameStatus, type LauncherApi } from '../shared/ipc';

const api: LauncherApi = {
  getStatus: () => ipcRenderer.invoke(IPC.getStatus),
  startGame: () => ipcRenderer.invoke(IPC.startGame),
  stopGame: () => ipcRenderer.invoke(IPC.stopGame),
  getConfig: () => ipcRenderer.invoke(IPC.getConfig),
  setConfig: (config) => ipcRenderer.invoke(IPC.setConfig, config),
  selectUnityPath: () => ipcRenderer.invoke(IPC.selectUnityPath),
  selectGameDir: () => ipcRenderer.invoke(IPC.selectGameDir),
  winMinimize: () => ipcRenderer.send(IPC.winMinimize),
  winClose: () => ipcRenderer.send(IPC.winClose),
  openLog: () => ipcRenderer.invoke(IPC.openLog),
  getVersion: () => ipcRenderer.invoke(IPC.getVersion),
  isGameInstalled: () => ipcRenderer.invoke(IPC.isGameInstalled),
  openRepo: () => ipcRenderer.invoke(IPC.openRepo),
  onGameLog: (callback) => {
    const handler = (_event: Electron.IpcRendererEvent, line: string) => callback(line);
    ipcRenderer.on(IPC.gameLog, handler);
    return () => ipcRenderer.removeListener(IPC.gameLog, handler);
  },
  onGameState: (callback) => {
    const handler = (_event: Electron.IpcRendererEvent, status: GameStatus) => callback(status);
    ipcRenderer.on(IPC.gameState, handler);
    return () => ipcRenderer.removeListener(IPC.gameState, handler);
  }
};

contextBridge.exposeInMainWorld('launcher', api);
