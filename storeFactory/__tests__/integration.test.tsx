import React from 'react';
import { render, renderHook, act, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { createJSONStorage } from 'zustand/middleware';

// 모든 모듈 import
import { createStoreFactory } from '../factory';
import { createPersistStore } from '../persist';
import { createSimpleStore, createPersistedStore } from '../helpers';

interface CounterState {
  count: number;
  increment: () => void;
  decrement: () => void;
  reset: () => void;
}

interface TodoState {
  todos: Array<{ id: number; text: string; completed: boolean }>;
  addTodo: (text: string) => void;
  toggleTodo: (id: number) => void;
  removeTodo: (id: number) => void;
}

describe('Store Factory Integration Tests', () => {
  describe('여러 Store의 독립성 테스트', () => {
    it('여러 개의 독립적인 Simple Store가 올바르게 동작해야 함', () => {
      // Counter Store 생성
      const counterStore = createSimpleStore<CounterState>('Counter', (set) => ({
        count: 0,
        increment: () => set((state) => ({ count: state.count + 1 })),
        decrement: () => set((state) => ({ count: state.count - 1 })),
        reset: () => set({ count: 0 }),
      }));

      // Todo Store 생성
      const todoStore = createSimpleStore<TodoState>('Todo', (set) => ({
        todos: [],
        addTodo: (text: string) => set((state) => ({
          todos: [...state.todos, { id: Date.now(), text, completed: false }]
        })),
        toggleTodo: (id: number) => set((state) => ({
          todos: state.todos.map(todo =>
            todo.id === id ? { ...todo, completed: !todo.completed } : todo
          )
        })),
        removeTodo: (id: number) => set((state) => ({
          todos: state.todos.filter(todo => todo.id !== id)
        })),
      }));

      // 각 Store의 Provider를 중첩
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <counterStore.Provider>
          <todoStore.Provider>
            {children}
          </todoStore.Provider>
        </counterStore.Provider>
      );

      // Counter Store 테스트
      const { result: counterResult } = renderHook(() => counterStore.useStore(), { wrapper });
      // Todo Store 테스트
      const { result: todoResult } = renderHook(() => todoStore.useStore(), { wrapper });

      // 초기 상태 확인
      expect(counterResult.current.count).toBe(0);
      expect(todoResult.current.todos).toHaveLength(0);

      // Counter 상태 변경
      act(() => {
        counterResult.current.increment();
        counterResult.current.increment();
      });

      // Todo 상태 변경
      act(() => {
        todoResult.current.addTodo('Test Todo');
      });

      // 각각 독립적으로 동작하는지 확인
      expect(counterResult.current.count).toBe(2);
      expect(todoResult.current.todos).toHaveLength(1);
      expect(todoResult.current.todos[0].text).toBe('Test Todo');
    });
  });

  describe('Global Store와 Local Store 혼합 사용', () => {
    it('Global Store와 Local Store가 함께 올바르게 동작해야 함', () => {
      // Global Counter Store
      const globalCounterStore = createSimpleStore<CounterState>('GlobalCounter', (set) => ({
        count: 0,
        increment: () => set((state) => ({ count: state.count + 1 })),
        decrement: () => set((state) => ({ count: state.count - 1 })),
        reset: () => set({ count: 0 }),
      }), { isGlobal: true });

      // Local Todo Store
      const localTodoStore = createSimpleStore<TodoState>('LocalTodo', (set) => ({
        todos: [],
        addTodo: (text: string) => set((state) => ({
          todos: [...state.todos, { id: Date.now(), text, completed: false }]
        })),
        toggleTodo: (id: number) => set((state) => ({
          todos: state.todos.map(todo =>
            todo.id === id ? { ...todo, completed: !todo.completed } : todo
          )
        })),
        removeTodo: (id: number) => set((state) => ({
          todos: state.todos.filter(todo => todo.id !== id)
        })),
      }));

      // Global Store는 Provider 없이도 동작
      const { result: globalResult } = renderHook(() => globalCounterStore.useStore());

      // Local Store는 Provider가 필요
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <localTodoStore.Provider>{children}</localTodoStore.Provider>
      );
      const { result: localResult } = renderHook(() => localTodoStore.useStore(), { wrapper });

      // 상태 변경 테스트
      act(() => {
        globalResult.current.increment();
        localResult.current.addTodo('Local Todo');
      });

      expect(globalResult.current.count).toBe(1);
      expect(localResult.current.todos).toHaveLength(1);
    });
  });

  describe('Persist Store와 Simple Store 혼합', () => {
    it('Persist Store와 Simple Store가 함께 올바르게 동작해야 함', () => {
      // Simple Store
      const simpleStore = createSimpleStore<CounterState>('Simple', (set) => ({
        count: 0,
        increment: () => set((state) => ({ count: state.count + 1 })),
        decrement: () => set((state) => ({ count: state.count - 1 })),
        reset: () => set({ count: 0 }),
      }));

      // Persist Store
      const persistStore = createPersistedStore<CounterState>(
        'Persist',
        (set) => ({
          count: 0,
          increment: () => set((state) => ({ count: state.count + 1 })),
          decrement: () => set((state) => ({ count: state.count - 1 })),
          reset: () => set({ count: 0 }),
        }),
        {
          name: 'persist-counter',
          storage: createJSONStorage(() => ({
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {}
          })),
        }
      );

      // 두 Store 모두 Provider로 래핑
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <simpleStore.Provider>
          <persistStore.Provider>
            {children}
          </persistStore.Provider>
        </simpleStore.Provider>
      );

      const { result: simpleResult } = renderHook(() => simpleStore.useStore(), { wrapper });
      const { result: persistResult } = renderHook(() => persistStore.useStore(), { wrapper });

      // 각각 독립적으로 상태 변경
      act(() => {
        simpleResult.current.increment();
        persistResult.current.increment();
        persistResult.current.increment();
      });

      expect(simpleResult.current.count).toBe(1);
      expect(persistResult.current.count).toBe(2);
    });
  });

  describe('실제 사용 시나리오 테스트', () => {
    it('복잡한 애플리케이션 시나리오를 시뮬레이션해야 함', () => {
      // 사용자 정보 Store (Global)
      interface UserState {
        user: { id: number; name: string } | null;
        isAuthenticated: boolean;
        login: (user: { id: number; name: string }) => void;
        logout: () => void;
      }

      const userStore = createSimpleStore<UserState>('User', (set) => ({
        user: null,
        isAuthenticated: false,
        login: (user) => set({ user, isAuthenticated: true }),
        logout: () => set({ user: null, isAuthenticated: false }),
      }), { isGlobal: true });

      // 설정 Store (Persist)
      interface SettingsState {
        theme: 'light' | 'dark';
        language: string;
        notifications: boolean;
        setTheme: (theme: 'light' | 'dark') => void;
        setLanguage: (language: string) => void;
        toggleNotifications: () => void;
      }

      const settingsStore = createPersistedStore<SettingsState>(
        'Settings',
        (set) => ({
          theme: 'light',
          language: 'ko',
          notifications: true,
          setTheme: (theme) => set({ theme }),
          setLanguage: (language) => set({ language }),
          toggleNotifications: () => set((state) => ({ notifications: !state.notifications })),
        }),
        {
          name: 'app-settings',
          storage: createJSONStorage(() => ({
            getItem: () => JSON.stringify({ theme: 'dark', language: 'en', notifications: false }),
            setItem: () => {},
            removeItem: () => {}
          })),
        }
      );

      // UI 상태 Store (Local)
      interface UIState {
        sidebarOpen: boolean;
        modalOpen: boolean;
        loading: boolean;
        toggleSidebar: () => void;
        openModal: () => void;
        closeModal: () => void;
        setLoading: (loading: boolean) => void;
      }

      const uiStore = createSimpleStore<UIState>('UI', (set) => ({
        sidebarOpen: false,
        modalOpen: false,
        loading: false,
        toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
        openModal: () => set({ modalOpen: true }),
        closeModal: () => set({ modalOpen: false }),
        setLoading: (loading) => set({ loading }),
      }));

      // Provider 설정 (User는 Global이라 Provider 불필요)
      const AppWrapper = ({ children }: { children: React.ReactNode }) => (
        <settingsStore.Provider>
          <uiStore.Provider>
            {children}
          </uiStore.Provider>
        </settingsStore.Provider>
      );

      // 각 Store 사용
      const { result: userResult } = renderHook(() => userStore.useStore());
      const { result: settingsResult } = renderHook(() => settingsStore.useStore(), { wrapper: AppWrapper });
      const { result: uiResult } = renderHook(() => uiStore.useStore(), { wrapper: AppWrapper });

      // 초기 상태 확인
      expect(userResult.current.isAuthenticated).toBe(false);
      expect(settingsResult.current.theme).toBe('light'); // 초기 값
      expect(uiResult.current.sidebarOpen).toBe(false);

      // 복잡한 상호작용 시뮬레이션
      act(() => {
        // 사용자 로그인
        userResult.current.login({ id: 1, name: 'John Doe' });

        // 설정 변경
        settingsResult.current.setTheme('dark');
        settingsResult.current.setLanguage('en');

        // UI 상태 변경
        uiResult.current.toggleSidebar();
        uiResult.current.openModal();
        uiResult.current.setLoading(true);
      });

      // 모든 상태가 올바르게 변경되었는지 확인
      expect(userResult.current.isAuthenticated).toBe(true);
      expect(userResult.current.user?.name).toBe('John Doe');

      expect(settingsResult.current.theme).toBe('dark');
      expect(settingsResult.current.language).toBe('en');

      expect(uiResult.current.sidebarOpen).toBe(true);
      expect(uiResult.current.modalOpen).toBe(true);
      expect(uiResult.current.loading).toBe(true);
    });
  });

  describe('에러 처리 및 경계 사례', () => {
    it('잘못된 사용법에 대해 적절한 에러를 발생시켜야 함', () => {
      const store = createSimpleStore<CounterState>('ErrorTest', (set) => ({
        count: 0,
        increment: () => set((state) => ({ count: state.count + 1 })),
        decrement: () => set((state) => ({ count: state.count - 1 })),
        reset: () => set({ count: 0 }),
      }));

      // Provider 없이 사용 시 적절한 에러 메시지
      expect(() => {
        renderHook(() => store.useStore());
      }).toThrow('useErrorTestStore must be used within ErrorTestProvider');

      expect(() => {
        renderHook(() => store.useStoreApi());
      }).toThrow('useErrorTestStoreApi must be used within ErrorTestProvider');

      // Non-global store에서 getStore 호출 시 에러
      expect(() => store.getStore()).toThrow('ErrorTestStore is not a global store');
    });

    it('Provider 중첩 시 각각 독립적인 context를 유지해야 함', () => {
      const store = createSimpleStore<CounterState>('Nested', (set) => ({
        count: 0,
        increment: () => set((state) => ({ count: state.count + 1 })),
        decrement: () => set((state) => ({ count: state.count - 1 })),
        reset: () => set({ count: 0 }),
      }));

      // 중첩된 Provider
      const NestedWrapper = ({ children }: { children: React.ReactNode }) => (
        <store.Provider initialState={{ count: 1 }}>
          <store.Provider initialState={{ count: 2 }}>
            {children}
          </store.Provider>
        </store.Provider>
      );

      const { result } = renderHook(() => store.useStore(), { wrapper: NestedWrapper });

      // 가장 안쪽 Provider의 상태를 사용해야 함
      expect(result.current.count).toBe(2);
    });
  });
});