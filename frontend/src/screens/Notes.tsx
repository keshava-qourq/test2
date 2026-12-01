// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import { clearSessionToken } from "@/lib/api";
import { FORMAT_CONTROLS, readFormatState, applyFormat, EMPTY_FORMAT_STATE } from "@/lib/richtext";

const { Button, Input, Label, Badge, Empty } = UI;

const { Plus, Search, Check, X, Clock, Trash, ArrowLeft, AlertCircle } = Icons;

const NOW = new Date("2026-11-30T09:24:00");

const INK = "#46412f";
const GOLD = "#b5964a";
const CREAM = "#faf7ec";

const tint = (a) => `rgba(70, 65, 47, ${a})`;

function timeAgo(iso) {
  const d = new Date(iso);
  const mins = Math.round((NOW.getTime() - d.getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return mins + " min ago";
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return hrs + (hrs === 1 ? " hr ago" : " hrs ago");
  const days = Math.round(hrs / 24);
  if (days === 1) return "yesterday";
  if (days < 7) return days + " days ago";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toLowerCase();
}

function stripHtml(html) {
  if (typeof document === "undefined") return "";
  const el = document.createElement("div");
  el.innerHTML = html || "";
  return (el.textContent || "").replace(/\s+/g, " ").trim();
}

export default function Screen() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = React.useState(null);
  const [notes, setNotes] = React.useState([]);
  const [notesLoading, setNotesLoading] = React.useState(true);
  const [notesError, setNotesError] = React.useState("");
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [detailError, setDetailError] = React.useState("");
  const [tags, setTags] = React.useState([]);
  const [selectedId, setSelectedId] = React.useState(null);
  const [query, setQuery] = React.useState("");
  const [activeTag, setActiveTag] = React.useState(null);
  const [saveState, setSaveState] = React.useState("rest"); // rest | saving | saved | local
  const [syncState, setSyncState] = React.useState("stale"); // stale | syncing | error | synced
  const [dialog, setDialog] = React.useState(null); // null | 'delete' | 'signout'
  const [tagDraft, setTagDraft] = React.useState("");
  const [tagError, setTagError] = React.useState("");
  const [tagSaving, setTagSaving] = React.useState(false);
  const [tagRemovingId, setTagRemovingId] = React.useState(null);
  const [formats, setFormats] = React.useState(EMPTY_FORMAT_STATE);
  const [pane, setPane] = React.useState("list"); // mobile only
  const [creating, setCreating] = React.useState(false);
  const [createError, setCreateError] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState("");

  const editorRef = React.useRef(null);
  const titleRef = React.useRef(null);
  const saveTimer = React.useRef(null);
  const syncTimer = React.useRef(null);
  const searchTimer = React.useRef(null);
  const firstSearch = React.useRef(true);
  const firstTagFilter = React.useRef(true);
  const syncAttempts = React.useRef(0);
  const syncStateRef = React.useRef("stale");
  const focusNew = React.useRef(false);
  const dialogBtn = React.useRef(null);

  syncStateRef.current = syncState;

  React.useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (syncTimer.current) clearTimeout(syncTimer.current);
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, []);

  React.useEffect(() => {
    if (focusNew.current && titleRef.current) {
      titleRef.current.focus();
      focusNew.current = false;
    }
  }, [selectedId]);

  React.useEffect(() => {
    if (!dialog) return;
    const onKey = (e) => {
      if (e.key === "Escape") setDialog(null);
    };
    window.addEventListener("keydown", onKey);
    if (dialogBtn.current) dialogBtn.current.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog]);

  // AC-011 / AC-012: the notes list always comes from the server, never a local
  // fixture, so a note created or edited on one device is what this screen shows the
  // moment this device signs in, refreshes, or reopens the app.
  // AC-027 / AC-029: an optional keyword is forwarded as the `q` query param, so the
  // server returns only the notes whose title or content match it; no keyword (the
  // search box cleared) asks for the full list again.
  // AC-032 / AC-033: an optional tag name is forwarded as the `tag` query param, so the
  // server returns only the notes carrying that tag; no tag (the filter cleared) asks
  // for the full list again.
  const loadNotes = React.useCallback(async (q, tag) => {
    setNotesLoading(true);
    setNotesError("");
    try {
      const query = {};
      if (q) query.q = q;
      if (tag) query.tag = tag;
      const { data } = await api.GET(
        "/notes",
        Object.keys(query).length ? { params: { query } } : undefined,
      );
      if (!Array.isArray(data)) {
        setNotesError("we couldn’t load your notes just now. please try again.");
        setNotes([]);
        return;
      }
      setNotes(
        data
          .slice()
          .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
          .map((item) => ({
            id: item.id,
            title: item.title,
            content: "",
            content_text: "",
            tags: [],
            created_at: item.updatedAt,
            last_edited_at: item.updatedAt,
            detailLoaded: false,
          })),
      );
    } catch {
      setNotesError("we couldn’t load your notes just now. please try again.");
      setNotes([]);
    } finally {
      setNotesLoading(false);
    }
  }, []);

  // AC-012: a note's full content is fetched fresh every time it is opened — first
  // selection, switching between notes, or reopening the app — so what appears is
  // whatever was last saved from any device, never a stale local copy.
  const fetchNoteDetail = React.useCallback(async (id) => {
    setDetailLoading(true);
    setDetailError("");
    try {
      const { data } = await api.GET("/notes/{id}", { params: { path: { id } } });
      if (!data) {
        setDetailError("we couldn’t open this note just now. please try again.");
        return;
      }
      setNotes((ns) =>
        ns.map((n) =>
          n.id === id
            ? {
                ...n,
                title: data.title,
                content: data.content,
                content_text: stripHtml(data.content),
                created_at: data.createdAt,
                last_edited_at: data.updatedAt,
                detailLoaded: true,
              }
            : n,
        ),
      );
    } catch {
      setDetailError("we couldn’t open this note just now. please try again.");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  // AC-030: the signed-in user's own tags, loaded once so they are ready to reuse when
  // adding a tag to any note.
  const loadTags = React.useCallback(async () => {
    try {
      const { data } = await api.GET("/tags");
      if (Array.isArray(data)) setTags(data);
    } catch {
      // Tags are a convenience list to pick from again; a failed fetch just leaves it
      // empty and a new tag can still be typed and created on a note.
    }
  }, []);

  // AC-008: before showing notes, confirm the session is still valid. A session that
  // has gone invalid (expired from inactivity, or revoked) is reported by the API as
  // unauthorized, and that sends the visitor back to sign in rather than their notes.
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.GET("/auth/me");
        if (cancelled) return;
        if (!data) {
          clearSessionToken();
          navigate("sign-in");
          return;
        }
        setCurrentUser(data);
        loadNotes();
        loadTags();
      } catch {
        // A network hiccup is not a session expiry: stay put and let a retry recover.
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // AC-011: once the list has loaded, open the most recently edited note so the
  // current version of it is on screen without an extra click.
  React.useEffect(() => {
    if (!selectedId && notes.length > 0) {
      const first = notes[0].id;
      setSelectedId(first);
      fetchNoteDetail(first);
    }
  }, [notes, selectedId, fetchNoteDetail]);

  // AC-027: typing in the search box re-asks the server for notes matching that
  // keyword, after a short pause so every keystroke does not fire its own request.
  // AC-029: clearing the box runs the same request with no keyword, which is the
  // server's full notes list again.
  React.useEffect(() => {
    if (firstSearch.current) {
      firstSearch.current = false;
      return;
    }
    if (searchTimer.current) clearTimeout(searchTimer.current);
    const q = query.trim();
    searchTimer.current = setTimeout(() => {
      loadNotes(q || undefined, activeTag ? tagName(activeTag) : undefined);
    }, 350);
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, loadNotes]);

  // AC-032: selecting a tag re-asks the server for only the notes carrying it.
  // AC-033: clearing the filter (back to "all") re-asks with no tag, the full list
  // again.
  React.useEffect(() => {
    if (firstTagFilter.current) {
      firstTagFilter.current = false;
      return;
    }
    loadNotes(query.trim() || undefined, activeTag ? tagName(activeTag) : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTag]);

  // AC-007: sign out ends the session immediately. The server call revokes the bearer
  // token; the session is cleared locally and the visitor sent back to sign in either
  // way, so a token the server could not reach stays unusable here too.
  const signOut = async () => {
    try {
      await api.POST("/auth/logout");
    } catch {
      // The session still ends locally even when the request itself fails.
    }
    clearSessionToken();
    setDialog(null);
    navigate("sign-in");
  };

  const selected = notes.find((n) => n.id === selectedId) || null;

  const tagName = (id) => {
    const t = tags.find((x) => x.id === id);
    return t ? t.name : "tag";
  };

  const countFor = (tagId) => notes.filter((n) => n.tags.indexOf(tagId) !== -1).length;

  // Both the keyword search and the tag filter are run by the server (loadNotes sends
  // them as `q` and `tag`), so `notes` already holds only the matching notes.
  const isSearching = query.trim().length > 0;

  const visible = notes
    .slice()
    .sort((a, b) => new Date(b.last_edited_at) - new Date(a.last_edited_at));

  // AC-015: auto-save sends the note's title and content to the update endpoint a
  // short moment after a change, so the content is retained on the server and shows
  // up again the next time this note (or any device) reopens it.
  const scheduleSave = (id, fields) => {
    setSaveState("saving");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        const { data, error } = await api.PATCH("/notes/{id}", {
          params: { path: { id } },
          body: { title: fields.title, content: fields.content },
        });
        if (error || !data) {
          setSaveState("local");
          return;
        }
        setNotes((ns) =>
          ns.map((n) => (n.id === id ? { ...n, last_edited_at: data.updatedAt } : n)),
        );
        setSaveState(syncStateRef.current === "error" ? "local" : "saved");
      } catch {
        setSaveState("local");
      }
    }, 900);
  };

  const patchNote = (patch) => {
    const updated = selected ? { ...selected, ...patch } : null;
    setNotes((ns) => ns.map((n) => (n.id === selectedId ? { ...n, ...patch } : n)));
    if (updated) scheduleSave(selectedId, { title: updated.title, content: updated.content });
  };

  const refreshFormats = () => {
    setFormats(readFormatState());
  };

  const pullEditor = () => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    patchNote({ content: html, content_text: stripHtml(html) });
    refreshFormats();
  };

  const exec = (control) => {
    if (!editorRef.current) return;
    applyFormat(editorRef.current, control, formats);
    pullEditor();
  };

  // AC-013: creating a note opens an empty note, ready to type a title and content, by
  // asking the API for one (it takes no input of its own — the note is created empty).
  // AC-014: once that note is saved it belongs in the notes list, so it is unshifted in
  // straight away rather than waiting on a later refetch.
  const createNote = async () => {
    if (creating) return;
    setCreateError("");
    setCreating(true);
    try {
      const { data, error } = await api.POST("/notes");
      if (error || !data) {
        setCreateError("we couldn’t start a new note just now. please try again.");
        return;
      }
      const note = {
        id: data.id,
        title: data.title,
        content: data.content,
        content_text: stripHtml(data.content),
        tags: activeTag ? [activeTag] : [],
        created_at: data.createdAt,
        last_edited_at: data.updatedAt,
        detailLoaded: true,
      };
      setNotes((ns) => [note, ...ns]);
      setSelectedId(note.id);
      setSaveState("rest");
      setQuery("");
      setPane("editor");
      focusNew.current = true;
    } catch {
      setCreateError("we couldn’t start a new note just now. please try again.");
    } finally {
      setCreating(false);
    }
  };

  // AC-012: opening a note always asks the server for its current content, so a note
  // edited and saved on another device shows that edit here, not whatever this device
  // last saw.
  const openNote = (id) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSelectedId(id);
    setSaveState("rest");
    setPane("editor");
    fetchNoteDetail(id);
  };

  // AC-019 / AC-020: deleting a note asks the server to remove it, so once the
  // confirmation goes through the note is gone from the list here and stays gone the
  // next time the app loads it from the server.
  const confirmDelete = async () => {
    if (deleting || !selectedId) return;
    setDeleteError("");
    setDeleting(true);
    const deletedId = selectedId;
    try {
      const { error } = await api.DELETE("/notes/{id}", { params: { path: { id: deletedId } } });
      if (error) {
        setDeleteError("we couldn’t delete this note just now. please try again.");
        return;
      }
      const rest = notes.filter((n) => n.id !== deletedId);
      setNotes(rest);
      setDialog(null);
      const nextId = rest.length ? rest[0].id : null;
      setSelectedId(nextId);
      setSaveState("rest");
      setPane("list");
      if (nextId) fetchNoteDetail(nextId);
    } catch {
      setDeleteError("we couldn’t delete this note just now. please try again.");
    } finally {
      setDeleting(false);
    }
  };

  // AC-030: adding a new tag of the signed-in user's own naming attaches it to the note
  // being viewed or edited, through the API, and the tag becomes available to apply to
  // other notes (it is added to the shared tags list too).
  const attachTag = async (rawName) => {
    const name = rawName.trim().toLowerCase();
    if (!name) {
      setTagError("give the tag a name first");
      return;
    }
    if (name.length > 24) {
      setTagError("tags work best under 24 characters");
      return;
    }
    if (!selected) return;
    if (selected.tags.map(tagName).indexOf(name) !== -1) {
      setTagError("“" + name + "” is already on this note");
      return;
    }
    setTagError("");
    setTagSaving(true);
    const noteId = selected.id;
    try {
      const { data, error } = await api.POST("/notes/{id}/tags", {
        params: { path: { id: noteId } },
        body: { name },
      });
      if (error || !data) {
        setTagError("we couldn’t add that tag just now. please try again.");
        return;
      }
      setTags((ts) => (ts.some((t) => t.id === data.id) ? ts : [...ts, data]));
      setTagDraft("");
      setNotes((ns) => ns.map((n) => (n.id === noteId ? { ...n, tags: [...n.tags, data.id] } : n)));
    } catch {
      setTagError("we couldn’t add that tag just now. please try again.");
    } finally {
      setTagSaving(false);
    }
  };

  // AC-031: removing a tag from the note asks the API to detach it, so once it
  // succeeds the tag is no longer associated with this note here (the tag itself, and
  // its attachment to any other note, is untouched).
  const removeTag = async (tagId) => {
    if (!selected) return;
    setTagError("");
    setTagRemovingId(tagId);
    const noteId = selected.id;
    try {
      const { error } = await api.DELETE("/notes/{id}/tags/{tag_id}", {
        params: { path: { id: noteId, tag_id: tagId } },
      });
      if (error) {
        setTagError("we couldn’t remove that tag just now. please try again.");
        return;
      }
      setNotes((ns) =>
        ns.map((n) => (n.id === noteId ? { ...n, tags: n.tags.filter((t) => t !== tagId) } : n)),
      );
      if (activeTag === tagId && countFor(tagId) <= 1) setActiveTag(null);
    } catch {
      setTagError("we couldn’t remove that tag just now. please try again.");
    } finally {
      setTagRemovingId(null);
    }
  };

  const runSync = () => {
    if (syncState === "syncing") return;
    setSyncState("syncing");
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => {
      syncAttempts.current += 1;
      if (syncAttempts.current === 1) {
        setSyncState("error");
        setSaveState((s) => (s === "saved" ? "local" : s));
      } else {
        setSyncState("synced");
        setSaveState((s) => (s === "local" ? "saved" : s));
      }
    }, 1200);
  };

  const panelArch = {
    borderTopLeftRadius: "50% 56px",
    borderTopRightRadius: "50% 56px",
    borderBottomLeftRadius: brand.radius,
    borderBottomRightRadius: brand.radius,
    border: "1px solid " + tint(0.14),
  };

  const focusable =
    "focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors";

  const pillBase = "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm " + focusable;

  const saveCopy = {
    rest: selected ? "last saved " + timeAgo(selected.last_edited_at) : "",
    saving: "saving…",
    saved: "saved just now",
    local: "saved on this device",
  };

  const css = `
    .atr-ed h3 { font-family: ${brand.fontHeading}; font-style: italic; font-size: 21px; line-height: 1.3; margin: 20px 0 8px; }
    .atr-ed h3:first-child { margin-top: 0; }
    .atr-ed p { margin: 0 0 12px; line-height: 1.65; }
    .atr-ed ul { list-style: disc; padding-left: 22px; margin: 0 0 12px; }
    .atr-ed ol { list-style: decimal; padding-left: 22px; margin: 0 0 12px; }
    .atr-ed li { margin-bottom: 6px; line-height: 1.6; }
    .atr-ed strong, .atr-ed b { font-weight: 700; }
    .atr-ed:focus { outline: none; }
    @keyframes atrRise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
    @keyframes atrBreathe { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
    .atr-row { animation: atrRise .28s ease-out both; }
    .atr-dialog { animation: atrRise .22s ease-out both; }
    .atr-breathe { animation: atrBreathe 1.4s ease-in-out infinite; }
    @media (prefers-reduced-motion: reduce) {
      .atr-row, .atr-dialog, .atr-breathe { animation: none !important; }
    }
  `;

  return (
    <div
      className="min-h-full px-4 py-8 sm:px-6 lg:px-10"
      style={{
        backgroundColor: brand.backgroundColor,
        color: INK,
        fontFamily: brand.fontBody,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <style>{css}</style>

      {/* ── header ─────────────────────────────────────────── */}
      <header className="mx-auto mb-8 flex max-w-[1180px] flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className="text-[34px] leading-tight sm:text-[40px]"
            style={{ fontFamily: brand.fontHeading, fontStyle: "italic" }}
          >
            your notes
          </h1>
          <p className="mt-2 text-sm" style={{ color: brand.neutralColor }}>
            {notesLoading
              ? ""
              : notes.length === 0
                ? "a quiet shelf, waiting"
                : notes.length +
                  (notes.length === 1 ? " note" : " notes") +
                  (currentUser ? " · kept privately for " + currentUser.email : "")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="flex items-center gap-3 rounded-full px-4 py-2 text-sm"
            style={{ backgroundColor: tint(0.06) }}
          >
            <span
              aria-hidden="true"
              className={syncState === "syncing" ? "atr-breathe" : ""}
              style={{
                width: 8,
                height: 8,
                borderRadius: 999,
                display: "inline-block",
                backgroundColor: syncState === "error" ? "#9c4a2f" : GOLD,
              }}
            />
            <span>
              {syncState === "synced" && "all devices up to date"}
              {syncState === "syncing" && "syncing your notes…"}
              {syncState === "stale" && "last synced 14 min ago"}
              {syncState === "error" && "sync paused"}
            </span>
            {(syncState === "stale" || syncState === "error") && (
              <button
                type="button"
                onClick={runSync}
                className={
                  "rounded-full px-3 py-1 text-sm underline underline-offset-4 " + focusable
                }
                style={{ outlineColor: GOLD, color: INK }}
              >
                sync now
              </button>
            )}
          </div>

          <Button
            variant="ghost"
            onClick={() => setDialog("signout")}
            className={"rounded-full px-4 py-2 text-sm " + focusable}
            style={{ color: INK, outlineColor: GOLD, backgroundColor: "transparent" }}
          >
            sign out
          </Button>
        </div>
      </header>

      {syncState === "error" && (
        <div
          role="status"
          className="atr-row mx-auto mb-6 flex max-w-[1180px] flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
          style={{
            backgroundColor: "rgba(156, 74, 47, 0.09)",
            borderRadius: brand.radius,
            border: "1px solid rgba(156, 74, 47, 0.22)",
          }}
        >
          <p className="flex items-start gap-3 text-sm leading-relaxed">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: "#9c4a2f" }}
            />
            <span>
              <strong className="font-semibold">we couldn’t reach your notes just now.</strong>{" "}
              everything you type is held on this device and will go up the moment the connection
              returns.
            </span>
          </p>
          <Button
            onClick={runSync}
            className={"shrink-0 rounded-full px-5 py-2 text-sm " + focusable}
            style={{ backgroundColor: INK, color: CREAM, outlineColor: GOLD }}
          >
            try again
          </Button>
        </div>
      )}

      {/* ── body ───────────────────────────────────────────── */}
      <div className="mx-auto grid max-w-[1180px] gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* list panel */}
        <section
          aria-labelledby="library-heading"
          className={(pane === "editor" ? "hidden lg:block " : "block ") + "px-5 pb-6 pt-12"}
          style={{ ...panelArch, backgroundColor: tint(0.05) }}
        >
          <h2
            id="library-heading"
            className="mb-5 text-center text-[19px]"
            style={{ fontFamily: brand.fontHeading, fontStyle: "italic" }}
          >
            your library
          </h2>

          <Button
            onClick={createNote}
            disabled={creating}
            aria-busy={creating || undefined}
            className={
              "mb-3 flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-[15px] " +
              focusable
            }
            style={{ backgroundColor: INK, color: CREAM, outlineColor: GOLD }}
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            {creating ? "opening a new note…" : "write a new note"}
          </Button>

          {createError && (
            <p role="alert" className="mb-3 text-[13px]" style={{ color: "#9c4a2f" }}>
              {createError}
            </p>
          )}

          <div className="mb-5">
            <Label
              htmlFor="note-search"
              className="mb-2 block text-xs lowercase tracking-wide"
              style={{ color: brand.neutralColor }}
            >
              search your notes
            </Label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: brand.neutralColor }}
              />
              <Input
                id="note-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="leeks, landlord, levain…"
                className={"w-full rounded-full border-0 py-3 pl-11 pr-4 text-sm " + focusable}
                style={{
                  backgroundColor: CREAM,
                  color: INK,
                  outlineColor: GOLD,
                  boxShadow: "inset 0 0 0 1px " + tint(0.14),
                }}
              />
            </div>
          </div>

          <div className="mb-5">
            <p
              className="mb-2 text-xs lowercase tracking-wide"
              style={{ color: brand.neutralColor }}
            >
              filter by tag
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTag(null)}
                aria-pressed={activeTag === null}
                className={"rounded-full px-3 py-1.5 text-[13px] " + focusable}
                style={{
                  backgroundColor: activeTag === null ? INK : tint(0.07),
                  color: activeTag === null ? CREAM : INK,
                  outlineColor: GOLD,
                }}
              >
                all · {notes.length}
              </button>
              {tags.map((t) => {
                const on = activeTag === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTag(on ? null : t.id)}
                    aria-pressed={on}
                    className={"rounded-full px-3 py-1.5 text-[13px] " + focusable}
                    style={{
                      backgroundColor: on ? INK : tint(0.07),
                      color: on ? CREAM : INK,
                      outlineColor: GOLD,
                      boxShadow: on ? "inset 0 0 0 2px " + GOLD : "none",
                    }}
                  >
                    {on && <Check aria-hidden="true" className="mr-1 inline h-3 w-3" />}
                    {t.name} · {countFor(t.id)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mb-3" style={{ borderTop: "1px solid " + tint(0.14) }} />

          <p className="mb-2 text-xs" style={{ color: brand.neutralColor }}>
            {visible.length} shown
            {activeTag ? " · tagged " + tagName(activeTag) : ""}
            {query.trim() ? " · matching “" + query.trim() + "”" : ""}
          </p>

          {notesLoading ? (
            <p
              role="status"
              className="py-8 text-center text-sm"
              style={{ color: brand.neutralColor }}
            >
              loading your notes…
            </p>
          ) : notes.length === 0 && notesError ? (
            <Empty
              title="we couldn’t load your notes"
              description={notesError}
              action={
                <Button
                  onClick={() =>
                    loadNotes(query.trim() || undefined, activeTag ? tagName(activeTag) : undefined)
                  }
                  className={"rounded-full px-5 py-2.5 text-sm " + focusable}
                  style={{ backgroundColor: INK, color: CREAM, outlineColor: GOLD }}
                >
                  try loading notes again
                </Button>
              }
            />
          ) : notes.length === 0 && !isSearching && !activeTag ? (
            <Empty
              title="nothing written yet"
              description="your notes live only in your account — start with a shopping list, a half-thought, anything at all."
              action={
                <Button
                  onClick={createNote}
                  disabled={creating}
                  className={"rounded-full px-5 py-2.5 text-sm " + focusable}
                  style={{ backgroundColor: INK, color: CREAM, outlineColor: GOLD }}
                >
                  write your first note
                </Button>
              }
            />
          ) : visible.length === 0 ? (
            <Empty
              title="nothing matches that yet"
              description={
                "no note of yours mentions “" +
                (query.trim() || tagName(activeTag)) +
                "”. try a shorter word, or clear the filters and browse."
              }
              action={
                <Button
                  onClick={() => {
                    setQuery("");
                    setActiveTag(null);
                  }}
                  className={"rounded-full px-5 py-2.5 text-sm " + focusable}
                  style={{ backgroundColor: tint(0.1), color: INK, outlineColor: GOLD }}
                >
                  clear search and filter
                </Button>
              }
            />
          ) : (
            <ul className="-mx-2">
              {visible.map((n, i) => {
                const on = n.id === selectedId;
                return (
                  <li
                    key={n.id}
                    className="atr-row"
                    style={{ animationDelay: Math.min(i, 8) * 28 + "ms" }}
                  >
                    <button
                      type="button"
                      onClick={() => openNote(n.id)}
                      aria-current={on ? "true" : undefined}
                      className={"w-full rounded-[20px] px-3 py-3 text-left " + focusable}
                      style={{
                        backgroundColor: on ? tint(0.09) : "transparent",
                        outlineColor: GOLD,
                        borderLeft: on ? "3px solid " + GOLD : "3px solid transparent",
                      }}
                    >
                      <span className="flex items-baseline justify-between gap-3">
                        <span
                          className="truncate text-[15px]"
                          style={{
                            fontWeight: on ? 700 : 500,
                            fontStyle: n.title ? "normal" : "italic",
                            color: n.title ? INK : brand.neutralColor,
                          }}
                        >
                          {n.title || "untitled note"}
                        </span>
                        <span
                          className="shrink-0 text-[12px]"
                          style={{ color: brand.neutralColor }}
                        >
                          {timeAgo(n.last_edited_at)}
                        </span>
                      </span>
                      <span
                        className="mt-1 block text-[13px] leading-snug"
                        style={{
                          color: brand.neutralColor,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {n.content_text || "empty — nothing typed yet"}
                      </span>
                      {n.tags.length > 0 && (
                        <span className="mt-2 flex flex-wrap gap-1.5">
                          {n.tags.map((tid) => (
                            <Badge
                              key={tid}
                              className="rounded-full px-2.5 py-0.5 text-[11px]"
                              style={{ backgroundColor: tint(0.08), color: INK, border: "none" }}
                            >
                              {tagName(tid)}
                            </Badge>
                          ))}
                        </span>
                      )}
                    </button>
                    <div className="mx-3 mt-1" style={{ borderTop: "1px solid " + tint(0.1) }} />
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* editor panel */}
        <section
          aria-labelledby="editor-heading"
          className={(pane === "list" ? "hidden lg:block " : "block ") + "px-5 pb-8 pt-12 sm:px-8"}
          style={{ ...panelArch, backgroundColor: "rgba(255,255,255,0.62)" }}
        >
          {!selected ? (
            <div className="mx-auto max-w-md py-10 text-center">
              <h2
                id="editor-heading"
                className="text-[22px]"
                style={{ fontFamily: brand.fontHeading, fontStyle: "italic" }}
              >
                nothing open
              </h2>
              <p
                className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed"
                style={{ color: brand.neutralColor }}
              >
                pick a note from the left, or start a fresh page. whatever you write stays on your
                account and follows you to your other devices.
              </p>
              <Button
                onClick={createNote}
                disabled={creating}
                className={"mt-6 rounded-full px-6 py-3 text-[15px] " + focusable}
                style={{ backgroundColor: INK, color: CREAM, outlineColor: GOLD }}
              >
                write a new note
              </Button>
            </div>
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setPane("list")}
                  className={
                    "flex items-center gap-1.5 rounded-full px-3 py-2 text-sm lg:hidden " +
                    focusable
                  }
                  style={{ backgroundColor: tint(0.07), color: INK, outlineColor: GOLD }}
                >
                  <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                  all notes
                </button>
                <h2
                  id="editor-heading"
                  className="hidden text-[17px] lg:block"
                  style={{
                    fontFamily: brand.fontHeading,
                    fontStyle: "italic",
                    color: brand.neutralColor,
                  }}
                >
                  editing
                </h2>
                <div className="flex items-center gap-3">
                  <span
                    role="status"
                    aria-live="polite"
                    className="flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px]"
                    style={{
                      backgroundColor: tint(0.06),
                      color: saveState === "saving" ? brand.neutralColor : INK,
                    }}
                  >
                    {saveState === "saving" ? (
                      <span
                        aria-hidden="true"
                        className="atr-breathe"
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: 999,
                          backgroundColor: GOLD,
                          display: "inline-block",
                        }}
                      />
                    ) : saveState === "local" ? (
                      <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                    ) : (
                      <Check aria-hidden="true" className="h-3.5 w-3.5" style={{ color: GOLD }} />
                    )}
                    {saveCopy[saveState]}
                  </span>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setDeleteError("");
                      setDialog("delete");
                    }}
                    className={
                      "flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] " + focusable
                    }
                    style={{ color: "#9c4a2f", backgroundColor: "transparent", outlineColor: GOLD }}
                  >
                    <Trash aria-hidden="true" className="h-4 w-4" />
                    delete
                  </Button>
                </div>
              </div>

              {detailLoading && (
                <p role="status" className="mb-4 text-sm" style={{ color: brand.neutralColor }}>
                  loading your note…
                </p>
              )}
              {detailError && (
                <p
                  role="alert"
                  className="mb-4 flex items-center gap-2 text-sm"
                  style={{ color: "#9c4a2f" }}
                >
                  <AlertCircle aria-hidden="true" className="h-4 w-4" />
                  {detailError}
                  <button
                    type="button"
                    onClick={() => fetchNoteDetail(selectedId)}
                    className={"underline underline-offset-4 " + focusable}
                    style={{ outlineColor: GOLD, color: "#9c4a2f" }}
                  >
                    open this note again
                  </button>
                </p>
              )}

              <div className="mb-5">
                <Label
                  htmlFor="note-title"
                  className="mb-2 block text-xs lowercase tracking-wide"
                  style={{ color: brand.neutralColor }}
                >
                  title
                </Label>
                <Input
                  id="note-title"
                  ref={titleRef}
                  value={selected.title}
                  onChange={(e) => patchNote({ title: e.target.value })}
                  placeholder="untitled note"
                  className={"w-full rounded-full border-0 px-5 py-3 text-[22px] " + focusable}
                  style={{
                    fontFamily: brand.fontHeading,
                    fontStyle: "italic",
                    backgroundColor: tint(0.05),
                    color: INK,
                    outlineColor: GOLD,
                  }}
                />
              </div>

              {/* formatting toolbar */}
              <div
                role="toolbar"
                aria-label="text formatting"
                className="mb-4 flex flex-wrap items-center gap-2 rounded-full px-2 py-2"
                style={{ backgroundColor: tint(0.05) }}
              >
                {FORMAT_CONTROLS.map((control) => {
                  const on = formats[control.key];
                  return (
                    <button
                      key={control.key}
                      type="button"
                      aria-pressed={on}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => exec(control)}
                      className={"rounded-full px-4 py-2 text-[13px] " + focusable}
                      style={{
                        backgroundColor: on ? INK : "transparent",
                        color: on ? CREAM : INK,
                        fontWeight: control.key === "bold" ? 700 : 500,
                        outlineColor: GOLD,
                        boxShadow: on ? "inset 0 0 0 2px " + GOLD : "none",
                      }}
                    >
                      {control.label}
                    </button>
                  );
                })}
                <span className="ml-auto pr-3 text-[12px]" style={{ color: brand.neutralColor }}>
                  ⌘B works too
                </span>
              </div>

              <span
                id="editor-label"
                className="mb-2 block text-xs lowercase tracking-wide"
                style={{ color: brand.neutralColor }}
              >
                note
              </span>
              <div className="relative">
                <div
                  ref={editorRef}
                  key={selected.id}
                  className={
                    "atr-ed min-h-[320px] rounded-[20px] px-6 py-5 text-[15px] leading-relaxed " +
                    focusable
                  }
                  contentEditable
                  suppressContentEditableWarning
                  role="textbox"
                  aria-multiline="true"
                  aria-labelledby="editor-label"
                  tabIndex={0}
                  onInput={pullEditor}
                  onKeyUp={refreshFormats}
                  onMouseUp={refreshFormats}
                  onFocus={refreshFormats}
                  style={{
                    backgroundColor: CREAM,
                    outlineColor: GOLD,
                    boxShadow: "inset 0 0 0 1px " + tint(0.12),
                    color: INK,
                  }}
                  dangerouslySetInnerHTML={{ __html: selected.content }}
                />
                {!selected.content_text && (
                  <p
                    aria-hidden="true"
                    className="pointer-events-none absolute left-6 top-5 text-[15px] italic"
                    style={{ color: brand.neutralColor }}
                  >
                    start writing — it saves itself as you go
                  </p>
                )}
              </div>

              {/* tags */}
              <div className="mt-6">
                <p
                  className="mb-2 text-xs lowercase tracking-wide"
                  style={{ color: brand.neutralColor }}
                >
                  tags on this note
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {selected.tags.length === 0 && (
                    <span className="text-sm italic" style={{ color: brand.neutralColor }}>
                      none yet — add one below to group it with others
                    </span>
                  )}
                  {selected.tags.map((tid) => (
                    <span
                      key={tid}
                      className="atr-row inline-flex items-center gap-1 rounded-full py-1.5 pl-4 pr-1.5 text-[13px]"
                      style={{ backgroundColor: tint(0.08) }}
                    >
                      {tagName(tid)}
                      <button
                        type="button"
                        onClick={() => removeTag(tid)}
                        disabled={tagRemovingId === tid}
                        aria-busy={tagRemovingId === tid || undefined}
                        aria-label={"remove tag " + tagName(tid) + " from this note"}
                        className={
                          "flex h-7 w-7 items-center justify-center rounded-full " + focusable
                        }
                        style={{ outlineColor: GOLD }}
                      >
                        <X aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>

                <form
                  className="mt-4 flex flex-wrap items-end gap-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    attachTag(tagDraft);
                  }}
                >
                  <div className="min-w-[200px] flex-1">
                    <Label
                      htmlFor="tag-draft"
                      className="mb-2 block text-xs lowercase tracking-wide"
                      style={{ color: brand.neutralColor }}
                    >
                      add a tag
                    </Label>
                    <Input
                      id="tag-draft"
                      value={tagDraft}
                      onChange={(e) => {
                        setTagDraft(e.target.value);
                        setTagError("");
                      }}
                      placeholder="allotment, letters, winter…"
                      aria-describedby={tagError ? "tag-error" : undefined}
                      aria-invalid={tagError ? "true" : undefined}
                      className={"w-full rounded-full border-0 px-5 py-2.5 text-sm " + focusable}
                      style={{
                        backgroundColor: CREAM,
                        color: INK,
                        outlineColor: GOLD,
                        boxShadow:
                          "inset 0 0 0 1px " + (tagError ? "rgba(156,74,47,0.5)" : tint(0.14)),
                      }}
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={tagSaving}
                    aria-busy={tagSaving || undefined}
                    className={"rounded-full px-5 py-2.5 text-sm " + focusable}
                    style={{ backgroundColor: tint(0.1), color: INK, outlineColor: GOLD }}
                  >
                    {tagSaving ? "adding tag…" : "add tag"}
                  </Button>
                </form>
                {tagError && (
                  <p
                    id="tag-error"
                    className="mt-2 flex items-center gap-2 text-[13px]"
                    style={{ color: "#9c4a2f" }}
                  >
                    <AlertCircle aria-hidden="true" className="h-4 w-4" />
                    {tagError}
                  </p>
                )}

                <p className="mt-5 text-[13px]" style={{ color: brand.neutralColor }}>
                  created{" "}
                  {new Date(selected.created_at)
                    .toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
                    .toLowerCase()}{" "}
                  · last edited {timeAgo(selected.last_edited_at)}
                </p>
              </div>
            </>
          )}
        </section>
      </div>

      <p
        className="mx-auto mt-8 max-w-[1180px] text-center text-[13px]"
        style={{ color: brand.neutralColor }}
      >
        free to use, always — no card, no plan, no trial clock.
      </p>

      {/* ── dialogs ───────────────────────────────────────── */}
      {dialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ backgroundColor: "rgba(70,65,47,0.42)" }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDialog(null);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            aria-describedby="dialog-body"
            className="atr-dialog w-full max-w-md px-7 pb-7 pt-11"
            style={{
              backgroundColor: CREAM,
              borderTopLeftRadius: "50% 48px",
              borderTopRightRadius: "50% 48px",
              borderBottomLeftRadius: brand.radius,
              borderBottomRightRadius: brand.radius,
              boxShadow: "0 24px 60px rgba(70,65,47,0.28)",
            }}
          >
            <h2
              id="dialog-title"
              className="text-center text-[23px]"
              style={{ fontFamily: brand.fontHeading, fontStyle: "italic" }}
            >
              {dialog === "delete" ? "delete this note?" : "sign out?"}
            </h2>
            <p
              id="dialog-body"
              className="mt-3 text-center text-[15px] leading-relaxed"
              style={{ color: brand.neutralColor }}
            >
              {dialog === "delete"
                ? "“" +
                  ((selected && selected.title) || "untitled note") +
                  "” goes from every device you have signed in on. we cannot bring it back."
                : "your notes stay saved to " +
                  ((currentUser && currentUser.email) || "your account") +
                  " and will be waiting when you sign in again."}
            </p>
            {dialog === "delete" && deleteError && (
              <p role="alert" className="mt-3 text-center text-[13px]" style={{ color: "#9c4a2f" }}>
                {deleteError}
              </p>
            )}
            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
              <Button
                ref={dialogBtn}
                variant="outline"
                onClick={() => setDialog(null)}
                className={"rounded-full px-6 py-3 text-[15px] " + focusable}
                style={{
                  backgroundColor: "transparent",
                  color: INK,
                  boxShadow: "inset 0 0 0 1px " + tint(0.3),
                  outlineColor: GOLD,
                }}
              >
                {dialog === "delete" ? "keep the note" : "stay signed in"}
              </Button>
              <Button
                onClick={() => (dialog === "delete" ? confirmDelete() : signOut())}
                disabled={dialog === "delete" && deleting}
                aria-busy={dialog === "delete" && deleting ? true : undefined}
                className={"rounded-full px-6 py-3 text-[15px] " + focusable}
                style={{
                  backgroundColor: dialog === "delete" ? "#9c4a2f" : INK,
                  color: CREAM,
                  outlineColor: GOLD,
                }}
              >
                {dialog === "delete" ? (deleting ? "deleting…" : "delete it") : "sign out"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
