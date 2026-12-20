import './style.css'
import type { GameState, LauncherConfig } from '../shared/ipc'

declare global {
  interface Window {
    launcher: {
      getStatus: () => Promise<{ state: GameState; pid: number | null }>
      startGame: () => Promise<void>
      stopGame: () => Promise<void>
      getConfig: () => Promise<LauncherConfig>
      setConfig: (config: LauncherConfig) => Promise<void>
      selectUnityPath: () => Promise<string | null>
      winMinimize: () => void
      winClose: () => void
      openLog: () => Promise<void>
      getVersion: () => Promise<string>
      onGameState: (callback: (status: { state: GameState; pid: number | null }) => void) => () => void
    }
  }
}

const stateText: Record<GameState, string> = {
  stopped: '游戏未启动',
  starting: '游戏启动中',
  running: '游戏运行中',
  stopping: '游戏停止中'
}

/** 按 id 获取元素 */
function el<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T
}

/** 更新游戏状态显示 */
function renderState(state: GameState): void {
  el('state-text').textContent = stateText[state]
  const btn = el<HTMLButtonElement>('play-btn')
  btn.textContent = state === 'stopped' ? '开始游戏' : '停止游戏'
  btn.disabled = state === 'starting' || state === 'stopping'
}

/** 加载配置到表单 */
async function fillConfig(): Promise<void> {
  const config = await window.launcher.getConfig()
  el<HTMLInputElement>('cfg-exe').value = config.unityExecutable
}

/** 从表单收集配置 */
function readConfig(): LauncherConfig {
  return {
    unityExecutable: el<HTMLInputElement>('cfg-exe').value.trim(),
    unityProject: '',
    extraArgs: '-gcg-save-path',
    fullscreen: true
  }
}

/** 打开设置面板 */
function openSettings(): void {
  el('settings-panel').classList.remove('hidden')
}

/** 关闭设置面板 */
function closeSettings(): void {
  el('settings-panel').classList.add('hidden')
}

/** 从 package.json 读取版本号填充界面 */
async function fillVersion(): Promise<void> {
  const version = await window.launcher.getVersion()
  el('ver-main').textContent = version
  el('ver-setting').textContent = version
  el('ver-foot').textContent = version
}

/** 绑定界面事件 */
function bindEvents(): void {
  el('btn-settings').addEventListener('click', openSettings)
  el('settings-close').addEventListener('click', closeSettings)

  el('play-btn').addEventListener('click', async () => {
    const status = await window.launcher.getStatus()
    if (status.state === 'stopped') {
      await window.launcher.startGame()
    } else {
      await window.launcher.stopGame()
    }
  })

  el('browse-exe').addEventListener('click', async () => {
    const path = await window.launcher.selectUnityPath()
    if (path) el<HTMLInputElement>('cfg-exe').value = path
  })

  el('save-btn').addEventListener('click', async () => {
    await window.launcher.setConfig(readConfig())
    const hint = el('save-hint')
    hint.textContent = '已保存'
    setTimeout(() => { hint.textContent = '' }, 1500)
  })

  el('open-log').addEventListener('click', () => {
    window.launcher.openLog()
  })

  el('win-min').addEventListener('click', () => {
    window.launcher.winMinimize()
  })
  el('win-close').addEventListener('click', () => {
    window.launcher.winClose()
  })

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeSettings()
  })
}

/** 订阅主进程推送 */
function bindPush(): void {
  window.launcher.onGameState((status) => renderState(status.state))
}

/** 初始化渲染层 */
async function init(): Promise<void> {
  bindEvents()
  bindPush()
  await fillVersion()
  await fillConfig()
  const status = await window.launcher.getStatus()
  renderState(status.state)
}

init()
