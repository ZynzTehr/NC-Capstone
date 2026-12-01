import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './ui/styles/global.css'
import './ui/styles/print.css'
import { App } from './ui/shell/app'

const root = document.getElementById('root')
if (root === null) throw new Error('root element missing')
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
