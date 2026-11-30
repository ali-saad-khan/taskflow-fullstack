import {
  createContext,
  type ComponentType,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from "react";

import { ApiError, DEMO_CREDENTIALS, createApi, type Api, type ApiConfig } from "@/api";
import { createSqliteKeyValueStore } from "@/api/device-stores";
import type { KeyValueStore } from "@/api/stores";
import type { LoginInput, RegisterInput } from "@/board/types";
import { loadCachedUser, loadConfig, saveCachedUser, saveConfig } from "@/session/config-store";
import { initialSession, sessionReducer, type SessionState } from "@/session/reducer";

interface AppValue {
  session: SessionState;
  /** The active backend; null until a mode is chosen. */
  api: Api | null;
  startDemo(): Promise<void>;
  connectToServer(baseUrl: string): Promise<void>;
  signIn(input: LoginInput): Promise<void>;
  signUp(input: RegisterInput): Promise<void>;
  signOut(): Promise<void>;
  /** Forget the chosen backend and go back to the connect screen. */
  disconnect(): Promise<void>;
  /** Run an API call; a 401 signs the user out (expired or revoked token), then rethrows. */
  guard<T>(call: Promise<T>): Promise<T>;
}

const AppContext = createContext<AppValue | null>(null);

export interface AppProviderProps {
  children: ReactNode;
  /** For tests: where settings live and how the API is built. */
  store?: KeyValueStore;
  makeApi?: (config: ApiConfig) => Api;
}

export function AppProvider({ children, store: storeProp, makeApi = createApi }: AppProviderProps) {
  const [store] = useState(() => storeProp ?? createSqliteKeyValueStore());
  const [session, dispatch] = useReducer(sessionReducer, initialSession);
  const [api, setApi] = useState<Api | null>(null);

  // Restore the previous backend and session on launch.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const config = await loadConfig(store);
      if (!config) {
        if (!cancelled) dispatch({ type: "restored", config: null, user: null });
        return;
      }
      const restored = makeApi(config);
      let user = null;
      if (await restored.auth.hasSession()) {
        try {
          user = await restored.auth.me();
          await saveCachedUser(store, user);
        } catch (e) {
          // Offline: keep the user signed in with the last known profile. Rejected token: signed out.
          if (e instanceof ApiError && e.status === 0) user = await loadCachedUser(store);
        }
      }
      if (cancelled) return;
      setApi(restored);
      dispatch({ type: "restored", config, user });
    })();
    return () => {
      cancelled = true;
    };
  }, [store, makeApi]);

  const finishSignIn = useCallback(
    async (user: Awaited<ReturnType<Api["auth"]["me"]>>) => {
      await saveCachedUser(store, user);
      dispatch({ type: "signed_in", user });
    },
    [store],
  );

  const value = useMemo<AppValue>(
    () => ({
      session,
      api,
      async startDemo() {
        const config: ApiConfig = { mode: "demo" };
        const demo = makeApi(config);
        const { user } = await demo.auth.login({ ...DEMO_CREDENTIALS });
        await saveConfig(store, config);
        setApi(demo);
        dispatch({ type: "connected", config });
        await finishSignIn(user);
      },
      async connectToServer(baseUrl) {
        const config: ApiConfig = { mode: "server", baseUrl };
        await saveConfig(store, config);
        setApi(makeApi(config));
        dispatch({ type: "connected", config });
      },
      async signIn(input) {
        if (!api) throw new Error("No backend selected.");
        const { user } = await api.auth.login(input);
        await finishSignIn(user);
      },
      async signUp(input) {
        if (!api) throw new Error("No backend selected.");
        const { user } = await api.auth.register(input);
        await finishSignIn(user);
      },
      async signOut() {
        try {
          await api?.auth.logout();
        } catch {
          /* the token is cleared locally even if the server could not be told */
        }
        await api?.offline?.clear();
        await saveCachedUser(store, null);
        dispatch({ type: "signed_out" });
      },
      async disconnect() {
        try {
          await api?.auth.logout();
        } catch {
          /* ignore */
        }
        await api?.offline?.clear();
        await saveCachedUser(store, null);
        await saveConfig(store, null);
        setApi(null);
        dispatch({ type: "disconnected" });
      },
      async guard(call) {
        try {
          return await call;
        } catch (e) {
          if (e instanceof ApiError && e.status === 401) {
            await saveCachedUser(store, null);
            dispatch({ type: "signed_out" });
          }
          throw e;
        }
      },
    }),
    [session, api, store, makeApi, finishSignIn],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppValue {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp must be used inside AppProvider");
  return value;
}

/**
 * Wraps a screen that needs the API. While the backend is being cleared (for example "Change
 * server") the screen is still mounted for a moment, so it renders nothing instead of throwing.
 */
export function withApi<P extends object>(Screen: ComponentType<P>): ComponentType<P> {
  function WithApi(props: P) {
    const { api } = useApp();
    return api ? <Screen {...props} /> : null;
  }
  WithApi.displayName = `withApi(${Screen.displayName ?? Screen.name})`;
  return WithApi;
}

/** The active API; only call from screens wrapped in `withApi`. */
export function useApi(): Api {
  const { api } = useApp();
  if (!api) throw new Error("No backend selected");
  return api;
}
