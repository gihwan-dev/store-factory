import React, { createContext, useContext, useRef } from 'react';
import { useStore } from 'zustand';

import type { StoreFactoryOptions, StoreFactoryResult, PersistStoreApi } from './types';
import type { UseBoundStore } from 'zustand';

/**
 * Zustand store를 위한 팩토리 함수
 * Provider, hooks, context를 자동으로 생성합니다.
 *
 * @param options Store 팩토리 옵션
 * @returns StoreFactoryResult 객체 (Provider, useStore, useStoreApi, getStore)
 *
 * @example
 * ```typescript
 * const counterFactory = createStoreFactory({
 *   name: 'Counter',
 *   createStore: () => create((set) => ({
 *     count: 0,
 *     increment: () => set((state) => ({ count: state.count + 1 }))
 *   }))
 * });
 *
 * // 사용
 * export const CounterProvider = counterFactory.Provider;
 * export const useCounter = counterFactory.useStore;
 * ```
 */
export function createStoreFactory<T>(options: StoreFactoryOptions<T>): StoreFactoryResult<T> {
  const { name, createStore, isGlobal = false } = options;

  // Context 생성
  const StoreContext = createContext<ReturnType<typeof createStore> | null>(null);

  // 글로벌 스토어 (선택적)
  let globalStore: ReturnType<typeof createStore> | null = null;

  if (isGlobal) {
    globalStore = createStore();

    if (process.env.NODE_ENV === 'development') {
      console.log(`🏪 [StoreFactory] Global store created: ${name}`);
    }
  }

  // Provider 컴포넌트
  const Provider: React.FC<{ children: React.ReactNode; initialState?: Partial<T> }> = ({
    children,
    initialState,
  }) => {
    const storeRef = useRef<ReturnType<typeof createStore>>();

    if (!storeRef.current) {
      storeRef.current = isGlobal ? globalStore! : createStore();

      if (process.env.NODE_ENV === 'development' && !isGlobal) {
        console.log(`🏪 [StoreFactory] Store created: ${name}`);
      }

      // 초기 상태 설정 (제공된 경우)
      if (initialState) {
        storeRef.current.setState(initialState);
      }
    }

    return <StoreContext.Provider value={storeRef.current}>{children}</StoreContext.Provider>;
  };

  // Store hook
  const useStoreHook = <U = T,>(selector?: (state: T) => U): U => {
    const defaultSelector = (state: T) => state as unknown as U;
    const store = useContext(StoreContext);

    const storeToUse = isGlobal && globalStore ? globalStore : store;

    if (!storeToUse) {
      throw new Error(`use${name}Store must be used within ${name}Provider`);
    }

    return useStore(storeToUse, selector || defaultSelector);
  };

  // Store API hook (직접 조작이 필요한 경우) - persist 속성 포함
  const useStoreApi = (): PersistStoreApi<T> => {
    const store = useContext(StoreContext);

    const storeToUse = isGlobal && globalStore ? globalStore : store;

    if (!storeToUse) {
      throw new Error(`use${name}StoreApi must be used within ${name}Provider`);
    }

    return storeToUse as PersistStoreApi<T>;
  };

  // Store getter (테스트나 외부 접근용) - persist 속성 포함
  const getStore = (): UseBoundStore<PersistStoreApi<T>> => {
    if (isGlobal && globalStore) {
      return globalStore as UseBoundStore<PersistStoreApi<T>>;
    }

    throw new Error(
      `${name}Store is not a global store. Use it within Provider or set isGlobal: true`,
    );
  };

  return {
    Provider,
    useStore: useStoreHook,
    useStoreApi,
    getStore,
  };
}
