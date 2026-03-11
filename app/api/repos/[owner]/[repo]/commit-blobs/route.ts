import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { Octokit } from '@octokit/rest';

export async function POST(request: Request, { params }: { params: Promise<{ owner: string; repo: string }> }) {
  const session = await getSession();
  if (!session.githubToken) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { owner, repo } = await params;
  const octokit = new Octokit({ auth: session.githubToken });

  try {
    const { branch, message, files } = await request.json();

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'No files to commit' }, { status: 400 });
    }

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
      // Branch might not exist
    }

    const tree = files.map((file: any) => ({
      path: file.path,
      mode: '100644' as const,
      type: 'blob' as const,
      sha: file.sha,
    }));

    const { data: treeData } = await octokit.git.createTree({
      owner,
      repo,
      tree,
      base_tree: baseTreeSha,
    });

    const { data: newCommitData } = await octokit.git.createCommit({
      owner,
      repo,
      message,
      tree: treeData.sha,
      parents: parentCommitSha ? [parentCommitSha] : [],
    });

    if (parentCommitSha) {
      await octokit.git.updateRef({
        owner,
        repo,
        ref: `heads/${branch}`,
        sha: newCommitData.sha,
      });
    } else {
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
