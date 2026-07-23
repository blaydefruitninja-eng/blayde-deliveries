import React from 'react'
import ReactDOM from 'react-dom/client'
import PublicApp from './PublicApp.jsx'
import './index.css'
ReactDOM.createRoot(document.getElementById('root')).render(<PublicApp />)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
