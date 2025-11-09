import type { ReactNode } from 'react';
import type { StateCreator, StoreApi, UseBoundStore } from 'zustand';
import type { PersistOptions } from 'zustand/middleware';

/**
 * Persist 기능이 있는 Store API 인터페이스
 * zustand persist 미들웨어가 추가하는 속성들을 포함
 */
export interface PersistStoreApi<T> extends StoreApi<T> {
  persist?: {
    /** 스토어가 hydrate되었는지 확인 */
    hasHydrated: () => boolean;
    /** Rehydrate 완료 시 콜백 등록 */
    onFinishHydration: (fn: () => void) => () => void;
    /** 스토어 옵션 가져오기 */
    getOptions: () => PersistOptions<T>;
    /** Rehydrate 스토리지 콜백 */
    onRehydrateStorage?: (state: T | undefined) => void | ((state: T | undefined) => void);
  };
}

/**
 * Store Factory 옵션 인터페이스
 */
export interface StoreFactoryOptions<T> {
  /** Store 이름 (에러 메시지에 사용) */
  name: string;
  /**
   * Zustand store 생성 함수
   * - 일반 store: create()로 생성된 store 반환
   * - persist store: persist()로 감싼 store 반환
   */
  createStore: () => UseBoundStore<StoreApi<T>>;
  /**
   * Provider 없이도 사용 가능한 글로벌 스토어로 만들지 여부
   * @default false
   */
  isGlobal?: boolean;
}

/**
 * Store Factory 결과 인터페이스
 */
export interface StoreFactoryResult<T> {
  /** Provider 컴포넌트 */
  Provider: React.FC<{ children: ReactNode; initialState?: Partial<T> }>;
  /** Store 사용 훅 */
  useStore: <U = T>(selector?: (state: T) => U) => U;
  /** Store API 사용 훅 (직접 조작용) - persist 속성 포함 */
  useStoreApi: () => PersistStoreApi<T>;
  /** Store getter (글로벌 스토어용) - persist 속성 포함 */
  getStore: () => UseBoundStore<PersistStoreApi<T>>;
}

/**
 * Persist Store 생성 옵션
 */
export interface CreatePersistStoreOptions<T> {
  /** State 생성자 함수 */
  stateCreator: StateCreator<T>;
  /** Persist 설정 옵션 */
  persistOptions: PersistOptions<T>;
}

/**
 * Store에서 상태 타입을 추출하는 유틸리티 타입
 */
export type InferStoreState<T> = T extends StoreFactoryResult<infer S> ? S : never;

/**
 * Selector 함수의 반환 타입을 추출하는 유틸리티 타입
 */
export type InferSelectorReturn<
  T extends StoreFactoryResult<unknown>,
  S extends (state: InferStoreState<T>) => unknown,
> = ReturnType<S>;

/**
 * Store 상태에서 특정 타입을 추출하는 유틸리티 타입
 */
export type ExtractState<S> = S extends UseBoundStore<StoreApi<infer T>> ? T : never;

/**
 * 간단한 Store 생성 옵션
 */
export interface SimpleStoreOptions {
  /** 글로벌 스토어로 생성할지 여부 */
  isGlobal?: boolean;
}

/**
 * Persisted Store 생성 옵션
 */
export interface PersistedStoreOptions {
  /** 글로벌 스토어로 생성할지 여부 */
  isGlobal?: boolean;
}
