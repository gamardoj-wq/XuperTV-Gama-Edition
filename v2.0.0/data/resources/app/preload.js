"use strict";
const { contextBridge, ipcRenderer } = require("electron");

/* Token de la API local (127.0.0.1:8915) generado por el proceso principal.
   El parche de la interfaz lo añade a las peticiones a ese puerto. */
let localApiToken = "";
try { localApiToken = String(ipcRenderer.sendSync("xuper:api:token") || ""); } catch (_) {}

contextBridge.exposeInMainWorld("xuperDesktopInfo", Object.freeze({
  platform: "windows",
  localApiToken: localApiToken,
  appVersion: "3.1.96",
  baseXuperVersion: "3.1.96",
  discoverDlnaDevices: () => ipcRenderer.invoke("xuper:dlna:discover"),
  castToDlnaDevice: payload => ipcRenderer.invoke("xuper:dlna:cast", payload),
  stopDlnaCasting: () => ipcRenderer.invoke("xuper:dlna:stop"),
  toggleFullscreen: () => ipcRenderer.invoke("xuper:window:toggle-fullscreen"),
  chooseDirectory: () => ipcRenderer.invoke("xuper:window:choose-directory"),
  getFullscreenState: () => ipcRenderer.invoke("xuper:window:is-fullscreen"),
  getWindowInfo: () => ipcRenderer.invoke("xuper:window:get-info"),
  setWindowSize: payload => ipcRenderer.invoke("xuper:window:set-size", payload),
  maximizeWindow: () => ipcRenderer.invoke("xuper:window:maximize"),
  getVideoProfile: () => ipcRenderer.invoke("xuper:video-profile:get"),
  setVideoProfile: payload => ipcRenderer.invoke("xuper:video-profile:set", payload),
  relaunchApp: () => ipcRenderer.invoke("xuper:app:relaunch"),
  getMaintenanceInfo: () => ipcRenderer.invoke("xuper:maintenance:info"),
  runMaintenance: payload => ipcRenderer.invoke("xuper:maintenance:run", payload),
  openSystemSettings: target => ipcRenderer.invoke("xuper:system:open-settings", target),
  openExternalUrl: url => ipcRenderer.invoke("xuper:shell:open-url", { url }),
  openEmbedView: payload => ipcRenderer.invoke("xuper:embed:open", payload),
  setEmbedBounds: payload => ipcRenderer.invoke("xuper:embed:bounds", payload),
  closeEmbedView: () => ipcRenderer.invoke("xuper:embed:close")
}));
