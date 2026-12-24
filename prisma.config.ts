import "dotenv/config";
import { defineConfig } from "prisma/config";

// Neon gives a pooled address for the app. Changing tables needs the direct one, which is the same without "-pooler".
const url = (process.env.DATABASE_URL ?? "").replace("-pooler.", ".");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url },
});
