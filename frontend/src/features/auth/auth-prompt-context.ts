import { createContext, useContext } from "react";

export interface AuthPromptOptions {
  reason: string;
  returnTo?: string;
  mode?: "login" | "register";
}

export const AuthPromptContext = createContext<((options: AuthPromptOptions) => void) | null>(null);

export function useAuthPrompt() {
  const requestAuth = useContext(AuthPromptContext);
  if (!requestAuth) throw new Error("useAuthPrompt must be used within AuthPromptProvider");
  return requestAuth;
}
