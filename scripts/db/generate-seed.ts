// Writes supabase/seed.sql from the typed content in src/content.
// Run: npm run db:seed:generate
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { generateSeedSql } from "../../src/content/seed-sql";

const target = fileURLToPath(new URL("../../supabase/seed.sql", import.meta.url));
writeFileSync(target, generateSeedSql());
console.log(`wrote ${target}`);
