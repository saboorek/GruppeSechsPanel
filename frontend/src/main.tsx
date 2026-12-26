import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { LogoProvider } from './context/logoContext.tsx'

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <LogoProvider>
            <App />
        </LogoProvider>
    </StrictMode>,
)