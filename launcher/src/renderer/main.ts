import './style.css';
import type { GameState, LauncherConfig } from '../shared/ipc';

declare global {
  interface Window {
    launcher: {
      getStatus: () => Promise<{ state: GameState; pid: number | null }>;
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
      onGameState: (
        callback: (status: { state: GameState; pid: number | null }) => void
      ) => () => void;
    };
  }
}

const stateText: Record<GameState, string> = {
  stopped: '游戏未启动',
  starting: '游戏启动中',
  running: '游戏运行中',
  stopping: '游戏停止中'
};

let gameInstalled = false;

/** 按 id 获取元素 */
function el<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

/** 更新游戏状态显示 */
function renderState(state: GameState): void {
  el('state-text').textContent = gameInstalled ? stateText[state] : '游戏未安装';
  const btn = el<HTMLButtonElement>('play-btn');
  btn.textContent = !gameInstalled ? '安装游戏' : state === 'stopped' ? '开始游戏' : '停止游戏';
  btn.disabled = gameInstalled && (state === 'starting' || state === 'stopping');
}

/** 加载配置到表单 */
async function fillConfig(): Promise<void> {
  const config = await window.launcher.getConfig();
  el<HTMLInputElement>('cfg-exe').value = config.gameDir;
  const select = el<HTMLSelectElement>('cfg-window-size');
  select.value = config.windowSize ?? 'fullscreen';
}

/** 从表单收集配置 */
function readConfig(): LauncherConfig {
  return {
    gameDir: el<HTMLInputElement>('cfg-exe').value.trim(),
    unityExecutable: '',
    unityProject: '',
    extraArgs: '-gcg-save-path',
    fullscreen: true,
    windowSize: el<HTMLSelectElement>('cfg-window-size').value
  };
}

/** 打开设置面板 */
function openSettings(): void {
  el('settings-panel').classList.remove('hidden');
}

/** 关闭设置面板 */
function closeSettings(): void {
  el('settings-panel').classList.add('hidden');
}

/** 从 package.json 读取版本号填充界面 */
async function fillVersion(): Promise<void> {
  const version = await window.launcher.getVersion();
  el('ver-main').textContent = version;
  el('ver-setting').textContent = version;
  el('ver-foot').textContent = version;
}

/** 绑定界面事件 */
function bindEvents(): void {
  el('btn-settings').addEventListener('click', openSettings);
  el('settings-close').addEventListener('click', closeSettings);

  el('play-btn').addEventListener('click', async () => {
    if (!gameInstalled) {
      el('install-tip').classList.remove('hidden');
      return;
    }
    const status = await window.launcher.getStatus();
    if (status.state === 'stopped') {
      await window.launcher.setConfig(readConfig());
      await window.launcher.startGame();
    } else {
      await window.launcher.stopGame();
    }
  });

  el('install-tip-close').addEventListener('click', () => {
    el('install-tip').classList.add('hidden');
  });

  el('open-repo').addEventListener('click', () => {
    window.launcher.openRepo();
  });

  el('browse-exe').addEventListener('click', async () => {
    const path = await window.launcher.selectGameDir();
    if (path) el<HTMLInputElement>('cfg-exe').value = path;
  });

  el('save-btn').addEventListener('click', async () => {
    await window.launcher.setConfig(readConfig());
    gameInstalled = await window.launcher.isGameInstalled();
    const status = await window.launcher.getStatus();
    renderState(status.state);
    const hint = el('save-hint');
    hint.textContent = '已保存';
    setTimeout(() => {
      hint.textContent = '';
    }, 1500);
  });

  el('open-log').addEventListener('click', () => {
    window.launcher.openLog();
  });

  el('win-min').addEventListener('click', () => {
    window.launcher.winMinimize();
  });
  el('win-close').addEventListener('click', () => {
    window.launcher.winClose();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeSettings();
  });
}

/** 订阅主进程推送 */
function bindPush(): void {
  window.launcher.onGameState((status) => renderState(status.state));
}

/** 初始化渲染层 */
async function init(): Promise<void> {
  bindEvents();
  bindPush();
  await fillVersion();
  await fillConfig();
  gameInstalled = await window.launcher.isGameInstalled();
  const status = await window.launcher.getStatus();
  renderState(status.state);
}

init();
