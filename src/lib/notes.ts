export interface StoredNote {
  id: string;
  accountId: string;
  name: string;
  type: string;
  size: number;
  uploadedAt: string;
  content: Blob;
}

const DATABASE_NAME = "studyflow-notes-v1";
const STORE_NAME = "notes";
const supportedExtensions = new Set([".pdf", ".doc", ".docx", ".txt", ".md", ".png", ".jpg", ".jpeg", ".webp"]);

export function isSupportedNoteFile(file: Pick<File, "name">) {
  const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  return supportedExtensions.has(extension);
}

function openNotesDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("accountId", "accountId", { unique: false });
      }
    };
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      resolve(database);
    };
    request.onerror = () => reject(request.error ?? new Error("Could not open the notes library."));
    request.onblocked = () => reject(new Error("The notes library is busy in another tab. Close other StudyFlow tabs and try again."));
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not access the notes library."));
  });
}

function transactionResult(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error("The notes library operation was cancelled."));
    transaction.onerror = () => reject(transaction.error ?? new Error("Could not save changes to the notes library."));
  });
}

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function listNotes(accountId: string): Promise<StoredNote[]> {
  const database = await openNotesDatabase();
  try {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).index("accountId").getAll(accountId);
    const [notes] = await Promise.all([requestResult(request), transactionResult(transaction)]);
    return notes as StoredNote[];
  } finally {
    database.close();
  }
}

export async function addNote(accountId: string, file: File): Promise<StoredNote> {
  if (!isSupportedNoteFile(file)) throw new Error("Choose a PDF, Word, text, Markdown, or image file.");
  const database = await openNotesDatabase();
  const note: StoredNote = {
    id: makeId(),
    accountId,
    name: file.name,
    type: file.type || "application/octet-stream",
    size: file.size,
    uploadedAt: new Date().toISOString(),
    content: file,
  };
  try {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).add(note);
    await transactionResult(transaction);
    return note;
  } finally {
    database.close();
  }
}

export async function deleteNote(accountId: string, id: string): Promise<void> {
  const database = await openNotesDatabase();
  try {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const note = await requestResult(store.get(id)) as StoredNote | undefined;
    if (note?.accountId === accountId) store.delete(id);
    await transactionResult(transaction);
  } finally {
    database.close();
  }
}
