// Shows the game from the files beside this one. Nothing is fetched from a network.
const { app, BrowserWindow, protocol, session } = require('electron')
const { readFile } = require('node:fs/promises')
const path = require('node:path')

const root = path.join(__dirname, 'game')
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.glb': 'model/gltf-binary',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.woff2': 'font/woff2',
}
app.setPath('userData', path.join(app.getPath('appData'), 'Jacket or Run'))
app.commandLine.appendSwitch('force_high_performance_gpu')
// The browser inside would look for parts and dictionaries of its own.
app.commandLine.appendSwitch('disable-component-update')
app.commandLine.appendSwitch('disable-background-networking')
// And should any part of it still try, no address leads anywhere.
app.commandLine.appendSwitch('no-proxy-server')
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND')
protocol.registerSchemesAsPrivileged([{ scheme: 'jacket', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }])

if (!app.requestSingleInstanceLock()) app.quit()
else {
  let win
  app.on('second-instance', () => {
    if (win?.isMinimized()) win.restore()
    win?.focus()
  })
  app.whenReady().then(() => {
    protocol.handle('jacket', async (request) => {
      const name = decodeURIComponent(new URL(request.url).pathname)
      const file = path.join(root, name === '/' ? 'index.html' : name)
      if (!file.startsWith(root + path.sep)) return new Response(null, { status: 404 })
      try {
        return new Response(await readFile(file), { headers: { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' } })
      } catch {
        return new Response(null, { status: 404 })
      }
    })
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (_, done) => done({ cancel: true }))
    win = new BrowserWindow({
      width: 1280,
      height: 720,
      minWidth: 640,
      minHeight: 360,
      fullscreen: !process.argv.includes('--window'),
      autoHideMenuBar: true,
      backgroundColor: '#07101b',
      title: 'فرار از پزشکیان',
      icon: path.join(__dirname, 'icon.ico'),
      webPreferences: { autoplayPolicy: 'no-user-gesture-required', contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
    })
    win.setMenu(null)
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    win.webContents.on('will-navigate', (e, url) => {
      if (!url.startsWith('jacket://')) e.preventDefault()
    })
    win.webContents.on('before-input-event', (e, key) => {
      if (key.type !== 'keyDown' || key.isAutoRepeat) return
      if (key.key === 'F11' || (key.key === 'Enter' && key.alt)) {
        win.setFullScreen(!win.isFullScreen())
        e.preventDefault()
      }
    })
    win.loadURL('jacket://game/index.html')
  })
  app.on('window-all-closed', () => app.quit())
}
