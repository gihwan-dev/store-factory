# Zustand Store Factory

> 반복적인 Zustand store 생성 패턴을 추상화한 팩토리 모듈

## 🎯 개요

Zustand Store Factory는 Zustand store를 생성할 때 발생하는 반복적인 boilerplate 코드를 제거하고, Provider, hooks, context를 자동으로 생성하여 개발 효율성을 높이는 유틸리티입니다.

## ✨ 주요 기능

- ✅ **Provider 자동 생성**: Store를 위한 React Context Provider 자동 생성
- ✅ **Custom Hooks 자동 생성**: useStore, useStoreApi hooks 자동 생성
- ✅ **TypeScript 완벽 지원**: 타입 안전성과 자동완성 지원
- ✅ **Persist 미들웨어 통합**: 상태 영속화를 위한 간편한 API 제공
- ✅ **Global Store 옵션**: Provider 없이 사용 가능한 전역 상태 지원
- ✅ **초기 상태 설정**: Provider를 통한 초기 상태 주입 지원
- ✅ **테스트 용이성**: 각 Store 인스턴스의 독립성 보장

## 📦 설치

이 모듈은 프로젝트 내부 라이브러리로, 별도 설치가 불필요합니다.

```typescript
import { createSimpleStore, createPersistedStore } from '@/shared/react/storeFactory';
```

## 🚀 기본 사용법

### 1. 간단한 Store 생성

```typescript
import { createSimpleStore } from '@/shared/react/storeFactory';

interface CounterState {
  count: number;
  increment: () => void;
  decrement: () => void;
  reset: () => void;
}

// Store 생성
const counterStore = createSimpleStore<CounterState>('Counter', (set) => ({
  count: 0,
  increment: () => set((state) => ({ count: state.count + 1 })),
  decrement: () => set((state) => ({ count: state.count - 1 })),
  reset: () => set({ count: 0 }),
}));

// Export
export const CounterProvider = counterStore.Provider;
export const useCounter = counterStore.useStore;
export const useCounterApi = counterStore.useStoreApi;
```

### 2. 컴포넌트에서 사용

```tsx
// Provider로 래핑
function App() {
  return (
    <CounterProvider>
      <CounterComponent />
    </CounterProvider>
  );
}

// Store 사용
function CounterComponent() {
  const { count, increment, decrement } = useCounter();

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={increment}>+</button>
      <button onClick={decrement}>-</button>
    </div>
  );
}

// 특정 값만 구독
function CountDisplay() {
  const count = useCounter(state => state.count);
  return <span>{count}</span>;
}
```

### 3. Persist Store 생성

```typescript
import { createPersistedStore } from '@/shared/react/storeFactory';
import { createJSONStorage } from 'zustand/middleware';
import { createWebEnvStorage } from '@/shared/webEnv/stores/webEnvStorage';
import { WEBENV_CATEGORIES } from '@/shared/webEnv/constants/categories';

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
    storage: createJSONStorage(() =>
      createWebEnvStorage({
        category: WEBENV_CATEGORIES.SETTINGS,
      })
    ),
    partialize: (state) => ({
      theme: state.theme,
      language: state.language,
      notifications: state.notifications,
    }),
  }
);

export const SettingsProvider = settingsStore.Provider;
export const useSettings = settingsStore.useStore;
```

### 4. Global Store 생성

```typescript
import { createSimpleStore } from '@/shared/react/storeFactory';

interface AuthState {
  user: { id: number; name: string } | null;
  isAuthenticated: boolean;
  login: (user: { id: number; name: string }) => void;
  logout: () => void;
}

// isGlobal 옵션으로 전역 Store 생성
const authStore = createSimpleStore<AuthState>(
  'Auth',
  (set) => ({
    user: null,
    isAuthenticated: false,
    login: (user) => set({ user, isAuthenticated: true }),
    logout: () => set({ user: null, isAuthenticated: false }),
  }),
  { isGlobal: true }
);

export const useAuth = authStore.useStore;

// Provider 없이도 사용 가능
function LoginComponent() {
  const { login, isAuthenticated } = useAuth();
  // ...
}
```

## 🔧 고급 사용법

### 커스텀 팩토리 사용

복잡한 미들웨어나 설정이 필요한 경우 `createStoreFactory`를 직접 사용할 수 있습니다.

```typescript
import { createStoreFactory } from '@/shared/react/storeFactory';
import { create } from 'zustand';
import { devtools, subscribeWithSelector } from 'zustand/middleware';

const complexStore = createStoreFactory({
  name: 'Complex',
  createStore: () => create()(
    devtools(
      subscribeWithSelector((set, get) => ({
        // 복잡한 상태 로직
        data: [],
        fetchData: async () => {
          // 비동기 로직
        },
      }))
    )
  ),
});

export const ComplexProvider = complexStore.Provider;
export const useComplex = complexStore.useStore;
```

### 초기 상태 설정

Provider를 통해 초기 상태를 주입할 수 있습니다.

```tsx
function App() {
  return (
    <CounterProvider initialState={{ count: 10 }}>
      <CounterComponent />
    </CounterProvider>
  );
}
```

### Store API 직접 조작

```typescript
function useCounterActions() {
  const storeApi = useCounterApi();

  const bulkUpdate = (updates: Partial<CounterState>) => {
    storeApi.setState(updates);
  };

  const subscribe = (callback: (state: CounterState) => void) => {
    return storeApi.subscribe(callback);
  };

  return { bulkUpdate, subscribe };
}
```

## 📝 API 레퍼런스

### createSimpleStore

