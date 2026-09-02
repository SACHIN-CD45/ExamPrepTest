import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { injectSpeedInsights } from '@vercel/speed-insights'
import { inject as injectAnalytics } from '@vercel/analytics'
import './index.css'
import App from './App'

// Vercel Production Analytics & Speed Insights
injectSpeedInsights();
injectAnalytics();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
