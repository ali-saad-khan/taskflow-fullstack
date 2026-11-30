import type { ApiConfig } from "@/api";
import type { User } from "@/board/types";

export type SessionStatus = "loading" | "needs-connection" | "signed-out" | "signed-in";

export interface SessionState {
  status: SessionStatus;
  config: ApiConfig | null;
  user: User | null;
}

export type SessionAction =
  | { type: "restored"; config: ApiConfig | null; user: User | null }
  | { type: "connected"; config: ApiConfig }
  | { type: "signed_in"; user: User }
  | { type: "signed_out" }
  | { type: "disconnected" };

export const initialSession: SessionState = { status: "loading", config: null, user: null };

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case "restored":
      if (!action.config) return { status: "needs-connection", config: null, user: null };
      return {
        status: action.user ? "signed-in" : "signed-out",
        config: action.config,
        user: action.user,
      };
    case "connected":
      return { status: "signed-out", config: action.config, user: null };
    case "signed_in":
      return { ...state, status: "signed-in", user: action.user };
    case "signed_out":
      return { ...state, status: state.config ? "signed-out" : "needs-connection", user: null };
    case "disconnected":
      return { status: "needs-connection", config: null, user: null };
  }
}
