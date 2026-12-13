import postgres from "postgres";

const globalForDb = globalThis as unknown as {
  flashformSql?: ReturnType<typeof postgres>;
};

export function createDbClient(databaseUrl: string, max = 10) {
  const isLocal =
    databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1");

  return postgres(databaseUrl, {
    max,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false,
    ssl: isLocal ? false : "require",
  });
}

export function getSql() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is not set");
  }

  if (!globalForDb.flashformSql) {
    globalForDb.flashformSql = createDbClient(databaseUrl, 10);
  }

  return globalForDb.flashformSql;
}

const proxyTarget = (() => {}) as unknown as ReturnType<typeof postgres>;

export const sql = new Proxy(proxyTarget, {
  apply(_target, _thisArg, args) {
    return (getSql() as unknown as (...a: unknown[]) => unknown)(...args);
  },
  get(_target, prop) {
    const instance = getSql() as unknown as Record<PropertyKey, unknown>;
    const value = instance[prop];
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
