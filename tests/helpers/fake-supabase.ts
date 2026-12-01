import type { SupabaseClient } from "@supabase/supabase-js";

type Row = Record<string, unknown>;
type DatabaseError = { message: string; code?: string };

export interface FakeDatabase {
  userId: string | null;
  tables: Record<string, Row[]>;
  projectCounts: Row[];
  failure: DatabaseError | null;
}

interface Query {
  table: string;
  filters: Array<[string, unknown]>;
  inserted: Row | null;
  isDelete: boolean;
}

function execute(database: FakeDatabase, query: Query) {
  if (database.failure) return { data: null, error: database.failure };
  const rows = database.tables[query.table] ?? [];
  if (query.inserted) return insert(database, query.table, query.inserted);
  const matches = rows.filter((row) => query.filters.every(([key, value]) => row[key] === value));
  if (query.isDelete) {
    database.tables[query.table] = rows.filter((row) => !matches.includes(row));
  }
  return { data: matches, error: null };
}

function insert(database: FakeDatabase, table: string, values: Row) {
  const rows = database.tables[table] ?? [];
  if (rows.some((row) => row.email === values.email)) {
    return { data: null, error: { message: "duplicate key", code: "23505" } };
  }
  const created = {
    id: "e402bca9-598e-4a0b-9689-d9f21fa940e4",
    created_at: "2026-09-19T11:40:00Z",
    ...values,
  };
  database.tables[table] = [...rows, created];
  return { data: [created], error: null };
}

function createQuery(database: FakeDatabase, table: string) {
  const query: Query = { table, filters: [], inserted: null, isDelete: false };
  const one = () => {
    const { data, error } = execute(database, query);
    return Promise.resolve({ data: data?.[0] ?? null, error });
  };
  const builder = {
    select: () => builder,
    order: () => builder,
    eq: (key: string, value: unknown) => (query.filters.push([key, value]), builder),
    insert: (values: Row) => ((query.inserted = values), builder),
    delete: () => ((query.isDelete = true), builder),
    maybeSingle: one,
    single: one,
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(execute(database, query)).then(resolve),
  };
  return builder;
}

export function createFakeSupabase(database: FakeDatabase) {
  return {
    auth: {
      getUser: async () => ({
        data: { user: database.userId ? { id: database.userId } : null },
        error: null,
      }),
    },
    from: (table: string) => createQuery(database, table),
    rpc: async () => ({ data: database.projectCounts, error: database.failure }),
  } as unknown as SupabaseClient;
}
