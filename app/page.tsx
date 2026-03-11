import { Github } from 'lucide-react';
import Link from 'next/link';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 text-zinc-50 p-4">
      <div className="max-w-md w-full text-center space-y-8">
        <div className="space-y-4">
          <div className="mx-auto w-16 h-16 bg-zinc-900 rounded-2xl flex items-center justify-center border border-zinc-800 shadow-xl">
            <Github className="w-8 h-8 text-zinc-100" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight">GitDash</h1>
          <p className="text-zinc-400 text-lg">
            Create repositories, upload files, and extract ZIPs directly from your browser.
          </p>
        </div>
        
        <div className="pt-4">
          <Link 
            href="/login"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-zinc-100 text-zinc-900 font-medium rounded-xl hover:bg-zinc-200 transition-colors w-full sm:w-auto"
          >
            <Github className="w-5 h-5" />
            Continue with GitHub
          </Link>
        </div>

        <div className="text-sm text-zinc-500">
          <p>By continuing, you agree to our Terms of Service and Privacy Policy.</p>
        </div>
      </div>
    </main>
  );
}
