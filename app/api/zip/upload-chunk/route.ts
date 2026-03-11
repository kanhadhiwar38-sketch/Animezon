import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import AdmZip from 'adm-zip';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session.githubToken) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const formData = await request.formData();
    const uploadId = formData.get('uploadId') as string;
    const chunkIndex = parseInt(formData.get('chunkIndex') as string);
    const totalChunks = parseInt(formData.get('totalChunks') as string);
    const chunk = formData.get('chunk') as File;

    if (!uploadId || isNaN(chunkIndex) || isNaN(totalChunks) || !chunk) {
      return NextResponse.json({ error: 'Missing chunk data' }, { status: 400 });
    }

    const tempDir = path.join(os.tmpdir(), 'gitdash-zip-uploads', uploadId);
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

      const zip = new AdmZip(fullBuffer);
      const zipEntries = zip.getEntries();

      const extractPath = path.join(os.tmpdir(), 'gitdash-zips', uploadId);
      await fs.mkdir(extractPath, { recursive: true });

      const fileTree: any[] = [];

      for (const entry of zipEntries) {
        if (!entry.isDirectory) {
          const safePath = path.normalize(entry.entryName).replace(/^(\.\.(\/|\\|$))+/, '');
          const fullPath = path.join(extractPath, safePath);
          await fs.mkdir(path.dirname(fullPath), { recursive: true });
          await fs.writeFile(fullPath, entry.getData());
          
          fileTree.push({
            path: safePath,
            size: entry.header.size,
          });
        }
      }

      await fs.rm(tempDir, { recursive: true, force: true }).catch(console.error);

      return NextResponse.json({ sessionId: uploadId, fileTree });
    }

    return NextResponse.json({ success: true, message: 'Chunk uploaded' });
  } catch (error: any) {
    console.error('ZIP extraction error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
