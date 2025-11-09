import { describe, it, expect, beforeEach, vi, MockedFunction } from 'vitest';
import { create, StateCreator } from 'zustand';
import { persist, PersistOptions, createJSONStorage } from 'zustand/middleware';
import { createPersistStore } from '../persist';

interface TestState {
  count: number;
  increment: () => void;
  decrement: () => void;
  reset: () => void;
}

interface MockStorage {
  getItem: MockedFunction<(key: string) => Promise<string | null>>;
  setItem: MockedFunction<(key: string, value: string) => Promise<void>>;
  removeItem: MockedFunction<(key: string) => Promise<void>>;
}

describe('createPersistStore', () => {
  let mockStorage: MockStorage;
  let stateCreator: StateCreator<TestState>;

  beforeEach(() => {
    mockStorage = {
      getItem: vi.fn().mockResolvedValue(null),
      setItem: vi.fn().mockResolvedValue(undefined),
      removeItem: vi.fn().mockResolvedValue(undefined),
    };

    stateCreator = (set) => ({
      count: 0,
      increment: () => set((state) => ({ count: state.count + 1 })),
      decrement: () => set((state) => ({ count: state.count - 1 })),
      reset: () => set({ count: 0 }),
    });
  });

  describe('기본 Persist Store 생성', () => {
    it('올바른 Store를 생성해야 함', () => {
      const persistOptions: PersistOptions<TestState> = {
        name: 'test-store',
        storage: createJSONStorage(() => mockStorage as any),
      };

      const store = createPersistStore({
        stateCreator,
        persistOptions,
      });

      expect(store).toBeDefined();
      expect(typeof store.getState).toBe('function');
      expect(typeof store.setState).toBe('function');
      expect(typeof store.subscribe).toBe('function');

      const state = store.getState();
      expect(state.count).toBe(0);
      expect(typeof state.increment).toBe('function');
    });

    it('초기 상태가 올바르게 설정되어야 함', () => {
      const persistOptions: PersistOptions<TestState> = {
        name: 'test-store',
        storage: createJSONStorage(() => mockStorage as any),
      };

      const store = createPersistStore({
        stateCreator,
        persistOptions,
      });

      const initialState = store.getState();
      expect(initialState).toMatchObject({
        count: 0,
        increment: expect.any(Function),
        decrement: expect.any(Function),
        reset: expect.any(Function),
      });
    });
  });

  describe('Persist 옵션 적용', () => {
    it('name이 올바르게 적용되어야 함', () => {
      const persistOptions: PersistOptions<TestState> = {
        name: 'custom-store-name',
        storage: createJSONStorage(() => mockStorage as any),
      };

      const store = createPersistStore({
        stateCreator,
        persistOptions,
      });

      expect(store).toBeDefined();
    });

    it('partialize 옵션이 올바르게 적용되어야 함', () => {
      const persistOptions: PersistOptions<TestState> = {
        name: 'test-store',
        storage: createJSONStorage(() => mockStorage as any),
        partialize: (state) => ({
          count: state.count,
          increment: state.increment,
          decrement: state.decrement,
          reset: state.reset
        }),
      };

      const store = createPersistStore({
        stateCreator,
        persistOptions,
      });

      const state = store.getState();
      expect(state.count).toBe(0);
    });

    it('version 옵션이 올바르게 적용되어야 함', () => {
      const persistOptions: PersistOptions<TestState> = {
        name: 'test-store',
        storage: createJSONStorage(() => mockStorage as any),
        version: 1,
      };

      const store = createPersistStore({
        stateCreator,
        persistOptions,
      });

      expect(store).toBeDefined();
    });
  });

  describe('State 변경 테스트', () => {
    it('상태 변경이 올바르게 동작해야 함', () => {
      const persistOptions: PersistOptions<TestState> = {
        name: 'test-store',
        storage: createJSONStorage(() => mockStorage as any),
      };

      const store = createPersistStore({
        stateCreator,
        persistOptions,
      });

      const initialState = store.getState();
      expect(initialState.count).toBe(0);

      initialState.increment();

      const updatedState = store.getState();
      expect(updatedState.count).toBe(1);
    });

    it('여러 상태 변경이 누적되어야 함', () => {
      const persistOptions: PersistOptions<TestState> = {
        name: 'test-store',
        storage: createJSONStorage(() => mockStorage as any),
      };

      const store = createPersistStore({
        stateCreator,
        persistOptions,
      });

      const state = store.getState();

      state.increment();
      state.increment();
      state.increment();

      expect(store.getState().count).toBe(3);

      state.decrement();

      expect(store.getState().count).toBe(2);
    });

    it('reset 기능이 올바르게 동작해야 함', () => {
      const persistOptions: PersistOptions<TestState> = {
        name: 'test-store',
        storage: createJSONStorage(() => mockStorage as any),
      };

      const store = createPersistStore({
        stateCreator,
        persistOptions,
      });

      const state = store.getState();

      state.increment();
      state.increment();
      expect(store.getState().count).toBe(2);

      state.reset();
      expect(store.getState().count).toBe(0);
    });
  });

  describe('Subscribe 기능 테스트', () => {
    it('상태 변경을 구독할 수 있어야 함', () => {
      const persistOptions: PersistOptions<TestState> = {
        name: 'test-store',
        storage: createJSONStorage(() => mockStorage as any),
      };

      const store = createPersistStore({
        stateCreator,
        persistOptions,
      });

      const subscriber = vi.fn();
      const unsubscribe = store.subscribe(subscriber);

      expect(typeof unsubscribe).toBe('function');

      const state = store.getState();
      state.increment();

      // 상태가 변경되었으므로 구독자가 호출되어야 함
      expect(subscriber).toHaveBeenCalled();

      unsubscribe();
    });
  });

  describe('복합 시나리오 테스트', () => {
    it('여러 옵션을 조합한 복잡한 persist store를 생성할 수 있어야 함', () => {
      const migrate = vi.fn((persistedState: any, version: number) => {
        if (version === 0) {
          return { ...persistedState, count: persistedState.count || 0 };
        }
        return persistedState;
      });

      const persistOptions: PersistOptions<TestState> = {
        name: 'complex-store',
        storage: createJSONStorage(() => mockStorage as any),
        version: 1,
        migrate,
        partialize: (state) => ({
          count: state.count,
          increment: state.increment,
          decrement: state.decrement,
          reset: state.reset
        }),
        skipHydration: false,
      };

      const store = createPersistStore({
        stateCreator,
        persistOptions,
      });

      expect(store).toBeDefined();

      const state = store.getState();
      expect(state.count).toBe(0);
      expect(typeof state.increment).toBe('function');
    });
  });
});