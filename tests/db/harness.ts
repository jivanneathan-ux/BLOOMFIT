import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite, type Transaction } from "@electric-sql/pglite";

const root = join(__dirname, "..", "..");

export type Row = Record<string, unknown>;

export interface TestDb {
  raw: PGlite;
  /** Runs as the project owner (what the SQL editor does). */
  admin: <T = Row>(sql: string, params?: unknown[]) => Promise<T[]>;
  /** Runs as a signed-in person, with RLS and grants applied. */
  as: <T = Row>(userId: string, sql: string, params?: unknown[]) => Promise<T[]>;
  /** Runs as a visitor who is not signed in. */
  anon: <T = Row>(sql: string, params?: unknown[]) => Promise<T[]>;
  service: <T = Row>(sql: string, params?: unknown[]) => Promise<T[]>;
  invite: (role: "primary" | "supporter", starter?: object, pair?: string) => Promise<string>;
  signUp: (code: string | null, displayName?: string) => Promise<string>;
}

export async function createTestDb(): Promise<TestDb> {
  const raw = new PGlite();
  await raw.exec(readFileSync(join(__dirname, "supabase-shim.sql"), "utf8"));
  await raw.exec("set role shim_owner");
  const folder = join(root, "supabase", "migrations");
  for (const file of readdirSync(folder).sort()) {
    await raw.exec(readFileSync(join(folder, file), "utf8"));
  }
  await raw.exec("reset role");

  async function run<T>(role: string, userId: string | null, sql: string, params: unknown[] = []) {
    return raw.transaction(async (tx: Transaction) => {
      const claims = userId ? JSON.stringify({ sub: userId, role }) : JSON.stringify({ role });
      await tx.query("select set_config('request.jwt.claims', $1, true)", [claims]);
      await tx.exec(`set local role ${role}`);
      return (await tx.query<T>(sql, params)).rows;
    });
  }

  const admin: TestDb["admin"] = (sql, params) => run("shim_owner", null, sql, params);

  return {
    raw,
    admin,
    as: (userId, sql, params) => run("authenticated", userId, sql, params),
    anon: (sql, params) => run("anon", null, sql, params),
    service: (sql, params) => run("service_role", null, sql, params),
    async invite(role, starter = {}, pair) {
      const [row] = await admin<{ code: string }>(
        "select private.create_invite($1::public.app_role, $2::jsonb, $3::uuid) as code",
        [role, JSON.stringify(starter), pair ?? null],
      );
      return row.code;
    },
    async signUp(code, displayName) {
      const id = randomUUID();
      const meta = {
        ...(code ? { invite_code: code } : {}),
        ...(displayName ? { display_name: displayName } : {}),
      };
      // The auth server works as its own role, not as the owner. After adding the user it writes
      // the same details twice more: into the identity, and once again into the user.
      const email = `${id}@example.com`;
      const details = JSON.stringify({ ...meta, sub: id, email });
      await raw.transaction(async (tx) => {
        await tx.exec("set local role supabase_auth_admin");
        await tx.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3::jsonb)", [
          id,
          email,
          JSON.stringify(meta),
        ]);
        await tx.query(
          "insert into auth.identities (user_id, provider_id, provider, identity_data) values ($1::uuid, $1::text, 'email', $2::jsonb)",
          [id, details],
        );
        await tx.query("update auth.users set raw_user_meta_data = $2::jsonb where id = $1", [id, details]);
      });
      return id;
    },
  };
}
