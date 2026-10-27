import axios from 'axios';
import type { AxiosInstance } from 'axios';
import { store } from '../store';
import type { RootState } from '../store';

const API_BASE_URL = 'https://hims-api.zynotechnologies.com';

export function createApiClient(getState: () => RootState): AxiosInstance {
  const client = axios.create({ baseURL: API_BASE_URL, timeout: 30000 });
  client.interceptors.request.use(config => {
    const { accessToken, selectedEntityId, isLoggedIn } = getState().auth;
    if (isLoggedIn && accessToken) {
      config.headers.set('Authorization', `Bearer ${accessToken}`);
    } else {
      config.headers.delete('Authorization');
    }
    if (!isLoggedIn) {
      config.headers.delete('x-entity-id');
    } else if (!config.headers.has('x-entity-id') && selectedEntityId !== null) {
      config.headers.set('x-entity-id', selectedEntityId);
    }

    //     if (__DEV__ && config.url?.includes('patient-visit-history-report')) {
    //   const token = config.headers.get('Authorization');

    //   console.log('getPatientVisitHistory API:', config.url);
    //   console.log('Access Token Available:', !!token);
    //   console.log('Patient ID:', config.url.split('/').pop());
    //   console.log('Entity ID:', config.headers.get('x-entity-id'));
    //   console.log('Token Preview:',
    //     typeof token === 'string'
    //       ? `${token.slice(0, 20)}...`
    //       : 'No token',
    //   );
    // }
    if (__DEV__ && config.url?.includes('patient-visit-history-report')) {
  console.log('Access Token:', accessToken);
  console.log('Authorization Header:', config.headers.get('Authorization'));
  console.log('Patient ID:', config.url.split('/').pop());
}
    return config;
  });
  return client;
}

// Public authentication endpoints must not inherit a previous account's headers.
export const publicClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});
export const apiClient = createApiClient(store.getState);
