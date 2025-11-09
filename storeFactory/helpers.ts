import { create, StateCreator } from 'zustand';
import { PersistOptions } from 'zustand/middleware';

import { createStoreFactory } from './factory';
import { createPersistStore } from './persist';

import type { StoreFactoryResult, SimpleStoreOptions, PersistedStoreOptions } from './types';

/**
 * 일반적인 Store 생성을 위한 단축 함수
 *
 * @param name Store 이름 (에러 메시지에 사용)
 * @param stateCreator Zustand state creator 함수
 * @param options 추가 옵션 (isGlobal)
 * @returns StoreFactoryResult 객체
 *
 * @example
 * ```typescript
 * const counterStore = createSimpleStore('Counter', (set) => ({
 *   count: 0,
 *   increment: () => set((state) => ({ count: state.count + 1 })),
 *   decrement: () => set((state) => ({ count: state.count - 1 }))
 * }));
 *
 * // 사용
 * export const CounterProvider = counterStore.Provider;
 * export const useCounter = counterStore.useStore;
 * export const useCounterApi = counterStore.useStoreApi;
 * ```
 */
export function createSimpleStore<T>(
  name: string,
  stateCreator: StateCreator<T>,
  options?: SimpleStoreOptions,
): StoreFactoryResult<T> {
  return createStoreFactory({
    name,
    createStore: () => create<T>(stateCreator),
    isGlobal: options?.isGlobal,
  });
}

/**
 * Persist Store 생성을 위한 단축 함수
 *
 * @param name Store 이름 (에러 메시지에 사용)
 * @param stateCreator Zustand state creator 함수
 * @param persistOptions Persist 설정 옵션
 * @param options 추가 옵션 (isGlobal)
 * @returns StoreFactoryResult 객체
 *
 * @example
 * ```typescript
 * const settingsStore = createPersistedStore(
 *   'Settings',
 *   (set) => ({
 *     theme: 'light',
 *     language: 'en',
 *     setTheme: (theme) => set({ theme }),
 *     setLanguage: (language) => set({ language })
 *   }),
 *   {
 *     name: 'app-settings',
 *     storage: createJSONStorage(() => localStorage),
 *     partialize: (state) => ({ theme: state.theme, language: state.language })
 *   }
 * );
 *
 * // 사용
 * export const SettingsProvider = settingsStore.Provider;
 * export const useSettings = settingsStore.useStore;
 * ```
 */
export function createPersistedStore<T>(
  name: string,
  stateCreator: StateCreator<T>,
  persistOptions: PersistOptions<T>,
  options?: PersistedStoreOptions,
): StoreFactoryResult<T> {
  return createStoreFactory({
    name,
    createStore: () =>
      createPersistStore({
        stateCreator,
        persistOptions,
      }),
    isGlobal: options?.isGlobal,
  });
}
