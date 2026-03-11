import { getIronSession } from 'iron-session';
import { cookies } from 'next/headers';

export interface SessionData {
  githubToken?: string;
  user?: {
    login: string;
    avatarUrl: string;
    name: string;
  };
}

export const sessionOptions = {
  password: process.env.SESSION_SECRET || 'complex_password_at_least_32_characters_long_for_dev_only',
  cookieName: 'gitdash_session',
  cookieOptions: {
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'none' as const,
    httpOnly: true,
  },
};

export async function getSession() {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, sessionOptions);
}
