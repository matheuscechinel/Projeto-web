// sao as fontes locais.
import '@fontsource-variable/dm-sans';
import '@fontsource/instrument-serif';

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

// Encontra a div "root" do HTML e inicia a aplicação React nela.
createRoot(document.getElementById('root')).render(
  
  <StrictMode>
    <App />
  </StrictMode>,
)
