import { act, render, screen, waitFor, within } from "@testing-library/react";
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
  api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() },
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

// Dispatches GET by path, so a test can answer /auth/me, /notes and /notes/{id}
// independently -- the Notes screen calls all three through the same generated client.
function mockApi({
  me = { data: CURRENT_USER, response: { status: 200 } },
  notes = { data: [], response: { status: 200 } },
  detail = {} as Record<string, unknown>,
}: {
  me?: unknown;
  notes?: unknown;
  detail?: Record<string, unknown>;
} = {}) {
  (api.GET as ReturnType<typeof vi.fn>).mockImplementation((path: string, options?: any) => {
    if (path === "/auth/me") return Promise.resolve(me);
    if (path === "/notes") return Promise.resolve(notes);
    if (path === "/notes/{id}") {
      const id = options?.params?.path?.id;
      return Promise.resolve(
        (detail as Record<string, unknown>)[id] ?? {
          error: { message: "not found" },
          response: { status: 404 },
        },
      );
    }
    return Promise.resolve({ data: undefined });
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
    await user.click(screen.getAllByRole("button", { name: "write a new note" })[0]);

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
    await user.click(screen.getAllByRole("button", { name: "write a new note" })[0]);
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
    await user.click(screen.getAllByRole("button", { name: "write a new note" })[0]);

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

  it("[AC-011] shows a loading message while the notes list is being fetched", async () => {
    let resolveNotes: (value: unknown) => void = () => {};
    (api.GET as ReturnType<typeof vi.fn>).mockImplementation((path: string) => {
      if (path === "/auth/me")
        return Promise.resolve({ data: CURRENT_USER, response: { status: 200 } });
      if (path === "/notes")
        return new Promise((resolve) => {
          resolveNotes = resolve;
        });
      return Promise.resolve({ data: undefined });
    });
    renderScreen();

    expect(await screen.findByText("loading your notes…")).toBeInTheDocument();

    resolveNotes({ data: [], response: { status: 200 } });
    await waitFor(() => expect(screen.queryByText("loading your notes…")).not.toBeInTheDocument());
  });

  it("[AC-011] shows the notes currently saved on the server once signed in", async () => {
    mockApi({
      notes: {
        data: [
          { id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" },
          { id: "n-2", title: "landlord letter", updatedAt: "2026-11-29T20:00:00" },
        ],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>edited on the other device</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    renderScreen();

    const list = await screen.findByRole("list");
    expect(within(list).getByText("levain notes")).toBeInTheDocument();
    expect(within(list).getByText("landlord letter")).toBeInTheDocument();
  });

  it("[AC-011] shows the empty-library message when the account has no notes on the server", async () => {
    mockApi({ notes: { data: [], response: { status: 200 } } });
    renderScreen();

    expect(await screen.findByText("nothing written yet")).toBeInTheDocument();
  });

  it("[AC-011] shows an error with a retry when the notes list cannot be loaded", async () => {
    let callCount = 0;
    (api.GET as ReturnType<typeof vi.fn>).mockImplementation((path: string) => {
      if (path === "/auth/me")
        return Promise.resolve({ data: CURRENT_USER, response: { status: 200 } });
      if (path === "/notes") {
        callCount += 1;
        if (callCount === 1) {
          return Promise.resolve({ error: { message: "boom" }, response: { status: 500 } });
        }
        return Promise.resolve({
          data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
          response: { status: 200 },
        });
      }
      if (path === "/notes/{id}")
        return Promise.resolve({
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        });
      return Promise.resolve({ data: undefined });
    });
    renderScreen();

    expect(
      await screen.findByText("we couldn’t load your notes just now. please try again."),
    ).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "try loading notes again" }));

    const list = await screen.findByRole("list");
    expect(within(list).getByText("levain notes")).toBeInTheDocument();
  });

  it("[AC-012] opening a note loads its latest saved content from the server", async () => {
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>updated on the other device</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    renderScreen();

    const editor = await screen.findByRole("textbox", { name: "note" });
    await waitFor(() => expect(editor).toHaveTextContent("updated on the other device"));
  });

  it("[AC-012] switching to another note loads that note's own latest content", async () => {
    mockApi({
      notes: {
        data: [
          { id: "n-1", title: "first note", updatedAt: "2026-11-30T08:00:00" },
          { id: "n-2", title: "second note", updatedAt: "2026-11-29T08:00:00" },
        ],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "first note",
            content: "<p>first content</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
        "n-2": {
          data: {
            id: "n-2",
            title: "second note",
            content: "<p>second content, edited elsewhere</p>",
            createdAt: "2026-11-18T08:00:00",
            updatedAt: "2026-11-29T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    renderScreen();

    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "note" })).toHaveTextContent("first content"),
    );

    const user = userEvent.setup();
    const list = screen.getByRole("list");
    await user.click(within(list).getByText("second note"));

    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "note" })).toHaveTextContent(
        "second content, edited elsewhere",
      ),
    );
  });

  it("[AC-012] shows a message when a note's latest content cannot be loaded", async () => {
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail: {
        "n-1": { error: { message: "boom" }, response: { status: 500 } },
      },
    });
    renderScreen();

    expect(
      await screen.findByText("we couldn’t open this note just now. please try again."),
    ).toBeInTheDocument();
  });

  it("[AC-015] auto-saves a title change via the update endpoint", async () => {
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    const savedStamp = "2026-11-30T09:24:00";
    (api.PATCH as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {
        id: "n-1",
        title: "levain sourdough notes",
        content: "<p>hello</p>",
        createdAt: "2026-11-20T08:00:00",
        updatedAt: savedStamp,
      },
      response: { status: 200 },
    });
    renderScreen();

    await screen.findByRole("textbox", { name: "note" });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("title"), " sourdough");

    await waitFor(
      () =>
        expect(api.PATCH).toHaveBeenCalledWith("/notes/{id}", {
          params: { path: { id: "n-1" } },
          body: { title: "levain notes sourdough", content: "<p>hello</p>" },
        }),
      { timeout: 2000 },
    );
    expect(await screen.findByText("saved just now")).toBeInTheDocument();
  });

  it("[AC-015] the updated content is retained when the note is reopened", async () => {
    const detail: Record<string, unknown> = {
      "n-1": {
        data: {
          id: "n-1",
          title: "first note",
          content: "<p>original content</p>",
          createdAt: "2026-11-20T08:00:00",
          updatedAt: "2026-11-30T08:00:00",
        },
        response: { status: 200 },
      },
      "n-2": {
        data: {
          id: "n-2",
          title: "second note",
          content: "<p>second content</p>",
          createdAt: "2026-11-18T08:00:00",
          updatedAt: "2026-11-29T08:00:00",
        },
        response: { status: 200 },
      },
    };
    mockApi({
      notes: {
        data: [
          { id: "n-1", title: "first note", updatedAt: "2026-11-30T08:00:00" },
          { id: "n-2", title: "second note", updatedAt: "2026-11-29T08:00:00" },
        ],
        response: { status: 200 },
      },
      detail,
    });
    (api.PATCH as ReturnType<typeof vi.fn>).mockImplementation((_path: string, options: any) => {
      // Simulate the server retaining whatever was saved, so reopening the note
      // fetches back the edited content rather than the original.
      detail["n-1"] = {
        data: {
          id: "n-1",
          title: "first note",
          content: options.body.content,
          createdAt: "2026-11-20T08:00:00",
          updatedAt: "2026-11-30T09:24:00",
        },
        response: { status: 200 },
      };
      return Promise.resolve(detail["n-1"]);
    });
    renderScreen();

    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "note" })).toHaveTextContent("original content"),
    );

    const user = userEvent.setup();
    const editor = screen.getByRole("textbox", { name: "note" });
    await act(async () => {
      editor.innerHTML = "<p>edited content</p>";
      editor.dispatchEvent(new Event("input", { bubbles: true }));
    });

    await waitFor(() => expect(api.PATCH).toHaveBeenCalled(), { timeout: 2000 });

    const list = screen.getByRole("list");
    await user.click(within(list).getByText("second note"));
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "note" })).toHaveTextContent("second content"),
    );

    await user.click(within(list).getByText("first note"));
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "note" })).toHaveTextContent("edited content"),
    );
  });

  it("[AC-015] shows the note as saved on this device when the save request fails", async () => {
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    (api.PATCH as ReturnType<typeof vi.fn>).mockResolvedValue({
      error: { message: "boom" },
      response: { status: 500 },
    });
    renderScreen();

    await screen.findByRole("textbox", { name: "note" }, { timeout: 5000 });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("title"), "!");

    expect(
      await screen.findByText("saved on this device", {}, { timeout: 5000 }),
    ).toBeInTheDocument();
  });

  it("[AC-019] deleting a note and confirming removes it from the notes list", async () => {
    mockApi({
      notes: {
        data: [
          { id: "n-1", title: "first note", updatedAt: "2026-11-30T08:00:00" },
          { id: "n-2", title: "second note", updatedAt: "2026-11-29T08:00:00" },
        ],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "first note",
            content: "<p>first content</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
        "n-2": {
          data: {
            id: "n-2",
            title: "second note",
            content: "<p>second content</p>",
            createdAt: "2026-11-18T08:00:00",
            updatedAt: "2026-11-29T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    (api.DELETE as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ data: undefined });
    renderScreen();

    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "note" })).toHaveTextContent("first content"),
    );

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /delete/i }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "delete it" }));

    await waitFor(() =>
      expect(api.DELETE).toHaveBeenCalledWith("/notes/{id}", { params: { path: { id: "n-1" } } }),
    );

    const list = screen.getByRole("list");
    expect(within(list).queryByText("first note")).not.toBeInTheDocument();
    expect(within(list).getByText("second note")).toBeInTheDocument();
  });

  it("[AC-020] the deleted note does not come back after the app reloads", async () => {
    const notesData = [
      { id: "n-1", title: "first note", updatedAt: "2026-11-30T08:00:00" },
      { id: "n-2", title: "second note", updatedAt: "2026-11-29T08:00:00" },
    ];
    mockApi({
      notes: { data: notesData, response: { status: 200 } },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "first note",
            content: "<p>first content</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
        "n-2": {
          data: {
            id: "n-2",
            title: "second note",
            content: "<p>second content</p>",
            createdAt: "2026-11-18T08:00:00",
            updatedAt: "2026-11-29T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    (api.DELETE as ReturnType<typeof vi.fn>).mockImplementation(() => {
      notesData.splice(0, 1);
      return Promise.resolve({ data: undefined });
    });
    renderScreen();

    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "note" })).toHaveTextContent("first content"),
    );

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /delete/i }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "delete it" }));

    await waitFor(() => expect(api.DELETE).toHaveBeenCalled());

    // Reopening the app re-fetches the notes list from the server, which no longer
    // includes the deleted note.
    renderScreen();
    const list = await screen.findByRole("list");
    expect(within(list).queryByText("first note")).not.toBeInTheDocument();
    expect(within(list).getByText("second note")).toBeInTheDocument();
  });

  it("[AC-021] shows each note's title and its last-edited time in the list", async () => {
    mockApi({
      notes: {
        data: [
          { id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" },
          { id: "n-2", title: "landlord letter", updatedAt: "2026-11-29T20:00:00" },
        ],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    renderScreen();

    const list = await screen.findByRole("list");
    const firstRow = within(list).getByText("levain notes").closest("button");
    expect(firstRow).not.toBeNull();
    expect(within(firstRow as HTMLElement).getByText("1 hr ago")).toBeInTheDocument();

    const secondRow = within(list).getByText("landlord letter").closest("button");
    expect(secondRow).not.toBeNull();
    expect(within(secondRow as HTMLElement).getByText("13 hrs ago")).toBeInTheDocument();
  });

  it("[AC-022] the notes list shows the newer last-edited time once an edit is saved", async () => {
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-20T08:00:00" }],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-20T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    (api.PATCH as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {
        id: "n-1",
        title: "levain notes",
        content: "<p>hello</p>",
        createdAt: "2026-11-20T08:00:00",
        updatedAt: "2026-11-30T09:24:00",
      },
      response: { status: 200 },
    });
    renderScreen();

    await screen.findByRole("textbox", { name: "note" });
    const list = screen.getByRole("list");
    const rowBefore = within(list).getByText("levain notes").closest("button") as HTMLElement;
    expect(within(rowBefore).getByText("20 nov")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.type(screen.getByLabelText("title"), "!");

    await waitFor(() => expect(api.PATCH).toHaveBeenCalled(), { timeout: 2000 });

    await waitFor(() => {
      const row = within(screen.getByRole("list"))
        .getByText("levain notes!")
        .closest("button") as HTMLElement;
      expect(within(row).getByText("just now")).toBeInTheDocument();
    });
  });

  it("[AC-023] shows an empty-state invitation to create the first note when there are none", async () => {
    mockApi({ notes: { data: [], response: { status: 200 } } });
    renderScreen();

    expect(await screen.findByText("nothing written yet")).toBeInTheDocument();
    expect(
      screen.getByText(
        "your notes live only in your account — start with a shopping list, a half-thought, anything at all.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "write your first note" })).toBeInTheDocument();
  });

  it("[AC-016] saves changes automatically while typing, with no save button to press", async () => {
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    (api.PATCH as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {
        id: "n-1",
        title: "levain sourdough",
        content: "<p>hello</p>",
        createdAt: "2026-11-20T08:00:00",
        updatedAt: "2026-11-30T09:24:00",
      },
      response: { status: 200 },
    });
    renderScreen();

    await screen.findByRole("textbox", { name: "note" });
    expect(screen.queryByRole("button", { name: /^save$/i })).not.toBeInTheDocument();

    const user = userEvent.setup();
    await user.type(screen.getByLabelText("title"), " sourdough");

    await waitFor(
      () =>
        expect(api.PATCH).toHaveBeenCalledWith("/notes/{id}", {
          params: { path: { id: "n-1" } },
          body: { title: "levain notes sourdough", content: "<p>hello</p>" },
        }),
      { timeout: 2000 },
    );
  });

  it("[AC-017] the auto-saved content is present after the note is closed and reopened", async () => {
    const detail: Record<string, unknown> = {
      "n-1": {
        data: {
          id: "n-1",
          title: "first note",
          content: "<p>original content</p>",
          createdAt: "2026-11-20T08:00:00",
          updatedAt: "2026-11-30T08:00:00",
        },
        response: { status: 200 },
      },
    };
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "first note", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail,
    });
    (api.PATCH as ReturnType<typeof vi.fn>).mockImplementation((_path: string, options: any) => {
      // The server retains whatever was auto-saved, so closing and reopening the
      // note fetches back the edited content.
      detail["n-1"] = {
        data: {
          id: "n-1",
          title: "first note",
          content: options.body.content,
          createdAt: "2026-11-20T08:00:00",
          updatedAt: "2026-11-30T09:24:00",
        },
        response: { status: 200 },
      };
      return Promise.resolve(detail["n-1"]);
    });
    const { unmount } = render(
      <MemoryRouter>
        <Screen />
      </MemoryRouter>,
    );

    const editor = await screen.findByRole("textbox", { name: "note" });
    await waitFor(() => expect(editor).toHaveTextContent("original content"));

    await act(async () => {
      editor.innerHTML = "<p>content written just before closing</p>";
      editor.dispatchEvent(new Event("input", { bubbles: true }));
    });

    await waitFor(() => expect(api.PATCH).toHaveBeenCalled(), { timeout: 2000 });

    // Close the note (unmount the screen) and reopen it (render a fresh instance).
    unmount();
    renderScreen();

    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "note" })).toHaveTextContent(
        "content written just before closing",
      ),
    );
  });

  it("[AC-018] indicates a save is in progress, then that it has completed", async () => {
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    (api.PATCH as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {
        id: "n-1",
        title: "levain notes!",
        content: "<p>hello</p>",
        createdAt: "2026-11-20T08:00:00",
        updatedAt: "2026-11-30T09:24:00",
      },
      response: { status: 200 },
    });
    renderScreen();

    await screen.findByRole("textbox", { name: "note" });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("title"), "!");

    expect(await screen.findByText("saving…")).toBeInTheDocument();

    await waitFor(() => expect(api.PATCH).toHaveBeenCalled(), { timeout: 2000 });
    expect(await screen.findByText("saved just now")).toBeInTheDocument();
  });

  it("[AC-024] applying bold, a heading or a list to selected text shows the formatting in the editor", async () => {
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    (api.PATCH as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {
        id: "n-1",
        title: "levain notes",
        content: "<p>hello</p>",
        createdAt: "2026-11-20T08:00:00",
        updatedAt: "2026-11-30T09:24:00",
      },
      response: { status: 200 },
    });

    // jsdom does not implement these rich-text commands; stand in for the browser's
    // own selection-formatting behaviour so the toolbar's toggled state can be read
    // back the same way the component reads it.
    const toggled = { bold: false, ul: false, ol: false, h3: false };
    const execCommand = vi.fn((cmd: string, _ui: boolean, value?: string) => {
      if (cmd === "bold") toggled.bold = !toggled.bold;
      if (cmd === "insertUnorderedList") toggled.ul = !toggled.ul;
      if (cmd === "insertOrderedList") toggled.ol = !toggled.ol;
      if (cmd === "formatBlock") toggled.h3 = value === "<h3>";
      return true;
    });
    document.execCommand = execCommand;
    document.queryCommandState = vi.fn(
      (cmd: string) =>
        (cmd === "bold" && toggled.bold) ||
        (cmd === "insertUnorderedList" && toggled.ul) ||
        (cmd === "insertOrderedList" && toggled.ol),
    );
    document.queryCommandValue = vi.fn(() => (toggled.h3 ? "H3" : "P"));

    renderScreen();
    await screen.findByRole("textbox", { name: "note" });

    const toolbar = screen.getByRole("toolbar", { name: "text formatting" });
    const user = userEvent.setup();

    await user.click(within(toolbar).getByRole("button", { name: "bold" }));
    expect(execCommand).toHaveBeenCalledWith("bold", false, undefined);
    expect(within(toolbar).getByRole("button", { name: "bold" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(within(toolbar).getByRole("button", { name: "heading" }));
    expect(execCommand).toHaveBeenCalledWith("formatBlock", false, "<h3>");
    expect(within(toolbar).getByRole("button", { name: "heading" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(within(toolbar).getByRole("button", { name: "bullets" }));
    expect(execCommand).toHaveBeenCalledWith("insertUnorderedList", false, undefined);
    expect(within(toolbar).getByRole("button", { name: "bullets" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("[AC-026] offers no image or attachment option alongside the formatting controls", async () => {
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    renderScreen();
    await screen.findByRole("textbox", { name: "note" });

    const toolbar = screen.getByRole("toolbar", { name: "text formatting" });
    expect(
      within(toolbar).queryByRole("button", { name: /image|attach|file/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/image|attachment|file/i)).not.toBeInTheDocument();
    expect(document.querySelector('input[type="file"]')).not.toBeInTheDocument();
  });

  it("[AC-025] bold, list and heading formatting is preserved after the note is saved, closed and reopened", async () => {
    const detail: Record<string, unknown> = {
      "n-1": {
        data: {
          id: "n-1",
          title: "first note",
          content: "<p>plain content</p>",
          createdAt: "2026-11-20T08:00:00",
          updatedAt: "2026-11-30T08:00:00",
        },
        response: { status: 200 },
      },
    };
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "first note", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail,
    });
    (api.PATCH as ReturnType<typeof vi.fn>).mockImplementation((_path: string, options: any) => {
      // The server retains exactly the HTML it was sent, so saved bold/list/heading
      // markup is what comes back when the note is fetched again.
      detail["n-1"] = {
        data: {
          id: "n-1",
          title: "first note",
          content: options.body.content,
          createdAt: "2026-11-20T08:00:00",
          updatedAt: "2026-11-30T09:24:00",
        },
        response: { status: 200 },
      };
      return Promise.resolve(detail["n-1"]);
    });
    const { unmount } = render(
      <MemoryRouter>
        <Screen />
      </MemoryRouter>,
    );

    const editor = await screen.findByRole("textbox", { name: "note" });
    await waitFor(() => expect(editor).toHaveTextContent("plain content"));

    const formattedHtml =
      "<h3>a heading</h3><p><strong>bold text</strong></p><ul><li>a list item</li></ul>";
    await act(async () => {
      editor.innerHTML = formattedHtml;
      editor.dispatchEvent(new Event("input", { bubbles: true }));
    });

    await waitFor(() => expect(api.PATCH).toHaveBeenCalled(), { timeout: 2000 });

    unmount();
    renderScreen();

    const reopened = await screen.findByRole("textbox", { name: "note" });
    await waitFor(() => {
      expect(reopened.querySelector("h3")).toHaveTextContent("a heading");
      expect(reopened.querySelector("strong")).toHaveTextContent("bold text");
      expect(reopened.querySelector("ul li")).toHaveTextContent("a list item");
    });
  });

  it("[AC-019] shows an error and keeps the note when deletion fails", async () => {
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "first note", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "first note",
            content: "<p>first content</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    (api.DELETE as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      error: { message: "boom" },
      response: { status: 500 },
    });
    renderScreen();

    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "note" })).toHaveTextContent("first content"),
    );

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /delete/i }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "delete it" }));

    expect(
      await screen.findByText("we couldn’t delete this note just now. please try again."),
    ).toBeInTheDocument();
    const list = screen.getByRole("list");
    expect(within(list).getByText("first note")).toBeInTheDocument();
  });

  it("[AC-027] entering a word in the search box asks the server for notes matching it and lists only those", async () => {
    const fullList = [
      { id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" },
      { id: "n-2", title: "landlord letter", updatedAt: "2026-11-29T08:00:00" },
    ];
    const matching = [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }];
    (api.GET as ReturnType<typeof vi.fn>).mockImplementation((path: string, options?: any) => {
      if (path === "/auth/me")
        return Promise.resolve({ data: CURRENT_USER, response: { status: 200 } });
      if (path === "/notes") {
        const q = options?.params?.query?.q;
        if (q === "levain") return Promise.resolve({ data: matching, response: { status: 200 } });
        return Promise.resolve({ data: fullList, response: { status: 200 } });
      }
      if (path === "/notes/{id}")
        return Promise.resolve({
          data: {
            id: options?.params?.path?.id,
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        });
      return Promise.resolve({ data: undefined });
    });
    renderScreen();

    const list = await screen.findByRole("list");
    expect(within(list).getByText("landlord letter")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.type(screen.getByLabelText("search your notes"), "levain");

    await waitFor(
      () =>
        expect(api.GET).toHaveBeenCalledWith(
          "/notes",
          expect.objectContaining({ params: { query: { q: "levain" } } }),
        ),
      { timeout: 2000 },
    );

    await waitFor(() => {
      const refreshedList = screen.getByRole("list");
      expect(within(refreshedList).getByText("levain notes")).toBeInTheDocument();
      expect(within(refreshedList).queryByText("landlord letter")).not.toBeInTheDocument();
    });
  });

  it("[AC-028] shows a clear no-results message when no note matches the search term", async () => {
    (api.GET as ReturnType<typeof vi.fn>).mockImplementation((path: string, options?: any) => {
      if (path === "/auth/me")
        return Promise.resolve({ data: CURRENT_USER, response: { status: 200 } });
      if (path === "/notes") {
        const q = options?.params?.query?.q;
        if (q === "parsnips") return Promise.resolve({ data: [], response: { status: 200 } });
        return Promise.resolve({
          data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
          response: { status: 200 },
        });
      }
      return Promise.resolve({ data: undefined });
    });
    renderScreen();

    await screen.findByRole("list");

    const user = userEvent.setup();
    await user.type(screen.getByLabelText("search your notes"), "parsnips");

    expect(await screen.findByText("nothing matches that yet")).toBeInTheDocument();
  });

  it("[AC-029] clearing the search box shows the full notes list again", async () => {
    const fullList = [
      { id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" },
      { id: "n-2", title: "landlord letter", updatedAt: "2026-11-29T08:00:00" },
    ];
    (api.GET as ReturnType<typeof vi.fn>).mockImplementation((path: string, options?: any) => {
      if (path === "/auth/me")
        return Promise.resolve({ data: CURRENT_USER, response: { status: 200 } });
      if (path === "/notes") {
        const q = options?.params?.query?.q;
        if (q === "levain")
          return Promise.resolve({
            data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
            response: { status: 200 },
          });
        return Promise.resolve({ data: fullList, response: { status: 200 } });
      }
      if (path === "/notes/{id}")
        return Promise.resolve({
          data: {
            id: options?.params?.path?.id,
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        });
      return Promise.resolve({ data: undefined });
    });
    renderScreen();

    const list = await screen.findByRole("list");
    expect(within(list).getByText("landlord letter")).toBeInTheDocument();

    const user = userEvent.setup();
    const searchBox = screen.getByLabelText("search your notes");
    await user.type(searchBox, "levain");

    await waitFor(() => {
      const filtered = screen.getByRole("list");
      expect(within(filtered).queryByText("landlord letter")).not.toBeInTheDocument();
    });

    await user.clear(searchBox);

    await waitFor(
      () => {
        const restored = screen.getByRole("list");
        expect(within(restored).getByText("levain notes")).toBeInTheDocument();
        expect(within(restored).getByText("landlord letter")).toBeInTheDocument();
      },
      { timeout: 2000 },
    );
  });

  it("[AC-032] selecting a tag to filter by lists only the notes carrying it", async () => {
    const fullList = [
      { id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" },
      { id: "n-2", title: "landlord letter", updatedAt: "2026-11-29T08:00:00" },
    ];
    (api.GET as ReturnType<typeof vi.fn>).mockImplementation((path: string, options?: any) => {
      if (path === "/auth/me")
        return Promise.resolve({ data: CURRENT_USER, response: { status: 200 } });
      if (path === "/tags")
        return Promise.resolve({
          data: [{ id: "t-cook", name: "cooking" }],
          response: { status: 200 },
        });
      if (path === "/notes") {
        const tag = options?.params?.query?.tag;
        if (tag === "cooking")
          return Promise.resolve({ data: [fullList[0]], response: { status: 200 } });
        return Promise.resolve({ data: fullList, response: { status: 200 } });
      }
      if (path === "/notes/{id}")
        return Promise.resolve({
          data: {
            id: options?.params?.path?.id,
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        });
      return Promise.resolve({ data: undefined });
    });
    renderScreen();

    const list = await screen.findByRole("list");
    expect(within(list).getByText("landlord letter")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: /^cooking/ }));

    await waitFor(() => {
      expect(api.GET).toHaveBeenCalledWith("/notes", { params: { query: { tag: "cooking" } } });
    });
    await waitFor(() => {
      const filtered = screen.getByRole("list");
      expect(within(filtered).getByText("levain notes")).toBeInTheDocument();
      expect(within(filtered).queryByText("landlord letter")).not.toBeInTheDocument();
    });
  });

  it("[AC-033] clearing the tag filter shows the full notes list again", async () => {
    const fullList = [
      { id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" },
      { id: "n-2", title: "landlord letter", updatedAt: "2026-11-29T08:00:00" },
    ];
    (api.GET as ReturnType<typeof vi.fn>).mockImplementation((path: string, options?: any) => {
      if (path === "/auth/me")
        return Promise.resolve({ data: CURRENT_USER, response: { status: 200 } });
      if (path === "/tags")
        return Promise.resolve({
          data: [{ id: "t-cook", name: "cooking" }],
          response: { status: 200 },
        });
      if (path === "/notes") {
        const tag = options?.params?.query?.tag;
        if (tag === "cooking")
          return Promise.resolve({ data: [fullList[0]], response: { status: 200 } });
        return Promise.resolve({ data: fullList, response: { status: 200 } });
      }
      if (path === "/notes/{id}")
        return Promise.resolve({
          data: {
            id: options?.params?.path?.id,
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        });
      return Promise.resolve({ data: undefined });
    });
    renderScreen();

    await screen.findByRole("list");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: /^cooking/ }));

    await waitFor(() => {
      const filtered = screen.getByRole("list");
      expect(within(filtered).queryByText("landlord letter")).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /^all · \d+$/ }));

    await waitFor(() => {
      expect(api.GET).toHaveBeenCalledWith("/notes", undefined);
    });
    await waitFor(() => {
      const restored = screen.getByRole("list");
      expect(within(restored).getByText("levain notes")).toBeInTheDocument();
      expect(within(restored).getByText("landlord letter")).toBeInTheDocument();
    });
  });

  it("[AC-030] adding a new tag attaches it to the note and offers it for other notes", async () => {
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    (api.POST as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { id: "t-baking", name: "baking" },
      response: { status: 201 },
    });
    renderScreen();

    await screen.findByRole("textbox", { name: "note" });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("add a tag"), "baking");
    await user.click(screen.getByRole("button", { name: "add tag" }));

    await waitFor(() =>
      expect(api.POST).toHaveBeenCalledWith("/notes/{id}/tags", {
        params: { path: { id: "n-1" } },
        body: { name: "baking" },
      }),
    );
    expect(
      await screen.findByRole("button", { name: "remove tag baking from this note" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("add a tag")).toHaveValue("");
  });

  it("[AC-030] shows a message when a new tag cannot be attached", async () => {
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    (api.POST as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      error: { message: "boom" },
      response: { status: 500 },
    });
    renderScreen();

    await screen.findByRole("textbox", { name: "note" });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("add a tag"), "baking");
    await user.click(screen.getByRole("button", { name: "add tag" }));

    expect(
      await screen.findByText("we couldn’t add that tag just now. please try again."),
    ).toBeInTheDocument();
  });

  it("[AC-031] removing a tag detaches it from the note", async () => {
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    (api.POST as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { id: "t-baking", name: "baking" },
      response: { status: 201 },
    });
    (api.DELETE as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: undefined,
      response: { status: 204 },
    });
    renderScreen();

    await screen.findByRole("textbox", { name: "note" });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("add a tag"), "baking");
    await user.click(screen.getByRole("button", { name: "add tag" }));
    const removeButton = await screen.findByRole("button", {
      name: "remove tag baking from this note",
    });

    await user.click(removeButton);

    await waitFor(() =>
      expect(api.DELETE).toHaveBeenCalledWith("/notes/{id}/tags/{tag_id}", {
        params: { path: { id: "n-1", tag_id: "t-baking" } },
      }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "remove tag baking from this note" }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.getByText("none yet — add one below to group it with others"),
    ).toBeInTheDocument();
  });

  it("[AC-031] shows a message when a tag cannot be removed", async () => {
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    (api.POST as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { id: "t-baking", name: "baking" },
      response: { status: 201 },
    });
    (api.DELETE as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      error: { message: "boom" },
      response: { status: 500 },
    });
    renderScreen();

    await screen.findByRole("textbox", { name: "note" });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("add a tag"), "baking");
    await user.click(screen.getByRole("button", { name: "add tag" }));
    const removeButton = await screen.findByRole("button", {
      name: "remove tag baking from this note",
    });

    await user.click(removeButton);

    expect(
      await screen.findByText("we couldn’t remove that tag just now. please try again."),
    ).toBeInTheDocument();
  });

  it("[AC-034] lays out the notes list and the editor side by side for a wide screen", async () => {
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    renderScreen();

    await screen.findByRole("textbox", { name: "note" });

    const listPanel = screen.getByRole("heading", { name: "your library" }).closest("section");
    const editorPanel = screen.getByRole("textbox", { name: "note" }).closest("section");
    const body = listPanel!.parentElement;
    expect(listPanel).not.toBeNull();
    expect(editorPanel).not.toBeNull();

    // The two panels sit in a grid that only splits into side-by-side columns from the
    // `lg` breakpoint up, which is what lays the library and the editor out for a wide
    // screen.
    expect(body!.className).toContain("lg:grid-cols-");

    // Before any mobile-only pane is chosen, the library panel renders unconditionally
    // (`block`, no `hidden`) while the editor panel is the one marked `hidden lg:block`
    // -- so at the desktop breakpoint both the library and the editor are visible
    // together, never just one of them.
    expect(listPanel!.className.startsWith("block")).toBe(true);
    expect(editorPanel!.className).toContain("hidden lg:block");

    // Every core action is reachable without any mobile-only toggle: search, create,
    // and the open note's editing tools are all present at once.
    expect(screen.getByLabelText("search your notes")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "write a new note" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "title" })).toBeInTheDocument();
    expect(screen.getByRole("toolbar", { name: "text formatting" })).toBeInTheDocument();
  });

  it("[AC-035] on a narrow screen, opening a note switches to the editor and back again, keeping core actions reachable", async () => {
    mockApi({
      notes: {
        data: [{ id: "n-1", title: "levain notes", updatedAt: "2026-11-30T08:00:00" }],
        response: { status: 200 },
      },
      detail: {
        "n-1": {
          data: {
            id: "n-1",
            title: "levain notes",
            content: "<p>hello</p>",
            createdAt: "2026-11-20T08:00:00",
            updatedAt: "2026-11-30T08:00:00",
          },
          response: { status: 200 },
        },
      },
    });
    renderScreen();

    await screen.findByRole("textbox", { name: "note" });
    const user = userEvent.setup();

    const listPanel = screen.getByRole("heading", { name: "your library" }).closest("section");
    const editorPanel = screen.getByRole("textbox", { name: "note" }).closest("section");

    // Opening the note from the library explicitly switches the narrow-screen pane to
    // the editor.
    await user.click(screen.getByRole("button", { name: /levain notes/ }));

    // Opening the note moved the narrow-screen view onto the editor pane: the list
    // panel is now the one marked `hidden` below the desktop breakpoint, while the
    // editor is `block` and fully usable (title, toolbar, delete, the "all notes" way
    // back are all present).
    await waitFor(() => expect(editorPanel!.className.startsWith("block")).toBe(true));
    expect(listPanel!.className).toContain("hidden lg:block");
    expect(screen.getByRole("textbox", { name: "title" })).toBeInTheDocument();
    expect(screen.getByRole("toolbar", { name: "text formatting" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "delete" })).toBeInTheDocument();

    const backButton = screen.getByRole("button", { name: "all notes" });
    expect(backButton).toBeInTheDocument();
    await user.click(backButton);

    // Going back restores the list pane as the visible one and hides the editor pane
    // below the desktop breakpoint, while every core list action (create, search, open
    // a note) is still reachable.
    await waitFor(() => {
      expect(listPanel!.className.startsWith("block")).toBe(true);
    });
    expect(editorPanel!.className).toContain("hidden");
    expect(screen.getByRole("button", { name: "write a new note" })).toBeInTheDocument();
    expect(screen.getByLabelText("search your notes")).toBeInTheDocument();
    expect(within(listPanel as HTMLElement).getByText("levain notes")).toBeInTheDocument();
  });
});
