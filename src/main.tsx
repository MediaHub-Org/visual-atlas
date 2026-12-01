import {createRoot} from 'react-dom/client';
import App from './App';
import {SettingsProvider} from './settings';
import './style.css';

createRoot(document.getElementById('root')!).render(<SettingsProvider><App/></SettingsProvider>);

// Decorative fonts must not block rendering when the external service is slow.
window.addEventListener('load', () => {
  const fonts = document.createElement('link');
  fonts.rel = 'stylesheet';
  fonts.href = 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,500;0,600;1,500&display=swap';
  document.head.appendChild(fonts);
}, {once: true});
