import { useSyncExternalStore } from 'react';
import { store } from './storage';

export function useUserData() {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
export { store };
