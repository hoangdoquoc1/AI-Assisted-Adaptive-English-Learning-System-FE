import axios from 'axios';

// When VITE_API_URL is empty/undefined, Axios uses relative paths so the
// Vite dev-server proxy (vite.config.ts → server.proxy) forwards /api/*
// to https://localhost:7033, bypassing browser self-signed TLS cert issues.
//
// When VITE_API_URL is set (e.g. production), Axios targets that URL directly.
const baseURL = import.meta.env.VITE_API_URL || 'https://localhost:7033/api';

const apiClient = axios.create({
  baseURL, // Force-match our running .NET port
  timeout: 10000
});

// ── Request Interceptor: Inject JWT token from localStorage ──────────────────
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`; // Ensure correct spacing
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

function showToast(message: string, type: 'success' | 'error' = 'error') {
  let container = document.getElementById('global-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'global-toast-container';
    container.className = 'fixed top-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `flex items-start gap-3 px-5 py-4 rounded-2xl shadow-2xl border pointer-events-auto transition-all duration-300 max-w-sm ${
    type === 'error'
      ? 'bg-red-950/90 border-red-500/30 text-red-200'
      : 'bg-emerald-950/90 border-emerald-500/30 text-emerald-200'
  }`;

  const iconSpan = document.createElement('span');
  iconSpan.className = 'shrink-0 mt-0.5';
  iconSpan.innerHTML = type === 'error'
    ? `<svg class="h-4 w-4 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
    : `<svg class="h-4 w-4 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>`;
  toast.appendChild(iconSpan);

  const textSpan = document.createElement('span');
  textSpan.className = 'text-xs font-bold leading-relaxed';
  textSpan.textContent = message;
  toast.appendChild(textSpan);

  container.appendChild(toast);

  toast.animate([
    { transform: 'translateY(-10px)', opacity: 0 },
    { transform: 'translateY(0)', opacity: 1 }
  ], {
    duration: 300,
    easing: 'ease-out'
  });

  setTimeout(() => {
    toast.animate([
      { transform: 'translateY(0)', opacity: 1 },
      { transform: 'translateY(-10px)', opacity: 0 }
    ], {
      duration: 300,
      easing: 'ease-in'
    }).onfinish = () => {
      toast.remove();
      if (container && container.childNodes.length === 0) {
        container.remove();
      }
    };
  }, 5000);
}

// ── Response Interceptor: Handle 401 Unauthorized globally ───────────────────
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("GLOBAL API ERROR DIAGNOSTIC:", error.response?.status, error.message);
    
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      // Prevent infinite redirect loops on public routes
      const path = window.location.pathname;
      if (!path.includes('/login') && !path.includes('/register')) {
        window.location.href = '/login?expired=true';
      }
    } else {
      const serverMsg = error.response?.data?.message;
      if (serverMsg) {
        showToast(serverMsg, 'error');
      }
    }
    return Promise.reject(error);
  }
);

export const toast = {
  success: (msg: string) => showToast(msg, 'success'),
  error: (msg: string) => showToast(msg, 'error'),
};

export default apiClient;
