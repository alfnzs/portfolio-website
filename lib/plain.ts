/**
 * Convert Firestore data into plain JSON: Timestamps become ISO strings.
 * Keeps data serializable across `use cache` and the client boundary, even
 * if someone edits a document by hand in the Firebase console.
 */
export function toPlain<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, v) => {
      if (v && typeof v === "object" && typeof v.toDate === "function") {
        return v.toDate().toISOString();
      }
      return v;
    }),
  );
}
