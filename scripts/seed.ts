import { join } from "node:path";
import { sql } from "../lib/db";

// db/seed.sql tự bỏ qua nếu score_criteria đã có dữ liệu.
sql
  .file(join(process.cwd(), "db", "seed.sql"))
  .then((r) => console.log(r.count ? `đã seed ${r.count} tiêu chí` : "score_criteria đã có dữ liệu, bỏ qua"))
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => sql.end());
