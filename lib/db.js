import "server-only";
import { promises as dns } from "node:dns";
import mongoose from "mongoose";
const g = globalThis;

function resolveMongoUri() {
  const useProd =
    process.env.DEVELOPMENT?.trim().toLowerCase() === "production" ||
    (process.env.NODE_ENV === "production" && Boolean(process.env.MONGODB_PRODUCTION_URI));
  if (useProd) {
    const raw = process.env.MONGODB_PRODUCTION_URI;
    if (!raw) throw new Error("MONGODB_PRODUCTION_URI is not set");
    let uri = raw;
    if (uri.includes("<db_username>")) {
      const user = process.env.MONGODB_PRODUCTION_USERNAME;
      if (!user) throw new Error("MONGODB_PRODUCTION_USERNAME is not set");
      uri = uri.replaceAll("<db_username>", encodeURIComponent(user));
    }
    if (uri.includes("<db_password>")) {
      const pass = process.env.MONGODB_PRODUCTION_PASSWORD;
      if (!pass) throw new Error("MONGODB_PRODUCTION_PASSWORD is not set");
      uri = uri.replaceAll("<db_password>", encodeURIComponent(pass));
    }
    const dbName = process.env.MONGODB_PRODUCTION_DATABASE?.trim();
    if (dbName) {
      const u = new URL(uri);
      if (!u.pathname || u.pathname === "/") {
        u.pathname = `/${encodeURIComponent(dbName)}`;
        uri = u.toString();
      }
    }
    return uri;
  }
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  return uri;
}

/** Resolves mongodb+srv:// via public DNS (8.8.8.8 / 1.1.1.1) to avoid local/ISP DNS ECONNREFUSED on SRV queries. */
async function expandSrvUri(uri) {
  if (!uri.startsWith("mongodb+srv://")) return uri;
  try {
    const u = new URL(uri);
    const resolver = new dns.Resolver();
    resolver.setServers(["8.8.8.8", "1.1.1.1"]);
    const srv = await resolver.resolveSrv(`_mongodb._tcp.${u.hostname}`);
    if (!srv?.length) return uri;
    const txt = (await resolver.resolveTxt(u.hostname).catch(() => [])).flat().join("&");
    const hosts = srv.map((s) => `${s.name}:${s.port}`).join(",");
    const params = new URLSearchParams(txt);
    for (const [k, v] of u.searchParams) params.set(k, v);
    if (!params.has("tls") && !params.has("ssl")) params.set("tls", "true");
    const auth = u.username ? `${u.username}:${u.password}@` : "";
    return `mongodb://${auth}${hosts}${u.pathname}?${params.toString()}`;
  } catch {
    return uri;
  }
}

/** Connects once and refuses to run on a standalone server, since ledger writes need transactions.
 *  A failed attempt is not cached, so fixing MongoDB and retrying works without restarting the app. */
export async function connectDB() {
  const rawUri = resolveMongoUri();
  g._mongo ??= expandSrvUri(rawUri)
    .then((uri) => mongoose.connect(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 8000 }))
    .then(async (m) => {
      const hello = await m.connection.db.admin().command({ hello: 1 });
      if (!hello.setName && !hello.msg) {
        await mongoose.disconnect();
        throw new Error(
          "MongoDB is running but is not a replica set. Start it with --replSet rs0 and add ?replicaSet=rs0 to MONGODB_URI.",
        );
      }
      return m;
    })
    .catch((e) => {
      g._mongo = undefined;
      if (e?.name === "MongooseServerSelectionError")
        console.error(
          "[db] Could not reach MongoDB. Check that mongod is running, use 127.0.0.1 instead of localhost, and include ?replicaSet=rs0 in MONGODB_URI.",
        );
      throw e;
    });
  return g._mongo;
}
