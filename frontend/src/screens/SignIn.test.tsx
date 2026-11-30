import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getSessionToken, clearSessionToken } from "@/lib/api";
import { api } from "@/api/client";
import Screen from "./SignIn";

// The sign-in screen must call the API only through the generated client
// (src/api/client.ts), so the client is mocked here rather than global fetch:
// see src/test-setup.ts for why a raw fetch stub answers every unit test with 503.
vi.mock("@/api/client", () => ({
  api: { POST: vi.fn() },
}));

const mockNavigate = vi.fn();
vi.mock("@/lib/navigate", () => ({
  useNavigate: () => mockNavigate,
}));

function mockLogin(result: { data?: unknown; error?: unknown; response?: { status: number } }) {
  (api.POST as ReturnType<typeof vi.fn>).mockResolvedValueOnce(result);
}

function renderScreen() {
  render(
    <MemoryRouter>
      <Screen />
    </MemoryRouter>,
  );
}

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup();
  const emailField = screen.getByLabelText("email");
  await user.clear(emailField);
  await user.type(emailField, email);
  await user.type(screen.getByLabelText("password"), password);
  await user.click(screen.getByRole("button", { name: "sign in to my notes" }));
}

afterEach(() => {
  clearSessionToken();
  vi.clearAllMocks();
});

describe("Sign in screen", () => {
  it("[AC-005] signs in and takes a visitor with correct credentials to their notes", async () => {
    const token = crypto.randomUUID();
    mockLogin({ data: { token }, response: { status: 200 } });
    renderScreen();

    await fillAndSubmit("rowan.hale@fernmail.co", crypto.randomUUID());

    await waitFor(() => expect(getSessionToken()).toBe(token));
    expect(api.POST).toHaveBeenCalledWith("/auth/login", {
      body: { email: "rowan.hale@fernmail.co", password: expect.any(String) },
    });

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("notes"), { timeout: 2000 });
  });

  it("[AC-006] shows a generic refusal message for a wrong email or password, naming neither", async () => {
    mockLogin({
      error: { detail: "Wrong email or password." },
      response: { status: 401 },
    });
    renderScreen();

    await fillAndSubmit("rowan.hale@fernmail.co", crypto.randomUUID());

    expect(
      (await screen.findAllByText("we could not match that email and password")).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByText(/email.*incorrect/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/password.*incorrect/i)).not.toBeInTheDocument();
    expect(getSessionToken()).toBeNull();
    expect(mockNavigate).not.toHaveBeenCalledWith("notes");
  });

  it("[AC-006] shows the same generic message when the request itself fails", async () => {
    (api.POST as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error("network down"));
    renderScreen();

    await fillAndSubmit("rowan.hale@fernmail.co", crypto.randomUUID());

    expect(
      (await screen.findAllByText("we could not match that email and password")).length,
    ).toBeGreaterThan(0);
    expect(getSessionToken()).toBeNull();
  });
});
