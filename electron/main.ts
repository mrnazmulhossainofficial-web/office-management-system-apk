import { app, BrowserWindow, shell } from 'electron';
import type http from 'node:http';
import path from 'node:path';
import { startServer } from '../server.ts';

let mainWindow: BrowserWindow | null = null;
let httpServer: http.Server | null = null;

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

async function createMainWindow(): Promise<void> {
  process.env['NODE_ENV'] = 'production';
  process.env['HRIS_EMBEDDED'] = 'true';
  process.env['HRIS_DATA_DIR'] = path.join(app.getPath('userData'), 'data');

  const distDir = path.resolve(__dirname, '../dist');
  const { server, port } = await startServer({
    port: 0,
    host: '127.0.0.1',
    distDir,
  });
  httpServer = server;

  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    autoHideMenuBar: true,
    title: 'Personnel Biodata HRIS',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://127.0.0.1:')) {
      return { action: 'allow' };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  await mainWindow.loadURL(`http://127.0.0.1:${port}`);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createMainWindow().catch((err) => {
    console.error('Failed to launch Personnel Biodata HRIS:', err);
    app.quit();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow().catch(console.error);
    }
  });
});

app.on('window-all-closed', () => {
  if (httpServer) {
    httpServer.close();
    httpServer = null;
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
