import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });

function sanitizeConnectionString(raw?: string): string {
  if (!raw) return "";
  try {
    const url = new URL(raw);
    url.searchParams.delete("channel_binding");
    return url.toString();
  } catch {
    return raw.replace(/&?channel_binding=require/g, "");
  }
}

export default defineConfig({
  schema: "./src/infrastructure/database/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: sanitizeConnectionString(process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL),
  },
});
