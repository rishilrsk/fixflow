// main.jsx: the starting point of the React app.
// It finds <div id="root"> in index.html and renders <App /> inside it.

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import { AuthProvider } from './context/AuthProvider.jsx';
import App from './App.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  // StrictMode (development only) runs effects twice on purpose to expose bugs,
  // such as a useEffect that forgets to clean up.
  <StrictMode>
    {/* BrowserRouter: keeps the URL bar and the shown page in sync */}
    <BrowserRouter>
      {/* AuthProvider: makes "who is logged in" available to every component */}
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
