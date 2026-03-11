import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import AdmZip from 'adm-zip';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session.githubToken) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

    const buffer = Buffer.from(await file.arrayBuffer());
    const zip = new AdmZip(buffer);
    const zipEntries = zip.getEntries();

    const sessionId = uuidv4();
    const extractPath = path.join(os.tmpdir(), 'gitdash-zips', sessionId);
    await fs.mkdir(extractPath, { recursive: true });

    const fileTree: any[] = [];

    for (const entry of zipEntries) {
      if (!entry.isDirectory) {
        // Prevent directory traversal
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

    return NextResponse.json({ sessionId, fileTree });
  } catch (error: any) {
    console.error('ZIP extraction error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
