import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './ui/styles/tokens.css'
import './ui/styles/fonts.css'
import './ui/styles/surfaces.css'
import './ui/styles/base.css'
import './ui/styles/motion.css'
import './ui/styles/print.css'
import { MotionProvider } from './ui/motion/motion-provider'
import { Shell } from './ui/shell/shell'

const root = document.getElementById('root')
if (root === null) throw new Error('root element missing')
createRoot(root, { onCaughtError: () => {} }).render(
  <StrictMode>
    <MotionProvider>
      <Shell />
    </MotionProvider>
  </StrictMode>,
)
