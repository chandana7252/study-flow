export const ACCOUNTS_KEY = "studyflow-local-accounts-v1";
export const SESSION_KEY = "studyflow-local-session-v1";

export interface LocalAccount {
  id: string;
  email: string;
  name: string;
}

interface StoredAccount extends LocalAccount {
  salt: string;
  passwordHash: string;
}

const encoder = new TextEncoder();

function readAccounts(storage: Pick<Storage, "getItem">): StoredAccount[] {
  const raw = storage.getItem(ACCOUNTS_KEY);
  if (!raw) return [];
  try {
    const accounts: unknown = JSON.parse(raw);
    if (!Array.isArray(accounts)) return [];
    return accounts.filter((account): account is StoredAccount =>
      Boolean(account && typeof account === "object")
      && typeof account.id === "string"
      && typeof account.email === "string"
      && typeof account.name === "string"
      && typeof account.salt === "string"
      && typeof account.passwordHash === "string");
  } catch {
    return [];
  }
}

function toLocalAccount(account: StoredAccount): LocalAccount {
  return { id: account.id, email: account.email, name: account.name };
}

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(value: string) {
  return new Uint8Array(value.match(/.{2}/g)?.map((byte) => Number.parseInt(byte, 16)) ?? []);
}

async function hashPassword(password: string, salt: Uint8Array, cryptoApi: Crypto) {
  if (!cryptoApi.subtle) throw new Error("Secure password hashing is unavailable. Use localhost or a secure HTTPS connection.");
  const key = await cryptoApi.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const saltBuffer = new ArrayBuffer(salt.byteLength);
  new Uint8Array(saltBuffer).set(salt);
  const hash = await cryptoApi.subtle.deriveBits({ name: "PBKDF2", salt: saltBuffer, iterations: 120_000, hash: "SHA-256" }, key, 256);
  return bytesToHex(new Uint8Array(hash));
}

export async function createLocalAccount(
  name: string,
  email: string,
  password: string,
  storage: Pick<Storage, "getItem" | "setItem"> = localStorage,
  cryptoApi: Crypto = crypto,
) {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanName) throw new Error("Enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error("Enter a valid email address.");
  if (password.length < 8) throw new Error("Use a password with at least 8 characters.");

  const accounts = readAccounts(storage);
  if (accounts.some((account) => account.email === cleanEmail)) throw new Error("An account with this email already exists on this device.");
  const salt = cryptoApi.getRandomValues(new Uint8Array(16));
  const passwordHash = await hashPassword(password, salt, cryptoApi);
  const account: StoredAccount = { id: cleanEmail, email: cleanEmail, name: cleanName, salt: bytesToHex(salt), passwordHash };
  storage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]));
  return toLocalAccount(account);
}

export async function signInLocalAccount(
  email: string,
  password: string,
  storage: Pick<Storage, "getItem"> = localStorage,
  cryptoApi: Crypto = crypto,
) {
  const cleanEmail = email.trim().toLowerCase();
  const account = readAccounts(storage).find((item) => item.email === cleanEmail);
  if (!account) throw new Error("No local account was found for this email. Create an account on this device first.");
  const candidateHash = await hashPassword(password, hexToBytes(account.salt), cryptoApi);
  if (candidateHash !== account.passwordHash) throw new Error("That password doesn't match this local account.");
  return toLocalAccount(account);
}

export function getLocalSession(storage: Pick<Storage, "getItem"> = localStorage): LocalAccount | null {
  const email = storage.getItem(SESSION_KEY);
  if (!email) return null;
  const account = readAccounts(storage).find((item) => item.email === email);
  return account ? toLocalAccount(account) : null;
}

export function setLocalSession(account: LocalAccount, storage: Pick<Storage, "setItem"> = localStorage) {
  storage.setItem(SESSION_KEY, account.email);
}

export function clearLocalSession(storage: Pick<Storage, "removeItem"> = localStorage) {
  storage.removeItem(SESSION_KEY);
}
