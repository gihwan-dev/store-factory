// ============= 공개 API (편의 함수들) =============
export { createSimpleStore, createPersistedStore } from './helpers';

// ============= 타입 정의 =============
export type {
  StoreFactoryResult,
  InferStoreState,
  InferSelectorReturn,
  SimpleStoreOptions,
  PersistedStoreOptions,
} from './types';

// ============= 사용 예시 (JSDoc을 위한 주석) =============

/**
 * @fileoverview Zustand Store Factory 모듈
 *
 * 이 모듈은 Zustand store 생성을 위한 팩토리 패턴을 제공합니다.
 * Provider, hooks, context를 자동으로 생성하여 반복적인 boilerplate 코드를 줄입니다.
 *
 * @example 간단한 Store 생성
 * ```typescript
 * import { createSimpleStore } from '@/shared/react/storeFactory';
 *
 * interface CounterState {
 *   count: number;
 *   increment: () => void;
 *   decrement: () => void;
 * }
 *
 * const counterStore = createSimpleStore<CounterState>('Counter', (set) => ({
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
 *
 * @example Persist Store 생성
 * ```typescript
 * import { createPersistedStore } from '@/shared/react/storeFactory';
 * import { createJSONStorage } from 'zustand/middleware';
 *
 * const settingsStore = createPersistedStore('Settings',
 *   (set) => ({
 *     theme: 'light',
 *     setTheme: (theme) => set({ theme })
 *   }),
 *   {
 *     name: 'app-settings',
 *     storage: createJSONStorage(() => localStorage)
 *   }
 * );
 *
 * export const SettingsProvider = settingsStore.Provider;
 * export const useSettings = settingsStore.useStore;
 * ```
 *
 * @example Global Store 생성
 * ```typescript
 * import { createSimpleStore } from '@/shared/react/storeFactory';
 *
 * const globalStore = createSimpleStore('Global',
 *   (set) => ({ data: null }),
 *   { isGlobal: true }
 * );
 *
 * // Provider 없이도 사용 가능
 * export const useGlobalData = globalStore.useStore;
 * ```
 *
 * @example 커스텀 팩토리 사용
 * ```typescript
 * import { createStoreFactory } from '@/shared/react/storeFactory';
 * import { create } from 'zustand';
 * import { devtools, subscribeWithSelector } from 'zustand/middleware';
 *
 * const customStore = createStoreFactory({
 *   name: 'Custom',
 *   createStore: () => create()(
 *     devtools(
 *       subscribeWithSelector((set) => ({
 *         // your state
 *       }))
 *     )
 *   )
 * });
 * ```
 */
