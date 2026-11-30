import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getSessionToken, setSessionToken, clearSessionToken } from "@/lib/api";
import { api } from "@/api/client";
import Screen from "./Notes";

// The Notes screen must call the API only through the generated client
// (src/api/client.ts), so the client is mocked here rather than global fetch:
// see src/test-setup.ts for why a raw fetch stub answers every unit test with 503.
vi.mock("@/api/client", () => ({
  api: { GET: vi.fn(), POST: vi.fn() },
}));

const mockNavigate = vi.fn();
vi.mock("@/lib/navigate", () => ({
  useNavigate: () => mockNavigate,
}));

const CURRENT_USER = { id: "u-wren", email: "wren.hollis@fastmail.com", role: "user" };

function mockValidSession() {
  (api.GET as ReturnType<typeof vi.fn>).mockResolvedValue({
    data: CURRENT_USER,
    response: { status: 200 },
  });
}

function mockInvalidSession() {
  (api.GET as ReturnType<typeof vi.fn>).mockResolvedValue({
    error: { message: "Sign in first." },
    response: { status: 401 },
  });
}

function renderScreen() {
  render(
    <MemoryRouter>
      <Screen />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  setSessionToken(crypto.randomUUID());
});

afterEach(() => {
  clearSessionToken();
  vi.clearAllMocks();
});

describe("Notes screen", () => {
  it("[AC-007] signing out calls the logout endpoint, ends the session, and returns to sign in", async () => {
    mockValidSession();
    (api.POST as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ data: undefined });
    renderScreen();

    await waitFor(() => expect(api.GET).toHaveBeenCalledWith("/auth/me"));

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "sign out" }));

    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "sign out" }));

    await waitFor(() => expect(api.POST).toHaveBeenCalledWith("/auth/logout"));
    await waitFor(() => expect(getSessionToken()).toBeNull());
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("sign-in"));
  });

  it("[AC-007] ends the session locally and returns to sign in even when the logout request fails", async () => {
    mockValidSession();
    (api.POST as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error("network down"));
    renderScreen();

    await waitFor(() => expect(api.GET).toHaveBeenCalledWith("/auth/me"));

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "sign out" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "sign out" }));

    await waitFor(() => expect(getSessionToken()).toBeNull());
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("sign-in"));
  });

  it("[AC-008] redirects to sign in and clears the session once it is no longer valid", async () => {
    mockInvalidSession();
    renderScreen();

    await waitFor(() => expect(getSessionToken()).toBeNull());
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("sign-in"));
  });

  it("[AC-008] stays on notes and keeps the session when it is still valid", async () => {
    mockValidSession();
    renderScreen();

    await waitFor(() => expect(api.GET).toHaveBeenCalledWith("/auth/me"));
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(getSessionToken()).not.toBeNull();
  });

  it("[AC-013] choosing to create a new note opens an empty note ready for title and content", async () => {
    mockValidSession();
    const stamp = new Date().toISOString();
    (api.POST as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { id: "n-9001", title: "", content: "", createdAt: stamp, updatedAt: stamp },
      response: { status: 201 },
    });
    renderScreen();

    await waitFor(() => expect(api.GET).toHaveBeenCalledWith("/auth/me"));

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "write a new note" }));

    await waitFor(() => expect(api.POST).toHaveBeenCalledWith("/notes"));
    expect(screen.getByLabelText("title")).toHaveValue("");
    expect(screen.getByText("start writing — it saves itself as you go")).toBeInTheDocument();
  });

  it("[AC-014] the newly created note appears in the notes list once it is saved", async () => {
    mockValidSession();
    const stamp = new Date().toISOString();
    (api.POST as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { id: "n-9002", title: "", content: "", createdAt: stamp, updatedAt: stamp },
      response: { status: 201 },
    });
    renderScreen();

    await waitFor(() => expect(api.GET).toHaveBeenCalledWith("/auth/me"));

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "write a new note" }));
    await waitFor(() => expect(api.POST).toHaveBeenCalledWith("/notes"));

    await user.type(screen.getByLabelText("title"), "grocery list");

    const list = screen.getByRole("list");
    expect(within(list).getByText("grocery list")).toBeInTheDocument();
  });

  it("[AC-013] shows an error and leaves the note list unchanged when creating a note fails", async () => {
    mockValidSession();
    (api.POST as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      error: { message: "boom" },
      response: { status: 500 },
    });
    renderScreen();

    await waitFor(() => expect(api.GET).toHaveBeenCalledWith("/auth/me"));

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "write a new note" }));

    await waitFor(() => expect(api.POST).toHaveBeenCalledWith("/notes"));
    expect(
      await screen.findByText("we couldn’t start a new note just now. please try again."),
    ).toBeInTheDocument();
  });

  it("[AC-036] never prompts to pay, enter billing details, or subscribe", async () => {
    mockValidSession();
    renderScreen();

    await waitFor(() => expect(api.GET).toHaveBeenCalledWith("/auth/me"));

    expect(screen.queryByText(/subscribe|subscription/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/upgrade (to|now)/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/billing (details|information|address)/i)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/payment (method|details|required|information)/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/credit card number|card number|cvv|expiry date/i),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/premium|free trial|go pro\b|pay now/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/card number|cvv|expiry/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /subscribe|upgrade|pay now|add payment method/i }),
    ).not.toBeInTheDocument();
  });
});
