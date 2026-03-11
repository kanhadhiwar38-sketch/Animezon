import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { Octokit } from '@octokit/rest';

export async function GET(request: Request, { params }: { params: Promise<{ owner: string; repo: string }> }) {
  const session = await getSession();
  if (!session.githubToken) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const branch = searchParams.get('branch') || 'main';

  const { owner, repo } = await params;
  const octokit = new Octokit({ auth: session.githubToken });

  try {
    const { data: branchData } = await octokit.repos.getBranch({
      owner,
      repo,
      branch,
    });

    const { data: treeData } = await octokit.git.getTree({
      owner,
      repo,
      tree_sha: branchData.commit.sha,
      recursive: '1',
    });

    return NextResponse.json(treeData.tree);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
