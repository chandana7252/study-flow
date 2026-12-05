import { useCallback, useEffect, useRef, useState } from "react";
import { Download, ExternalLink, FileImage, FileText, FileUp, Trash2 } from "lucide-react";
import { addNote, deleteNote, isSupportedNoteFile, listNotes, type StoredNote } from "../lib/notes";

interface NoteItem {
  note: StoredNote;
  url: string;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function friendlyError(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong while accessing your notes.";
}

export function NotesLibrary({ accountId }: { accountId: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const objectUrls = useRef<string[]>([]);
  const [items, setItems] = useState<NoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const notes = await listNotes(accountId);
      const nextItems = notes.map((note) => ({ note, url: URL.createObjectURL(note.content) }));
      objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.current = nextItems.map((item) => item.url);
      setItems(nextItems);
      setError("");
    } catch (reason) {
      setError(friendlyError(reason));
    } finally {
      setLoading(false);
    }
  }, [accountId]);

  useEffect(() => {
    void refresh();
    return () => objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, [refresh]);

  async function uploadFiles(files: FileList | null) {
    if (!files?.length) return;
    const selected = Array.from(files);
    const unsupported = selected.filter((file) => !isSupportedNoteFile(file));
    if (unsupported.length) {
      setError(`Unsupported file${unsupported.length === 1 ? "" : "s"}: ${unsupported.map((file) => file.name).join(", ")}. Choose PDF, Word, text, Markdown, or image files.`);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setBusy(true);
    setError("");
    try {
      for (const file of selected) await addNote(accountId, file);
      await refresh();
    } catch (reason) {
      setError(friendlyError(reason));
      await refresh();
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function remove(item: NoteItem) {
    if (!window.confirm(`Delete "${item.note.name}" from your notes library?`)) return;
    setBusy(true);
    setError("");
    try {
      await deleteNote(accountId, item.note.id);
      URL.revokeObjectURL(item.url);
      objectUrls.current = objectUrls.current.filter((url) => url !== item.url);
      setItems((current) => current.filter(({ note }) => note.id !== item.note.id));
    } catch (reason) {
      setError(friendlyError(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-heading">
        <div><div className="eyebrow">YOUR FILES</div><h1>Notes library</h1><p>Keep study notes and reference files together. Files stay in this browser on this device.</p></div>
        <div className="heading-actions">
          <input ref={inputRef} className="sr-only" type="file" multiple accept=".pdf,.doc,.docx,.txt,.md,.png,.jpg,.jpeg,.webp" aria-label="Choose notes to upload" onChange={(event) => void uploadFiles(event.target.files)} />
          <button className="button button-primary" type="button" disabled={busy} onClick={() => inputRef.current?.click()}><FileUp size={16} /> {busy ? "Working..." : "Upload notes"}</button>
        </div>
      </div>
      <p className="notes-supported">Supported: PDF, Word, text, Markdown, PNG, JPG, and WebP.</p>
      {error && <div className="notes-error" role="alert">{error}</div>}
      {loading ? <section className="panel notes-empty"><p>Loading your notes...</p></section> : items.length ? (
        <section className="notes-grid" aria-label="Uploaded notes">
          {items.map((item) => {
            const image = item.note.type.startsWith("image/");
            return <article className="panel note-card" key={item.note.id}>
              <div className="note-card-icon">{image ? <FileImage size={20} /> : <FileText size={20} />}</div>
              <div className="note-card-main">
                <h2 title={item.note.name}>{item.note.name}</h2>
                <p>{formatBytes(item.note.size)} <span aria-hidden="true">·</span> {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(item.note.uploadedAt))}</p>
              </div>
              <div className="note-card-actions">
                <a className="button button-quiet button-small" href={item.url} target="_blank" rel="noreferrer" aria-label={`Open ${item.note.name}`}><ExternalLink size={14} /> Open</a>
                <a className="button button-quiet button-small" href={item.url} download={item.note.name} aria-label={`Download ${item.note.name}`}><Download size={14} /> Download</a>
                <button className="icon-button" type="button" disabled={busy} onClick={() => void remove(item)} aria-label={`Delete ${item.note.name}`}><Trash2 size={16} /></button>
              </div>
            </article>;
          })}
        </section>
      ) : (
        <section className="panel notes-empty">
          <div className="notes-empty-icon"><FileText size={21} /></div>
          <strong>No notes uploaded yet</strong>
          <p>Upload class notes, handouts, or reference files to keep them close while you study.</p>
          <button className="button button-secondary" type="button" disabled={busy} onClick={() => inputRef.current?.click()}><FileUp size={15} /> Upload your first note</button>
        </section>
      )}
    </>
  );
}
