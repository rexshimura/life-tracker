const { app, BrowserWindow, ipcMain, shell } = require('electron');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 860,
    minWidth: 960,
    minHeight: 680,
    center: true,
    icon: path.join(__dirname, 'icon.ico'),
    frame: false,
    transparent: false,
    backgroundColor: '#0e345a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window-maximized', true);
  });
  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window-maximized', false);
  });
}

ipcMain.on('window-minimize', () => mainWindow?.minimize());
ipcMain.on('window-maximize', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});
ipcMain.on('window-close', () => mainWindow?.close());
ipcMain.on('open-external', (_event, url) => {
  if (typeof url === 'string' && url.startsWith('https://')) {
    shell.openExternal(url);
  }
});

ipcMain.handle('install-update', async (_event, downloadUrl) => {
  if (
    typeof downloadUrl !== 'string' ||
    (!downloadUrl.startsWith('https://github.com/rexshimura/life-tracker/') &&
      !downloadUrl.startsWith('https://objects.githubusercontent.com/'))
  ) {
    return { ok: false, error: 'Invalid update URL' };
  }

  try {
    mainWindow?.webContents.send('update-progress', { status: 'downloading', percent: 0 });
    const res = await fetch(downloadUrl, { redirect: 'follow' });
    if (!res.ok || !res.body) {
      return { ok: false, error: `Download failed (${res.status})` };
    }

    const total = Number(res.headers.get('content-length') || 0);
    const isSetup = /setup/i.test(downloadUrl);
    const tempExe = path.join(
      app.getPath('temp'),
      isSetup ? 'LifeTrackerSetupUpdate.exe' : 'LifeTrackerPortableUpdate.exe'
    );

    const fileStream = fs.createWriteStream(tempExe);
    const reader = res.body.getReader();
    let received = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      fileStream.write(Buffer.from(value));
      received += value.length;
      const percent = total > 0 ? Math.min(99, Math.round((received / total) * 100)) : 0;
      mainWindow?.webContents.send('update-progress', { status: 'downloading', percent });
    }

    await new Promise((resolve, reject) => {
      fileStream.on('finish', resolve);
      fileStream.on('error', reject);
      fileStream.end();
    });

    mainWindow?.webContents.send('update-progress', { status: 'restarting', percent: 100 });

    const portablePath = process.env.PORTABLE_EXECUTABLE_FILE;
    if (!isSetup && portablePath && fs.existsSync(portablePath)) {
      const psScript = `Start-Sleep -Seconds 2; Copy-Item -Force '${tempExe.replace(/'/g, "''")}' '${portablePath.replace(/'/g, "''")}'; Start-Process '${portablePath.replace(/'/g, "''")}'`;
      spawn('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', psScript], {
        detached: true,
        stdio: 'ignore',
      }).unref();
    } else {
      spawn(tempExe, [], { detached: true, stdio: 'ignore' }).unref();
    }

    setTimeout(() => app.quit(), 400);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Update failed' };
  }
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
