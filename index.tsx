
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';
import { registerSW } from 'virtual:pwa-register';
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();(window as any).__bungeoInstallPrompt=e;});
const updateSW=registerSW({immediate:true,onNeedRefresh(){const update=()=>{void updateSW(true)};(window as any).__bungeoUpdate=update;window.dispatchEvent(new CustomEvent('bungeo-update',{detail:update}));}});

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