일반적인 Zustand Store를 생성합니다.

```typescript
function createSimpleStore<T>(
  name: string,
  stateCreator: StateCreator<T>,
  options?: SimpleStoreOptions
): StoreFactoryResult<T>
```

**Parameters:**
- `name`: Store 이름 (에러 메시지에 사용)
- `stateCreator`: Zustand state creator 함수
- `options`: 선택적 설정
  - `isGlobal`: 전역 Store로 생성할지 여부 (기본값: false)

### createPersistedStore

Persist 미들웨어가 적용된 Store를 생성합니다.

```typescript
function createPersistedStore<T>(
  name: string,
  stateCreator: StateCreator<T>,
  persistOptions: PersistOptions<T>,
  options?: PersistedStoreOptions
): StoreFactoryResult<T>
```

**Parameters:**
- `name`: Store 이름
- `stateCreator`: Zustand state creator 함수
- `persistOptions`: Persist 설정 옵션
- `options`: 선택적 설정
  - `isGlobal`: 전역 Store로 생성할지 여부

### createStoreFactory

커스텀 Store Factory를 생성합니다.

```typescript
function createStoreFactory<T>(
  options: StoreFactoryOptions<T>
): StoreFactoryResult<T>
```

### StoreFactoryResult

Store Factory가 반환하는 결과 객체입니다.

```typescript
interface StoreFactoryResult<T> {
  Provider: React.FC<{ children: ReactNode; initialState?: Partial<T> }>;
  useStore: <U = T>(selector?: (state: T) => U) => U;
  useStoreApi: () => StoreApi<T>;
  getStore: () => UseBoundStore<StoreApi<T>>;
}
```

## 🧪 테스트

모든 모듈은 완전한 단위 테스트와 통합 테스트로 검증되었습니다.

```bash
# 모든 테스트 실행
pnpm run test:unit src/shared/react/storeFactory

# 특정 테스트 파일 실행
pnpm run test:unit src/shared/react/storeFactory/__tests__/factory.test.tsx
```

## 🔍 타입 유틸리티

Store에서 타입을 추출하는 유틸리티 타입들을 제공합니다.

```typescript
import type { InferStoreState, InferSelectorReturn } from '@/shared/react/storeFactory';

type MyStoreResult = typeof myStore;
type MyState = InferStoreState<MyStoreResult>;
type CountSelector = (state: MyState) => number;
type CountType = InferSelectorReturn<MyStoreResult, CountSelector>;
```

## 📋 예시 프로젝트 적용

### 기존 코드 (Before)

```typescript
// useDashboardEnvStore.ts
import { createContext, useContext } from 'react';
import { create, useStore } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

const createDashboardEnvStore = () =>
  create<DashboardStore>()(
    persist(
      (set, get, api) => ({
        // slice들 조합
        ...createDashboardListSlice(set, get, api),
        ...createDashboardWidgetSlice(set, get, api),
      }),
      {
        name: 'dashboardStore',
        storage: createJSONStorage(() => createWebEnvStorage({
          category: WEBENV_CATEGORIES.DASHBOARD,
        })),
        partialize: (state) => ({
          dashboardListInfo: state.dashboardListInfo,
          dashboardWidgetInfo: state.dashboardWidgetInfo,
        }),
      },
    ),
  );

let dashboardEnvStore: DashboardEnvStore | null = null;
const DashboardEnvStoreContext = createContext<DashboardEnvStore | null>(null);

const initializeDashboardEnvStore = () => {
  if (!dashboardEnvStore) {
    dashboardEnvStore = createDashboardEnvStore();
  }
  return dashboardEnvStore;
};

// ... 복잡한 context 설정
```

### 리팩토링된 코드 (After)

```typescript
// useDashboardEnvStore.ts
import { createPersistedStore } from '@/shared/react/storeFactory';
import { createJSONStorage } from 'zustand/middleware';
import { createWebEnvStorage } from '@/shared/webEnv/stores/webEnvStorage';
import { WEBENV_CATEGORIES } from '@/shared/webEnv/constants/categories';

const dashboardStore = createPersistedStore<DashboardStore>(
  'Dashboard',
  (set, get, api) => ({
    // slice들 조합
    ...createDashboardListSlice(set, get, api),
    ...createDashboardWidgetSlice(set, get, api),
  }),
  {
    name: 'dashboardStore',
    storage: createJSONStorage(() => createWebEnvStorage({
      category: WEBENV_CATEGORIES.DASHBOARD,
    })),
    partialize: (state) => ({
      dashboardListInfo: state.dashboardListInfo,
      dashboardWidgetInfo: state.dashboardWidgetInfo,
    }),
  },
  { isGlobal: true }
);

export const DashboardEnvStoreContext = dashboardStore.Provider;
export const initializeDashboardEnvStore = dashboardStore.getStore;
export const useDashboardEnvStore = dashboardStore.useStore;
```

## 🚨 주의사항

1. **Provider 래핑**: Global Store가 아닌 경우 반드시 Provider로 래핑해야 합니다.
2. **Store 인스턴스 독립성**: 각 Provider는 독립적인 Store 인스턴스를 생성합니다.
3. **타입 안전성**: TypeScript를 사용하여 타입 안전성을 보장하세요.
4. **성능 최적화**: 필요한 상태만 구독하도록 selector를 활용하세요.

## 🤝 기여하기

버그 리포트나 기능 제안은 프로젝트 이슈 트래커를 통해 제출해주세요.

## 📄 라이선스

이 모듈은 프로젝트의 라이선스를 따릅니다.