import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#162019',
            color: '#d6f5e3',
            border: '1px solid #26a369',
            fontFamily: 'Sora, sans-serif',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#26a369', secondary: '#d6f5e3' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#fef2f2' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>,
)
