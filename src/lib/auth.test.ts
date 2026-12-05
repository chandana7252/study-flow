import { describe, expect, it } from "vitest";
import { ACCOUNTS_KEY, clearLocalSession, createLocalAccount, getLocalSession, setLocalSession, signInLocalAccount } from "./auth";

function makeStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
    values,
  };
}

describe("local accounts", () => {
  it("creates an account, verifies its password, and keeps only a password hash", async () => {
    const storage = makeStorage();
    const account = await createLocalAccount("Riley Student", "RILEY@example.com", "studyflow-pass-123", storage);

    expect(account).toEqual({ id: "riley@example.com", email: "riley@example.com", name: "Riley Student" });
    expect(storage.values.get(ACCOUNTS_KEY)).not.toContain("studyflow-pass-123");
    await expect(signInLocalAccount("riley@example.com", "studyflow-pass-123", storage)).resolves.toEqual(account);
    await expect(signInLocalAccount("riley@example.com", "wrong-pass-123", storage)).rejects.toThrow(/password doesn't match/i);
  });

  it("rejects duplicate email addresses and persists sign-in state", async () => {
    const storage = makeStorage();
    const account = await createLocalAccount("Riley Student", "riley@example.com", "studyflow-pass-123", storage);
    await expect(createLocalAccount("Another Student", "RILEY@example.com", "another-pass-123", storage)).rejects.toThrow(/already exists/i);

    setLocalSession(account, storage);
    expect(getLocalSession(storage)).toEqual(account);
    clearLocalSession(storage);
    expect(getLocalSession(storage)).toBeNull();
  });
});
