import * as React from "react";
import { useLocation } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import { LoginPage } from "./login-page";
import { RegisterPage } from "./register-page";
import { AuthPromptContext, type AuthPromptOptions } from "./auth-prompt-context";

export function AuthPromptProvider({ children }: { children: React.ReactNode }) {
  const [pendingPrompt, setPrompt] = React.useState<(AuthPromptOptions & { locationKey: string }) | null>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  // Full-page recovery links and successful sign-in leave no stale dialog.
  const prompt = !isAuthenticated && pendingPrompt?.locationKey === location.key ? pendingPrompt : null;
  const requestAuth = React.useCallback((options: AuthPromptOptions) => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setPrompt({ ...options, locationKey: location.key });
  }, [location.key]);

  const mode = prompt?.mode ?? "login";
  const switchMode = (nextMode: "login" | "register") => {
    setPrompt((current) => current ? { ...current, mode: nextMode } : null);
  };

  return (
    <AuthPromptContext.Provider value={requestAuth}>
      {children}
      <Dialog open={Boolean(prompt)} onOpenChange={(open) => { if (!open) setPrompt(null); }}>
        <DialogContent className="space-y-5" onCloseAutoFocus={(event) => {
          if (opener.current?.isConnected) {
            event.preventDefault();
            opener.current.focus();
          }
        }}>
          <DialogHeader>
            <DialogTitle>{mode === "login" ? "Sign in to continue" : "Create your account"}</DialogTitle>
            <DialogDescription>
              Sign in or create an account to {prompt?.reason ?? "use SplitCircle"}.
            </DialogDescription>
          </DialogHeader>
          {mode === "login" ? (
            <LoginPage embedded returnTo={prompt?.returnTo} onRegister={() => switchMode("register")} />
          ) : (
            <RegisterPage embedded returnTo={prompt?.returnTo} onSignIn={() => switchMode("login")} />
          )}
        </DialogContent>
      </Dialog>
    </AuthPromptContext.Provider>
  );
}
