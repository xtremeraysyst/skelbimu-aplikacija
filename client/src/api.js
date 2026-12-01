export const SERVER_URL = 'http://localhost:3001';
const API_URL = `${SERVER_URL}/api`;

// Palaiko tiek įprastas JSON užklausas, tiek nuotraukų įkėlimą per FormData
export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || 'Įvyko serverio klaida.');
  }

  return data;
}
