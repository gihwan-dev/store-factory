// eslint-disable-next-line no-restricted-imports -- persist 미들웨어 사용을 위해 create 직접 임포트 필요
import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

import type { CreatePersistStoreOptions } from './types';
import type { StoreApi, UseBoundStore } from 'zustand';

/**
 * Persist 미들웨어를 적용한 Zustand store를 생성합니다.
 *
 * @param options State creator와 persist 옵션을 포함한 설정 객체
 * @returns Persist 미들웨어가 적용된 UseBoundStore
 *
 * @example
 * ```typescript
 * const store = createPersistStore({
 *   stateCreator: (set) => ({
 *     count: 0,
 *     increment: () => set((state) => ({ count: state.count + 1 }))
 *   }),
 *   persistOptions: {
 *     name: 'counter-storage',
 *     storage: createJSONStorage(() => localStorage)
 *   }
 * });
 * ```
 */
export function createPersistStore<T>(
  options: CreatePersistStoreOptions<T>,
): UseBoundStore<StoreApi<T>> {
  const { stateCreator, persistOptions } = options;

  return create<T>()(devtools(persist(stateCreator, persistOptions)));
}
