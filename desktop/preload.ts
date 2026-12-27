// The only thing the page can reach: asking questions. desktop/main.ts answers them.
import { contextBridge, ipcRenderer } from 'electron';
import type { Desktop } from '../src/host';

const desktop: Desktop = { ask: (what, args) => ipcRenderer.invoke('ask', what, args) };
contextBridge.exposeInMainWorld('gittyGraph', desktop);
