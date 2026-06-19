import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import BidonApp from './Bidon.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BidonApp />
  </StrictMode>,
)
