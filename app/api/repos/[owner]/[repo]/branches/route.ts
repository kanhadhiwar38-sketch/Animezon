import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { Octokit } from '@octokit/rest';

export async function GET(request: Request, { params }: { params: Promise<{ owner: string; repo: string }> }) {
  const session = await getSession();
  if (!session.githubToken) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { owner, repo } = await params;
  const octokit = new Octokit({ auth: session.githubToken });

  try {
    const { data } = await octokit.repos.listBranches({
      owner,
      repo,
      per_page: 100,
    });
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
