import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './design/styles/tokens.css'
import './design/styles/fonts.css'
import './design/styles/surfaces.css'
import './design/styles/base.css'
import './design/styles/motion.css'
import './design/styles/print.css'
import { MotionProvider } from './design/primitives/motion/motion-provider'
import { Shell } from './app/shell'

const root = document.getElementById('root')
if (root === null) throw new Error('root element missing')
createRoot(root, { onCaughtError: () => {} }).render(
  <StrictMode>
    <MotionProvider>
      <Shell />
    </MotionProvider>
  </StrictMode>,
)
