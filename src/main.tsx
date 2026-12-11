import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import icon192Url from './assets/icons/icon-192.png';
import './index.css';

const favLink = document.createElement('link');
favLink.rel = 'icon';
favLink.type = 'image/png';
favLink.href = icon192Url;
document.head.appendChild(favLink);

createRoot(document.getElementById('root')!).render(<App />);
