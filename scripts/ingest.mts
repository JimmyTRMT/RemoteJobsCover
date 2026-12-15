/**
 * Fetch all sources and store them. Usage:
 *   npm run ingest                 (all sources)
 *   npm run ingest -- remotive jobicy
 * Stop `npm run dev` first when using the local embedded database (single-writer).
 */
import { runIngest } from "../src/lib/jobs/ingest";

const reports = await runIngest(process.argv.slice(2));
console.table(reports);
const failed = reports.filter((r) => r.error);
process.exit(failed.length === reports.length ? 1 : 0);
