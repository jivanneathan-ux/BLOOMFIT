import "server-only";

interface QueryResult<T> {
  data: T | null;
  error: { message: string; code?: string } | null;
}

/** Turns a failed query into an error the nearest error boundary can show kindly. */
export async function rows<T>(query: PromiseLike<QueryResult<T[]>>, what: string): Promise<T[]> {
  const { data, error } = await query;
  if (error) throw new Error(`Could not load ${what}: ${error.message}`);
  return data ?? [];
}

export async function maybeOne<T>(query: PromiseLike<QueryResult<T>>, what: string): Promise<T | null> {
  const { data, error } = await query;
  if (error) throw new Error(`Could not load ${what}: ${error.message}`);
  return data;
}
