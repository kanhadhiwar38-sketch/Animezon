import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { Octokit } from '@octokit/rest';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

export async function POST(request: Request, { params }: { params: Promise<{ owner: string; repo: string }> }) {
  const session = await getSession();
  if (!session.githubToken) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { owner, repo } = await params;
  const octokit = new Octokit({ auth: session.githubToken });

  try {
    const formData = await request.formData();
    const uploadId = formData.get('uploadId') as string;
    const chunkIndex = parseInt(formData.get('chunkIndex') as string);
    const totalChunks = parseInt(formData.get('totalChunks') as string);
    const chunk = formData.get('chunk') as File;

    if (!uploadId || isNaN(chunkIndex) || isNaN(totalChunks) || !chunk) {
      return NextResponse.json({ error: 'Missing chunk data' }, { status: 400 });
    }

    const tempDir = path.join(os.tmpdir(), 'gitdash-uploads', uploadId);
    await fs.mkdir(tempDir, { recursive: true });

    const chunkPath = path.join(tempDir, `chunk-${chunkIndex}`);
    const buffer = Buffer.from(await chunk.arrayBuffer());
    await fs.writeFile(chunkPath, buffer);

    if (chunkIndex === totalChunks - 1) {
      const chunks: Buffer[] = [];
      for (let i = 0; i < totalChunks; i++) {
        const cp = path.join(tempDir, `chunk-${i}`);
        chunks.push(await fs.readFile(cp));
      }
      const fullBuffer = Buffer.concat(chunks);

      const { data: blobData } = await octokit.git.createBlob({
        owner,
        repo,
        content: fullBuffer.toString('base64'),
        encoding: 'base64',
      });

      await fs.rm(tempDir, { recursive: true, force: true }).catch(console.error);

      return NextResponse.json({ success: true, sha: blobData.sha });
    }

    return NextResponse.json({ success: true, message: 'Chunk uploaded' });
  } catch (error: any) {
    console.error('Chunk upload error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
