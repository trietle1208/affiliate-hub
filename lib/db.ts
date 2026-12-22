import postgres from "postgres";

// Giữ client trên globalThis để hot reload ở dev không mở thêm kết nối mỗi lần.
const globalForDb = globalThis as unknown as { sql?: postgres.Sql };

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Thiếu DATABASE_URL (xem .env.example)");
  return postgres(url);
}

export const sql = globalForDb.sql ?? connect();
if (process.env.NODE_ENV !== "production") globalForDb.sql = sql;
