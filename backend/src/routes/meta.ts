import { Router, Request, Response } from 'express';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const router = Router();

const GITHUB_REPO = process.env.GITHUB_REPO ?? 'saboorek/GruppeSechsPanel';
const RELEASE_TTL_MS = 10 * 60 * 1000;

let commitSha: string | null = null;
let releaseCache: { tagName: string | null; at: number } | null = null;

async function getCommitSha(): Promise<string | null> {
    if (commitSha) return commitSha;
    try {
        const { stdout } = await execFileAsync('git', ['rev-parse', '--short', 'HEAD']);
        commitSha = stdout.trim() || null;
    } catch {
        commitSha = null;
    }
    return commitSha;
}

router.get('/commit', async (_req: Request, res: Response) => {
    const sha = await getCommitSha();
    if (!sha) return res.status(404).json({ message: 'Brak informacji o commicie' });
    res.json({ sha });
});

router.get('/release', async (_req: Request, res: Response) => {
    if (releaseCache && Date.now() - releaseCache.at < RELEASE_TTL_MS) {
        return res.json({ tag_name: releaseCache.tagName });
    }

    try {
        const headers: Record<string, string> = {
            Accept: 'application/vnd.github+json',
            'User-Agent': 'gruppe-panel',
        };
        if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

        const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, { headers });
        const data = response.ok ? ((await response.json()) as { tag_name?: string }) : null;

        releaseCache = { tagName: data?.tag_name ?? null, at: Date.now() };
        res.json({ tag_name: releaseCache.tagName });
    } catch (err) {
        console.error('[GET /meta/release]', err);
        res.json({ tag_name: releaseCache?.tagName ?? null });
    }
});

export default router;