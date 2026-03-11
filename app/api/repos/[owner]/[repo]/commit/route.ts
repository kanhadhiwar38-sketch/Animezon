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
    const branch = formData.get('branch') as string || 'main';
    const message = formData.get('message') as string || 'Add files via GitDash';
    const zipSessionId = formData.get('zipSessionId') as string;
    const excludedFilesStr = formData.get('excludedFiles') as string;
    const excludedFiles = excludedFilesStr ? JSON.parse(excludedFilesStr) : [];

    let filesToCommit: { path: string; content: string | Buffer; encoding: 'utf-8' | 'base64' }[] = [];

    if (zipSessionId) {
      // Handle ZIP session files
      const extractPath = path.join(os.tmpdir(), 'gitdash-zips', zipSessionId);
      
      async function getFiles(dir: string, basePath: string = '') {
        const entries = await fs.readdir(dir, { withFileTypes: true });
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name);
          const relativePath = path.join(basePath, entry.name).replace(/\\/g, '/');
          
          if (entry.isDirectory()) {
            await getFiles(fullPath, relativePath);
          } else {
            if (!excludedFiles.includes(relativePath)) {
              const content = await fs.readFile(fullPath);
              filesToCommit.push({
                path: relativePath,
                content: content.toString('base64'),
                encoding: 'base64'
              });
            }
          }
        }
      }
      
      await getFiles(extractPath);
      
      // Cleanup
      await fs.rm(extractPath, { recursive: true, force: true }).catch(console.error);
    } else {
      // Handle direct file uploads
      const files = formData.getAll('files') as File[];
      const paths = formData.getAll('paths') as string[]; // To preserve folder structure if provided
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const filePath = paths[i] || file.name;
        const buffer = Buffer.from(await file.arrayBuffer());
        filesToCommit.push({
          path: filePath,
          content: buffer.toString('base64'),
          encoding: 'base64'
        });
      }
    }

    if (filesToCommit.length === 0) {
      return NextResponse.json({ error: 'No files to commit' }, { status: 400 });
    }

    // 1. Get current commit object
    let baseTreeSha;
    let parentCommitSha;
    try {
      const { data: refData } = await octokit.git.getRef({
        owner,
        repo,
        ref: `heads/${branch}`,
      });
      parentCommitSha = refData.object.sha;
      const { data: commitData } = await octokit.git.getCommit({
        owner,
        repo,
        commit_sha: parentCommitSha,
      });
      baseTreeSha = commitData.tree.sha;
    } catch (e) {
      // Branch might not exist, or repo is empty
      // If repo is empty, we don't have a base tree
    }

    // 2. Create Blobs and Tree
    const tree: any[] = [];
    const BATCH_SIZE = 10;
    for (let i = 0; i < filesToCommit.length; i += BATCH_SIZE) {
      const batch = filesToCommit.slice(i, i + BATCH_SIZE);
      const batchResults = await Promise.all(batch.map(async (file) => {
        const { data: blobData } = await octokit.git.createBlob({
          owner,
          repo,
          content: file.content as string,
          encoding: file.encoding,
        });
        return {
          path: file.path,
          mode: '100644' as const,
          type: 'blob' as const,
          sha: blobData.sha,
        };
      }));
      tree.push(...batchResults);
    }

    // 3. Create Tree
    const { data: treeData } = await octokit.git.createTree({
      owner,
      repo,
      tree,
      base_tree: baseTreeSha,
    });

    // 4. Create Commit
    const { data: newCommitData } = await octokit.git.createCommit({
      owner,
      repo,
      message,
      tree: treeData.sha,
      parents: parentCommitSha ? [parentCommitSha] : [],
    });

    // 5. Update Ref
    if (parentCommitSha) {
      await octokit.git.updateRef({
        owner,
        repo,
        ref: `heads/${branch}`,
        sha: newCommitData.sha,
      });
    } else {
      // Create ref if it was an empty repo
      await octokit.git.createRef({
        owner,
        repo,
        ref: `refs/heads/${branch}`,
        sha: newCommitData.sha,
      });
    }

    return NextResponse.json({ success: true, commitUrl: newCommitData.html_url });
  } catch (error: any) {
    console.error('Commit error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
