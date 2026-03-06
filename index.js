const { app, BrowserWindow, ipcMain } = require('electron');
const { getLiveGameData } = require('./src/engine');

let win;
const IS_TEST_MODE = true;

function createWindow() {
    win = new BrowserWindow({
        width: 175,
        height: 445,
        frame: false,
        transparent: true,
        alwaysOnTop: true,
        resizable: false,
        webPreferences: { nodeIntegration: true, contextIsolation: false }
    });

    win.loadFile('index.html');
    win.setOpacity(0.3);

    // ESCUTA O HTML DIRETAMENTE
    ipcMain.on('set-opacity', (event, value) => {
        if (win) win.setOpacity(value);
    });
}

app.whenReady().then(createWindow);

setInterval(async () => {
    if (win) {
        const data = await getLiveGameData(IS_TEST_MODE);
        if (data) win.webContents.send('game-tick', data);
    }
}, 1000);