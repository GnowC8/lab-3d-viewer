import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ViewerApp } from './ViewerApp';
import { useLabStore } from '../store/useLabStore';
import type { ViewerBundlePayload } from '../types/lab';
import '../styles/app.css';

declare global {
  interface Window {
    __LAB_VIEWER_DATA__?: ViewerBundlePayload;
  }
}

async function bootstrap() {
  let payload = window.__LAB_VIEWER_DATA__;
  if (!payload) {
    // Support future static hosting (Vercel / GitHub Pages) via ./viewer-data.json
    const res = await fetch('./viewer-data.json');
    if (res.ok) {
      payload = (await res.json()) as ViewerBundlePayload;
    }
  }

  if (payload) {
    useLabStore.getState().initViewerData(payload);
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ViewerApp />
    </StrictMode>
  );
}

bootstrap();
