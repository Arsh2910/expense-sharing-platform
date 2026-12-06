import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/toast";
import { authApi } from "@/features/auth/auth.api";
import { AuthProvider } from "@/features/auth/auth-context";
import { groupsApi } from "@/features/groups/groups.api";
import { invitationsApi } from "@/features/invitations/invitations.api";
import { notificationsApi } from "@/features/notifications/notifications.api";
import * as apiClient from "@/lib/api/client";
import { router as appRouter } from "@/routes/router";
import type { PublicUser } from "@/types/api";

const user: PublicUser = {
  id: "real-user", email: "arsh@example.test", displayName: "Arsh", username: null,
  status: "ACTIVE", emailVerifiedAt: "2026-12-06T09:00:00.000Z", createdAt: "2026-12-06T09:00:00.000Z",
};
const activeRouters: ReturnType<typeof createMemoryRouter>[] = [];
const clients: QueryClient[] = [];

beforeEach(() => {
  vi.spyOn(authApi, "getMe").mockResolvedValue(null);
  vi.spyOn(groupsApi, "listMyGroups").mockResolvedValue([]);
  vi.spyOn(invitationsApi, "listMine").mockResolvedValue([]);
  vi.spyOn(notificationsApi, "count").mockResolvedValue(0);
  vi.spyOn(apiClient, "apiRequest").mockImplementation(async (path) => {
    if (path === "/api/auth/oauth/providers") return { data: [] };
    throw new Error(`Unexpected request: ${path}`);
  });
});

afterEach(() => {
  cleanup();
  activeRouters.splice(0).forEach((router) => router.dispose());
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
  localStorage.clear();
});

function renderApp(path = "/") {
  const router = createMemoryRouter(appRouter.routes, { initialEntries: [path] });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  activeRouters.push(router);
  clients.push(client);
  render(
    <QueryClientProvider client={client}>
      <ToastProvider><AuthProvider><RouterProvider router={router} /></AuthProvider></ToastProvider>
    </QueryClientProvider>,
  );
  return router;
}

it("shows the homepage before session resolution and never fetches private data for visitors", async () => {
  let resolveSession!: (value: null) => void;
  vi.mocked(authApi.getMe).mockReturnValue(new Promise((resolve) => { resolveSession = resolve; }));
  const router = renderApp();
  expect(screen.getByText("Example dashboard")).toBeDefined();
  expect(screen.getByText("Weekend trip")).toBeDefined();
  resolveSession(null);
  await waitFor(() => expect(authApi.getMe).toHaveBeenCalledOnce());
  expect(router.state.location.pathname).toBe("/");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(groupsApi.listMyGroups).not.toHaveBeenCalled();
  expect(invitationsApi.listMine).not.toHaveBeenCalled();
  expect(notificationsApi.count).not.toHaveBeenCalled();
  expect(apiClient.apiRequest).not.toHaveBeenCalled();
});

it("opens working auth forms for an expense action, switches forms, and closes back to the preview", async () => {
  const router = renderApp();
  fireEvent.click(screen.getByRole("button", { name: "Add expense" }));
  const dialog = await screen.findByRole("dialog");
  expect(within(dialog).getByText(/to add an expense/)).toBeDefined();
  expect(within(dialog).getByLabelText(/Email address/)).toBeDefined();
  fireEvent.click(within(dialog).getByRole("link", { name: "Create an account" }));
  expect(within(dialog).getByLabelText(/Full name/)).toBeDefined();
  fireEvent.click(within(dialog).getByRole("link", { name: "Sign in" }));
  expect(within(dialog).queryByLabelText(/Full name/)).toBeNull();
  fireEvent.click(within(dialog).getByRole("button", { name: "Close dialog" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(router.state.location.pathname).toBe("/");
  expect(groupsApi.listMyGroups).not.toHaveBeenCalled();
});

it.each(["My Groups", "Invitations", "Activity", "Account Settings"])("prompts instead of navigating to %s for a visitor", async (name) => {
  const router = renderApp();
  fireEvent.click(within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("link", { name }));
  expect(await screen.findByRole("dialog")).toBeDefined();
  expect(router.state.location.pathname).toBe("/");
  expect(groupsApi.listMyGroups).not.toHaveBeenCalled();
});

it.each(["New group", "Settle up", "View invitations", "Notifications"])("requires an account for %s", async (name) => {
  const router = renderApp();
  fireEvent.click(screen.getByRole("button", { name }));
  expect(await screen.findByRole("dialog")).toBeDefined();
  expect(router.state.location.pathname).toBe("/");
});

it("logs in through the popup and continues to the intended private page", async () => {
  vi.spyOn(authApi, "login").mockResolvedValue({ data: user });
  const router = renderApp();
  fireEvent.click(within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("link", { name: "Activity" }));
  const dialog = await screen.findByRole("dialog");
  fireEvent.change(within(dialog).getByLabelText(/Email address/), { target: { value: "arsh@example.test" } });
  fireEvent.change(within(dialog).getByLabelText(/^Password/), { target: { value: "Password123!" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Sign in" }));
  await waitFor(() => expect(router.state.location.pathname).toBe("/activity"));
  expect(authApi.login).toHaveBeenCalledWith({ email: "arsh@example.test", password: "Password123!" });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.queryByText("Example dashboard")).toBeNull();
  expect(await screen.findByRole("heading", { name: "No groups yet" })).toBeDefined();
});

it("keeps email registration verification and the intended destination", async () => {
  vi.spyOn(authApi, "register").mockResolvedValue({ data: user });
  const router = renderApp();
  fireEvent.click(screen.getByRole("button", { name: "New group" }));
  const dialog = await screen.findByRole("dialog");
  fireEvent.click(within(dialog).getByRole("link", { name: "Create an account" }));
  fireEvent.change(within(dialog).getByLabelText(/Full name/), { target: { value: "Arsh" } });
  fireEvent.change(within(dialog).getByLabelText(/Email address/), { target: { value: "arsh@example.test" } });
  fireEvent.change(within(dialog).getByLabelText(/^Password/), { target: { value: "Password123!" } });
  fireEvent.change(within(dialog).getByLabelText(/^Confirm password/), { target: { value: "Password123!" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Create account" }));
  await waitFor(() => expect(router.state.location.pathname).toBe("/verify-pending"));
  await screen.findByRole("heading", { name: "Verify your email address" });
  expect(router.state.location.state).toMatchObject({ email: user.email, from: "/groups" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(groupsApi.listMyGroups).not.toHaveBeenCalled();
});

it("keeps direct private URLs protected and retains their query parameters", async () => {
  const router = renderApp("/groups/private-group?tab=expenses&newExpense=1");
  await screen.findByRole("heading", { name: "Sign in" });
  expect(router.state.location.pathname).toBe("/login");
  expect(router.state.location.state).toMatchObject({ from: "/groups/private-group?tab=expenses&newExpense=1" });
  expect(groupsApi.listMyGroups).not.toHaveBeenCalled();
});

it("shows the real dashboard for an existing session", async () => {
  vi.mocked(authApi.getMe).mockResolvedValue(user);
  renderApp();
  expect(await screen.findByRole("heading", { name: "Welcome back, Arsh" })).toBeDefined();
  expect(screen.queryByText("Example dashboard")).toBeNull();
  await waitFor(() => expect(groupsApi.listMyGroups).toHaveBeenCalled());
});
