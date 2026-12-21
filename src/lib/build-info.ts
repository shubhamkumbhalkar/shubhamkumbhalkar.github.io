import { execSync } from 'node:child_process';

function gitDate(args: string): string | null {
  try {
    const out = execSync(`git log -1 --format=%cs ${args}`, { encoding: 'utf8' }).trim();
    return out || null;
  } catch {
    return null;
  }
}

const today = new Date().toISOString().slice(0, 10);

/** Date of the last commit to the repo (YYYY-MM-DD). */
export const lastModified: string = gitDate('') ?? today;

/**
 * Date of the last commit touching any of the given files, so each sitemap URL and
 * dateModified moves only when its own content changes. Needs full git history
 * (actions/checkout with fetch-depth: 0); falls back to the repo date.
 */
export function lastModifiedFor(files: string[]): string {
  const dates = files.map((file) => gitDate(`-- ${file}`)).filter((d): d is string => !!d);
  return dates.sort().at(-1) ?? lastModified;
}
