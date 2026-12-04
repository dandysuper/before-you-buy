import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PorscheDesignSystemProvider } from '@porsche-design-system/components-react';
import './lib/bufferPolyfill';
import App from './App';
import SolanaProviders from './lib/SolanaProviders';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PorscheDesignSystemProvider theme="light">
      <SolanaProviders>
        <App />
      </SolanaProviders>
    </PorscheDesignSystemProvider>
  </StrictMode>
);
