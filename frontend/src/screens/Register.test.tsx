import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getSessionToken, clearSessionToken } from "@/lib/api";
import { api } from "@/api/client";
import Screen from "./Register";

// The register screen must call the API only through the generated client
// (src/api/client.ts), so the client is mocked here rather than global fetch:
// see src/test-setup.ts for why a raw fetch stub answers every unit test with 503.
vi.mock("@/api/client", () => ({
  api: { POST: vi.fn() },
}));

function mockRegister(result: { data?: unknown; error?: unknown; response?: { status: number } }) {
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
  await user.type(screen.getByLabelText("email"), email);
  await user.type(screen.getByLabelText("password"), password);
  await user.click(screen.getByRole("button", { name: "Create my account" }));
}

afterEach(() => {
  clearSessionToken();
  vi.clearAllMocks();
});

describe("Register screen", () => {
  it("[AC-001] creates the account and signs the visitor in on a valid submit", async () => {
    const token = crypto.randomUUID();
    mockRegister({ data: { token }, response: { status: 200 } });
    renderScreen();

    await fillAndSubmit("new.visitor@example.com", crypto.randomUUID());

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent("your notebook is ready, new.visitor.");
    });
    expect(getSessionToken()).toBe(token);
    expect(screen.getByRole("button", { name: "Open my notes" })).toBeInTheDocument();
    expect(api.POST).toHaveBeenCalledWith("/auth/register", {
      body: { email: "new.visitor@example.com", password: expect.any(String) },
    });
  });

  it("[AC-002] tells the visitor the email is already in use on a duplicate email", async () => {
    mockRegister({
      error: { detail: { message: "This email address is already registered." } },
      response: { status: 409 },
    });
    renderScreen();

    await fillAndSubmit("taken@example.com", crypto.randomUUID());

    expect(
      await screen.findByText("This email address is already registered."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(getSessionToken()).toBeNull();
  });

  it("[AC-003] shows which field needs correcting for an invalid email format", async () => {
    mockRegister({
      error: { detail: { message: "Enter a valid email address.", field: "email" } },
      response: { status: 422 },
    });
    renderScreen();

    await fillAndSubmit("not-an-email", crypto.randomUUID());

    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByLabelText("email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("password")).not.toHaveAttribute("aria-invalid");
  });

  it("[AC-003] shows which field needs correcting for a password under the minimum", async () => {
    mockRegister({
      error: {
        detail: { message: "Password must be at least 8 characters long.", field: "password" },
      },
      response: { status: 422 },
    });
    renderScreen();

    await fillAndSubmit("new.visitor@example.com", "short1");

    expect(
      await screen.findByText("Password must be at least 8 characters long."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("password")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("email")).not.toHaveAttribute("aria-invalid");
  });

  it("[AC-001] disables the submit button while the request is in flight", async () => {
    let resolveRegister: (value: { data: { token: string } }) => void = () => {};
    (api.POST as ReturnType<typeof vi.fn>).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRegister = resolve;
      }),
    );
    renderScreen();

    const user = userEvent.setup();
    await user.type(screen.getByLabelText("email"), "new.visitor@example.com");
    await user.type(screen.getByLabelText("password"), crypto.randomUUID());
    await user.click(screen.getByRole("button", { name: "Create my account" }));

    expect(await screen.findByRole("button", { name: "Creating your account…" })).toBeDisabled();

    resolveRegister({ data: { token: crypto.randomUUID() } });
    await waitFor(() => expect(screen.getByRole("status")).toBeInTheDocument());
  });

  it("[AC-036] never prompts to pay, enter billing details, or subscribe", () => {
    renderScreen();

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
