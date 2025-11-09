import React from 'react';
import { render, renderHook, act } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createJSONStorage } from 'zustand/middleware';
import { createSimpleStore, createPersistedStore } from '../helpers';

interface TestState {
  count: number;
  name: string;
  increment: () => void;
  decrement: () => void;
  setName: (name: string) => void;
  reset: () => void;
}

interface MockStorage {
  getItem: (key: string) => Promise<string | null> | string | null;
  setItem: (key: string, value: string) => Promise<void> | void;
  removeItem: (key: string) => Promise<void> | void;
}

describe('Helper Functions', () => {
  let mockStorage: MockStorage;

  beforeEach(() => {
    mockStorage = {
      getItem: vi.fn().mockReturnValue(null),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    };
  });

  describe('createSimpleStore', () => {
    const stateCreator = (set: any) => ({
      count: 0,
      name: 'test',
      increment: () => set((state: TestState) => ({ count: state.count + 1 })),
      decrement: () => set((state: TestState) => ({ count: state.count - 1 })),
      setName: (name: string) => set({ name }),
      reset: () => set({ count: 0, name: 'test' }),
    });

    it('올바른 Factory Result를 반환해야 함', () => {
      const factory = createSimpleStore('SimpleTest', stateCreator);

      expect(factory).toHaveProperty('Provider');
      expect(factory).toHaveProperty('useStore');
      expect(factory).toHaveProperty('useStoreApi');
      expect(factory).toHaveProperty('getStore');

      expect(typeof factory.Provider).toBe('function');
      expect(typeof factory.useStore).toBe('function');
      expect(typeof factory.useStoreApi).toBe('function');
      expect(typeof factory.getStore).toBe('function');
    });

    it('Provider가 정상적으로 동작해야 함', () => {
      const factory = createSimpleStore('SimpleTest', stateCreator);

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <factory.Provider>{children}</factory.Provider>
      );

      const { result } = renderHook(() => factory.useStore(), { wrapper });

      expect(result.current.count).toBe(0);
      expect(result.current.name).toBe('test');
      expect(typeof result.current.increment).toBe('function');
    });

    it('상태 변경이 올바르게 동작해야 함', () => {
      const factory = createSimpleStore('SimpleTest', stateCreator);

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <factory.Provider>{children}</factory.Provider>
      );

      const { result } = renderHook(() => factory.useStore(), { wrapper });

      act(() => {
        result.current.increment();
      });

      expect(result.current.count).toBe(1);

      act(() => {
        result.current.setName('updated');
      });

      expect(result.current.name).toBe('updated');
    });

    it('셀렉터가 올바르게 동작해야 함', () => {
      const factory = createSimpleStore('SimpleTest', stateCreator);

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <factory.Provider>{children}</factory.Provider>
      );

      const { result: countResult } = renderHook(
        () => factory.useStore((state) => state.count),
        { wrapper }
      );

      const { result: nameResult } = renderHook(
        () => factory.useStore((state) => state.name),
        { wrapper }
      );

      expect(countResult.current).toBe(0);
      expect(nameResult.current).toBe('test');
    });

    it('isGlobal 옵션이 올바르게 동작해야 함', () => {
      const factory = createSimpleStore('GlobalTest', stateCreator, { isGlobal: true });

      // Provider 없이도 동작해야 함
      const { result } = renderHook(() => factory.useStore());

      expect(result.current.count).toBe(0);
      expect(typeof result.current.increment).toBe('function');

      // getStore도 동작해야 함
      const store = factory.getStore();
      expect(store.getState().count).toBe(0);
    });

    it('Non-global store에서 Provider 없이 사용 시 에러를 발생시켜야 함', () => {
      const factory = createSimpleStore('LocalTest', stateCreator);

      expect(() => {
        renderHook(() => factory.useStore());
      }).toThrow('useLocalTestStore must be used within LocalTestProvider');
    });
  });

  describe('createPersistedStore', () => {
    const stateCreator = (set: any) => ({
      count: 0,
      name: 'persisted',
      increment: () => set((state: TestState) => ({ count: state.count + 1 })),
      decrement: () => set((state: TestState) => ({ count: state.count - 1 })),
      setName: (name: string) => set({ name }),
      reset: () => set({ count: 0, name: 'persisted' }),
    });

    const persistOptions = {
      name: 'test-persisted-store',
      storage: createJSONStorage<TestState>(() => ({
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {}
      })),
      partialize: (state: TestState) => ({
        count: state.count,
        name: state.name,
        increment: state.increment,
        decrement: state.decrement,
        setName: state.setName,
        reset: state.reset
      }),
    };

    it('올바른 Factory Result를 반환해야 함', () => {
      const factory = createPersistedStore('PersistedTest', stateCreator, persistOptions);

      expect(factory).toHaveProperty('Provider');
      expect(factory).toHaveProperty('useStore');
      expect(factory).toHaveProperty('useStoreApi');
      expect(factory).toHaveProperty('getStore');

      expect(typeof factory.Provider).toBe('function');
      expect(typeof factory.useStore).toBe('function');
      expect(typeof factory.useStoreApi).toBe('function');
      expect(typeof factory.getStore).toBe('function');
    });

    it('Provider가 정상적으로 동작해야 함', () => {
      const factory = createPersistedStore('PersistedTest', stateCreator, persistOptions);

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <factory.Provider>{children}</factory.Provider>
      );

      const { result } = renderHook(() => factory.useStore(), { wrapper });

      expect(result.current.count).toBe(0);
      expect(result.current.name).toBe('persisted');
    });

    it('상태 변경이 올바르게 동작해야 함', () => {
      const simplePersistOptions = {
        name: 'test-simple-persisted-store',
        storage: createJSONStorage<TestState>(() => ({
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {}
        })),
      };

      const factory = createPersistedStore('PersistedTest', stateCreator, simplePersistOptions);

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <factory.Provider>{children}</factory.Provider>
      );

      const { result } = renderHook(() => factory.useStore(), { wrapper });

      act(() => {
        result.current.increment();
        result.current.increment();
      });

      expect(result.current.count).toBe(2);
    });

    it('isGlobal 옵션이 올바르게 동작해야 함', () => {
      const factory = createPersistedStore(
        'GlobalPersistedTest',
        stateCreator,
        persistOptions,
        { isGlobal: true }
      );

      // Provider 없이도 동작해야 함
      const { result } = renderHook(() => factory.useStore());

      expect(result.current.count).toBe(0);
      expect(typeof result.current.increment).toBe('function');

      // getStore도 동작해야 함
      const store = factory.getStore();
      expect(store.getState().count).toBe(0);
    });

    it('Non-global persisted store에서 Provider 없이 사용 시 에러를 발생시켜야 함', () => {
      const factory = createPersistedStore('LocalPersistedTest', stateCreator, persistOptions);

      expect(() => {
        renderHook(() => factory.useStore());
      }).toThrow('useLocalPersistedTestStore must be used within LocalPersistedTestProvider');
    });
  });

  describe('Helper 함수들의 통합 테스트', () => {
    it('createSimpleStore와 createPersistedStore가 동일한 인터페이스를 제공해야 함', () => {
      const stateCreator = (set: any) => ({
        count: 0,
        increment: () => set((state: { count: number }) => ({ count: state.count + 1 })),
      });

      const simpleFactory = createSimpleStore('Simple', stateCreator);
      const persistedFactory = createPersistedStore('Persisted', stateCreator, {
        name: 'persisted-store',
        storage: createJSONStorage<{ count: number; increment: () => void }>(() => ({
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {}
        })),
      });

      // 동일한 메서드들을 가져야 함
      expect(Object.keys(simpleFactory).sort()).toEqual(Object.keys(persistedFactory).sort());
      expect(['Provider', 'useStore', 'useStoreApi', 'getStore'].every(key =>
        key in simpleFactory && key in persistedFactory
      )).toBe(true);
    });
  });

  describe('타입 안전성 테스트', () => {
    it('State 타입이 올바르게 추론되어야 함', () => {
      const stateCreator = (set: any) => ({
        count: 0,
        text: 'hello',
        increment: () => set((state: { count: number }) => ({ count: state.count + 1 })),
        setText: (text: string) => set({ text }),
      });

      const factory = createSimpleStore('TypeTest', stateCreator);

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <factory.Provider>{children}</factory.Provider>
      );

      const { result } = renderHook(() => factory.useStore(), { wrapper });

      // 타입이 올바르게 추론되는지 확인
      expect(typeof result.current.count).toBe('number');
      expect(typeof result.current.text).toBe('string');
      expect(typeof result.current.increment).toBe('function');
      expect(typeof result.current.setText).toBe('function');
    });
  });
});