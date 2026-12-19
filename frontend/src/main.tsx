import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';

// Entry point: render <App /> into the <div id="root"> in index.html
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
