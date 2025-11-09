import React from 'react';
import { render, renderHook, act, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { create } from 'zustand';
import { createStoreFactory } from '../factory';

interface TestState {
  count: number;
  increment: () => void;
  decrement: () => void;
  reset: () => void;
}

const createTestStore = () =>
  create<TestState>((set) => ({
    count: 0,
    increment: () => set((state) => ({ count: state.count + 1 })),
    decrement: () => set((state) => ({ count: state.count - 1 })),
    reset: () => set({ count: 0 }),
  }));

describe('createStoreFactory', () => {
  describe('기본 Factory 생성 테스트', () => {
    it('올바른 구조의 Factory Result를 반환해야 함', () => {
      const factory = createStoreFactory({
        name: 'Test',
        createStore: createTestStore,
      });

      expect(factory).toHaveProperty('Provider');
      expect(factory).toHaveProperty('useStore');
      expect(factory).toHaveProperty('useStoreApi');
      expect(factory).toHaveProperty('getStore');

      expect(typeof factory.Provider).toBe('function');
      expect(typeof factory.useStore).toBe('function');
      expect(typeof factory.useStoreApi).toBe('function');
      expect(typeof factory.getStore).toBe('function');
    });
  });

  describe('Provider 컴포넌트 테스트', () => {
    it('Provider가 children을 렌더링해야 함', () => {
      const factory = createStoreFactory({
        name: 'Test',
        createStore: createTestStore,
      });

      render(
        <factory.Provider>
          <div data-testid="child">Test Content</div>
        </factory.Provider>
      );

      expect(screen.getByTestId('child')).toHaveTextContent('Test Content');
    });

    it('Provider 없이 useStore 사용 시 에러를 발생시켜야 함', () => {
      const factory = createStoreFactory({
        name: 'Test',
        createStore: createTestStore,
      });

      expect(() => {
        renderHook(() => factory.useStore());
      }).toThrow('useTestStore must be used within TestProvider');
    });

    it('Provider 내에서 useStore가 정상 동작해야 함', () => {
      const factory = createStoreFactory({
        name: 'Test',
        createStore: createTestStore,
      });

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <factory.Provider>{children}</factory.Provider>
      );

      const { result } = renderHook(() => factory.useStore(), { wrapper });

      expect(result.current.count).toBe(0);
      expect(typeof result.current.increment).toBe('function');
      expect(typeof result.current.decrement).toBe('function');
    });

    it('Provider에 initialState를 전달하면 초기 상태가 설정되어야 함', () => {
      const factory = createStoreFactory({
        name: 'Test',
        createStore: createTestStore,
      });

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <factory.Provider initialState={{ count: 10 }}>{children}</factory.Provider>
      );

      const { result } = renderHook(() => factory.useStore(), { wrapper });

      expect(result.current.count).toBe(10);
    });
  });

  describe('useStore 훅 테스트', () => {
    it('기본 selector(전체 상태)가 올바르게 동작해야 함', () => {
      const factory = createStoreFactory({
        name: 'Test',
        createStore: createTestStore,
      });

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <factory.Provider>{children}</factory.Provider>
      );

      const { result } = renderHook(() => factory.useStore(), { wrapper });

      expect(result.current).toHaveProperty('count', 0);
      expect(result.current).toHaveProperty('increment');
      expect(result.current).toHaveProperty('decrement');
      expect(result.current).toHaveProperty('reset');
    });

    it('커스텀 selector가 올바르게 동작해야 함', () => {
      const factory = createStoreFactory({
        name: 'Test',
        createStore: createTestStore,
      });

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <factory.Provider>{children}</factory.Provider>
      );

      const { result } = renderHook(() => factory.useStore((state) => state.count), { wrapper });

      expect(result.current).toBe(0);
    });

    it('상태 변경이 올바르게 반영되어야 함', () => {
      const factory = createStoreFactory({
        name: 'Test',
        createStore: createTestStore,
      });

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <factory.Provider>{children}</factory.Provider>
      );

      const { result } = renderHook(() => factory.useStore(), { wrapper });

      act(() => {
        result.current.increment();
      });

      expect(result.current.count).toBe(1);

      act(() => {
        result.current.decrement();
      });

      expect(result.current.count).toBe(0);
    });
  });

  describe('useStoreApi 훅 테스트', () => {
    it('Store API가 정상적으로 반환되어야 함', () => {
      const factory = createStoreFactory({
        name: 'Test',
        createStore: createTestStore,
      });

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <factory.Provider>{children}</factory.Provider>
      );

      const { result } = renderHook(() => factory.useStoreApi(), { wrapper });

      expect(result.current).toHaveProperty('getState');
      expect(result.current).toHaveProperty('setState');
      expect(result.current).toHaveProperty('subscribe');

      const state = result.current.getState();
      expect(state.count).toBe(0);
    });

    it('Provider 없이 useStoreApi 사용 시 에러를 발생시켜야 함', () => {
      const factory = createStoreFactory({
        name: 'Test',
        createStore: createTestStore,
      });

      expect(() => {
        renderHook(() => factory.useStoreApi());
      }).toThrow('useTestStoreApi must be used within TestProvider');
    });
  });

  describe('Global Store 테스트', () => {
    it('isGlobal: true일 때 Provider 없이도 useStore가 동작해야 함', () => {
      const factory = createStoreFactory({
        name: 'Global',
        createStore: createTestStore,
        isGlobal: true,
      });

      const { result } = renderHook(() => factory.useStore());

      expect(result.current.count).toBe(0);
      expect(typeof result.current.increment).toBe('function');
    });

    it('Global store가 getStore로 접근 가능해야 함', () => {
      const factory = createStoreFactory({
        name: 'Global',
        createStore: createTestStore,
        isGlobal: true,
      });

      const store = factory.getStore();
      const state = store.getState();

      expect(state.count).toBe(0);
      expect(typeof state.increment).toBe('function');
    });

    it('Non-global store에서 getStore 호출 시 에러를 발생시켜야 함', () => {
      const factory = createStoreFactory({
        name: 'Local',
        createStore: createTestStore,
        isGlobal: false,
      });

      expect(() => factory.getStore()).toThrow('LocalStore is not a global store');
    });
  });

  describe('여러 Provider 인스턴스 격리 테스트', () => {
    it('서로 다른 Provider 인스턴스는 독립적인 상태를 가져야 함', () => {
      const factory = createStoreFactory({
        name: 'Test',
        createStore: createTestStore,
      });

      const Wrapper1 = ({ children }: { children: React.ReactNode }) => (
        <factory.Provider initialState={{ count: 1 }}>{children}</factory.Provider>
      );

      const Wrapper2 = ({ children }: { children: React.ReactNode }) => (
        <factory.Provider initialState={{ count: 2 }}>{children}</factory.Provider>
      );

      const { result: result1 } = renderHook(() => factory.useStore((state) => state.count), {
        wrapper: Wrapper1,
      });

      const { result: result2 } = renderHook(() => factory.useStore((state) => state.count), {
        wrapper: Wrapper2,
      });

      expect(result1.current).toBe(1);
      expect(result2.current).toBe(2);
    });
  });

  describe('에러 처리 테스트', () => {
    it('잘못된 name으로 생성된 Factory의 에러 메시지가 올바르게 표시되어야 함', () => {
      const factory = createStoreFactory({
        name: 'CustomTestName',
        createStore: createTestStore,
      });

      expect(() => {
        renderHook(() => factory.useStore());
      }).toThrow('useCustomTestNameStore must be used within CustomTestNameProvider');
    });
  });
});