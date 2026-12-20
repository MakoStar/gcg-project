export const IPC = {
  getStatus: 'launcher:get-status',
  startGame: 'launcher:start-game',
  stopGame: 'launcher:stop-game',
  getConfig: 'launcher:get-config',
  setConfig: 'launcher:set-config',
  selectUnityPath: 'launcher:select-unity-path',
  selectGameDir: 'launcher:select-game-dir',
  winMinimize: 'launcher:win-minimize',
  winClose: 'launcher:win-close',
  openLog: 'launcher:open-log',
  getVersion: 'launcher:get-version',
  isGameInstalled: 'launcher:is-game-installed',
  openRepo: 'launcher:open-repo',
  gameLog: 'launcher:game-log',
  gameState: 'launcher:game-state'
} as const;

export type GameState = 'stopped' | 'starting' | 'running' | 'stopping';

export interface LauncherConfig {
  gameDir: string;
  unityExecutable: string;
  unityProject: string;
  fullscreen: boolean;
  windowSize: string;
  extraArgs: string;
}

export interface GameStatus {
  state: GameState;
  pid: number | null;
}

export interface LauncherApi {
  getStatus: () => Promise<GameStatus>;
  startGame: () => Promise<void>;
  stopGame: () => Promise<void>;
  getConfig: () => Promise<LauncherConfig>;
  setConfig: (config: LauncherConfig) => Promise<void>;
  selectUnityPath: () => Promise<string | null>;
  selectGameDir: () => Promise<string | null>;
  winMinimize: () => void;
  winClose: () => void;
  openLog: () => Promise<void>;
  getVersion: () => Promise<string>;
  isGameInstalled: () => Promise<boolean>;
  openRepo: () => Promise<void>;
  onGameLog: (callback: (line: string) => void) => () => void;
  onGameState: (callback: (status: GameStatus) => void) => () => void;
}
