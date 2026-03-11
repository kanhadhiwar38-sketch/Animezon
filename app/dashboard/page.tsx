'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Github, LogOut, Plus, Folder, File as FileIcon, 
  UploadCloud, Archive, CheckCircle2, XCircle, Loader2,
  Search, ChevronRight, Lock, Globe, FileArchive
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';

export default function Dashboard() {
  const [user, setUser] = useState<any>(null);
  const [repos, setRepos] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRepo, setSelectedRepo] = useState<any>(null);
  const [branches, setBranches] = useState<any[]>([]);
  const [selectedBranch, setSelectedBranch] = useState('main');
  const [fileTree, setFileTree] = useState<any[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingRepo, setIsCreatingRepo] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [toast, setToast] = useState<{message: string, type: 'success'|'error'} | null>(null);

  const router = useRouter();

  useEffect(() => {
    fetchUser();
  }, []);

  useEffect(() => {
    if (user) {
      fetchRepos();
    }
  }, [user]);

  useEffect(() => {
    if (selectedRepo) {
      fetchBranches(selectedRepo.owner.login, selectedRepo.name);
    }
  }, [selectedRepo]);

  useEffect(() => {
    if (selectedRepo && selectedBranch) {
      fetchFileTree(selectedRepo.owner.login, selectedRepo.name, selectedBranch);
    }
  }, [selectedRepo, selectedBranch]);

  const showToast = (message: string, type: 'success'|'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchUser = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        router.push('/login');
      }
    } catch (error) {
      router.push('/login');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchRepos = async () => {
    try {
      const res = await fetch('/api/repos');
      if (res.ok) {
        const data = await res.json();
        setRepos(data);
      }
    } catch (error) {
      showToast('Failed to fetch repositories', 'error');
    }
  };

  const fetchBranches = async (owner: string, repo: string) => {
    try {
      const res = await fetch(`/api/repos/${owner}/${repo}/branches`);
      if (res.ok) {
        const data = await res.json();
        setBranches(data);
        if (data.length > 0 && !data.find((b: any) => b.name === selectedBranch)) {
          setSelectedBranch(data[0].name);
        }
      }
    } catch (error) {
      showToast('Failed to fetch branches', 'error');
    }
  };

  const fetchFileTree = async (owner: string, repo: string, branch: string) => {
    try {
      const res = await fetch(`/api/repos/${owner}/${repo}/tree?branch=${branch}`);
      if (res.ok) {
        const data = await res.json();
        setFileTree(data);
      } else {
        setFileTree([]);
      }
    } catch (error) {
      setFileTree([]);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
  };

  const filteredRepos = repos.filter(repo => 
    repo.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-50">
        <Loader2 className="w-8 h-8 animate-spin text-zinc-500" />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-50 overflow-hidden">
      {/* Sidebar */}
      <div className="w-80 border-r border-zinc-800 flex flex-col bg-zinc-900/50">
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="Avatar" className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-8 h-8 bg-zinc-800 rounded-full flex items-center justify-center">
                <Github className="w-5 h-5" />
              </div>
            )}
            <div className="font-medium truncate">{user?.name || user?.login}</div>
          </div>
          <button onClick={handleLogout} className="p-2 text-zinc-400 hover:text-zinc-100 rounded-lg hover:bg-zinc-800 transition-colors">
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">Repositories</h2>
            <button 
              onClick={() => setSelectedRepo('new')}
              className="p-1.5 bg-zinc-800 text-zinc-300 hover:text-zinc-50 rounded-md hover:bg-zinc-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input 
              type="text" 
              placeholder="Find a repository..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-zinc-600 focus:ring-1 focus:ring-zinc-600 transition-all"
            />
          </div>

          <div className="space-y-1">
            {filteredRepos.map(repo => (
              <button
                key={repo.id}
                onClick={() => setSelectedRepo(repo)}
                className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-3 transition-colors ${
                  selectedRepo?.id === repo.id ? 'bg-zinc-800 text-zinc-50' : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'
                }`}
              >
                {repo.private ? <Lock className="w-4 h-4 shrink-0" /> : <Globe className="w-4 h-4 shrink-0" />}
                <div className="truncate flex-1">
                  <div className="font-medium truncate">{repo.name}</div>
                  <div className="text-xs opacity-60 truncate">Updated {formatDistanceToNow(new Date(repo.updated_at))} ago</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {selectedRepo === 'new' ? (
          <CreateRepoForm 
            onCreated={(repo) => {
              setRepos([repo, ...repos]);
              setSelectedRepo(repo);
              showToast('Repository created successfully', 'success');
            }}
            onCancel={() => setSelectedRepo(null)}
          />
        ) : selectedRepo ? (
          <RepoDashboard 
            repo={selectedRepo} 
            branches={branches}
            selectedBranch={selectedBranch}
            setSelectedBranch={setSelectedBranch}
            fileTree={fileTree}
            onUploadSuccess={() => {
              showToast('Files uploaded successfully', 'success');
              fetchFileTree(selectedRepo.owner.login, selectedRepo.name, selectedBranch);
            }}
            onError={(msg: string) => showToast(msg, 'error')}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 space-y-4">
            <Github className="w-16 h-16 opacity-20" />
            <p>Select a repository or create a new one to get started.</p>
          </div>
        )}

        {/* Toast */}
        {toast && (
          <div className={`absolute bottom-6 right-6 px-4 py-3 rounded-xl flex items-center gap-3 shadow-2xl border ${
            toast.type === 'success' ? 'bg-emerald-950/80 border-emerald-900/50 text-emerald-400' : 'bg-red-950/80 border-red-900/50 text-red-400'
          }`}>
            {toast.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
            <span className="font-medium">{toast.message}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function CreateRepoForm({ onCreated, onCancel }: { onCreated: (repo: any) => void, onCancel: () => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [autoInit, setAutoInit] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/repos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description, private: isPrivate, auto_init: autoInit }),
      });
      if (res.ok) {
        const repo = await res.json();
        onCreated(repo);
      } else {
        throw new Error('Failed to create repository');
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-8">
      <div className="max-w-2xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold">Create a new repository</h1>
          <p className="text-zinc-400 mt-2">A repository contains all project files, including the revision history.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-zinc-300">Repository name *</label>
            <input 
              type="text" 
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2 focus:outline-none focus:border-zinc-600 focus:ring-1 focus:ring-zinc-600 transition-all"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-zinc-300">Description <span className="text-zinc-500 font-normal">(optional)</span></label>
            <input 
              type="text" 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2 focus:outline-none focus:border-zinc-600 focus:ring-1 focus:ring-zinc-600 transition-all"
            />
          </div>

          <div className="space-y-4 pt-4 border-t border-zinc-800">
            <label className="flex items-start gap-3 cursor-pointer group">
              <input 
                type="radio" 
                name="visibility" 
                checked={!isPrivate} 
                onChange={() => setIsPrivate(false)}
                className="mt-1 w-4 h-4 text-zinc-100 bg-zinc-900 border-zinc-700 focus:ring-zinc-600 focus:ring-offset-zinc-950"
              />
              <div>
                <div className="flex items-center gap-2 font-medium text-zinc-200 group-hover:text-zinc-50">
                  <Globe className="w-4 h-4" /> Public
                </div>
                <div className="text-sm text-zinc-500">Anyone on the internet can see this repository. You choose who can commit.</div>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer group">
              <input 
                type="radio" 
                name="visibility" 
                checked={isPrivate} 
                onChange={() => setIsPrivate(true)}
                className="mt-1 w-4 h-4 text-zinc-100 bg-zinc-900 border-zinc-700 focus:ring-zinc-600 focus:ring-offset-zinc-950"
              />
              <div>
                <div className="flex items-center gap-2 font-medium text-zinc-200 group-hover:text-zinc-50">
                  <Lock className="w-4 h-4" /> Private
                </div>
                <div className="text-sm text-zinc-500">You choose who can see and commit to this repository.</div>
              </div>
            </label>
          </div>

          <div className="space-y-4 pt-4 border-t border-zinc-800">
            <label className="flex items-center gap-3 cursor-pointer">
              <input 
                type="checkbox" 
                checked={autoInit} 
                onChange={(e) => setAutoInit(e.target.checked)}
                className="w-4 h-4 rounded text-zinc-100 bg-zinc-900 border-zinc-700 focus:ring-zinc-600 focus:ring-offset-zinc-950"
              />
              <span className="font-medium text-zinc-200">Initialize this repository with a README</span>
            </label>
          </div>

          <div className="pt-6 flex items-center gap-4">
            <button 
              type="submit" 
              disabled={isSubmitting || !name}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Create repository
            </button>
            <button 
              type="button" 
              onClick={onCancel}
              className="px-6 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function RepoDashboard({ repo, branches, selectedBranch, setSelectedBranch, fileTree, onUploadSuccess, onError }: any) {
  const [activeTab, setActiveTab] = useState<'code' | 'upload' | 'zip'>('code');

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="p-6 border-b border-zinc-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <a href={repo.owner.html_url} target="_blank" rel="noreferrer" className="text-zinc-400 hover:text-zinc-300 hover:underline">{repo.owner.login}</a>
              <span className="text-zinc-600">/</span>
              <a href={repo.html_url} target="_blank" rel="noreferrer" className="hover:text-zinc-300 hover:underline">{repo.name}</a>
            </h1>
            <span className="px-2 py-0.5 text-xs font-medium bg-zinc-800 text-zinc-400 rounded-full border border-zinc-700">
              {repo.private ? 'Private' : 'Public'}
            </span>
          </div>
        </div>
        
        {repo.description && <p className="text-zinc-400">{repo.description}</p>}

        <div className="flex items-center gap-6 pt-2">
          <div className="flex bg-zinc-900 rounded-lg p-1 border border-zinc-800">
            <button 
              onClick={() => setActiveTab('code')}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${activeTab === 'code' ? 'bg-zinc-800 text-zinc-100 shadow-sm' : 'text-zinc-400 hover:text-zinc-200'}`}
            >
              Code
            </button>
            <button 
              onClick={() => setActiveTab('upload')}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors flex items-center gap-2 ${activeTab === 'upload' ? 'bg-zinc-800 text-zinc-100 shadow-sm' : 'text-zinc-400 hover:text-zinc-200'}`}
            >
              <UploadCloud className="w-4 h-4" /> Upload Files
            </button>
            <button 
              onClick={() => setActiveTab('zip')}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors flex items-center gap-2 ${activeTab === 'zip' ? 'bg-zinc-800 text-zinc-100 shadow-sm' : 'text-zinc-400 hover:text-zinc-200'}`}
            >
              <FileArchive className="w-4 h-4" /> Extract ZIP
            </button>
          </div>

          {activeTab === 'code' && (
            <select 
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 text-zinc-300 text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-zinc-600"
            >
              {branches.map((b: any) => (
                <option key={b.name} value={b.name}>{b.name}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {activeTab === 'code' && <FileExplorer fileTree={fileTree} />}
        {activeTab === 'upload' && <FileUpload repo={repo} branch={selectedBranch} onSuccess={onUploadSuccess} onError={onError} />}
        {activeTab === 'zip' && <ZipUpload repo={repo} branch={selectedBranch} onSuccess={onUploadSuccess} onError={onError} />}
      </div>
    </div>
  );
}

function FileExplorer({ fileTree }: { fileTree: any[] }) {
  if (!fileTree || fileTree.length === 0) {
    return (
      <div className="border border-zinc-800 rounded-xl p-12 flex flex-col items-center justify-center text-zinc-500 bg-zinc-900/30">
        <Folder className="w-12 h-12 mb-4 opacity-20" />
        <p>This repository is empty.</p>
      </div>
    );
  }

  // Sort: trees (folders) first, then blobs (files)
  const sortedTree = [...fileTree].sort((a, b) => {
    if (a.type === b.type) return a.path.localeCompare(b.path);
    return a.type === 'tree' ? -1 : 1;
  });

  return (
    <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900/30">
      <div className="divide-y divide-zinc-800/50">
        {sortedTree.map((item) => (
          <div key={item.sha} className="flex items-center gap-3 px-4 py-3 hover:bg-zinc-800/50 transition-colors">
            {item.type === 'tree' ? (
              <Folder className="w-5 h-5 text-blue-400 shrink-0 fill-blue-400/20" />
            ) : (
              <FileIcon className="w-5 h-5 text-zinc-500 shrink-0" />
            )}
            <span className="text-sm font-medium text-zinc-300 truncate">{item.path}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function FileUpload({ repo, branch, onSuccess, onError }: any) {
  const [files, setFiles] = useState<File[]>([]);
  const [message, setMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      setFiles(Array.from(e.dataTransfer.files));
    }
  };

  const uploadFileInChunks = async (file: File): Promise<string> => {
    const CHUNK_SIZE = 2 * 1024 * 1024; // 2MB
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    const uploadId = uuidv4();

    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, file.size);
      const chunk = file.slice(start, end);

      const formData = new FormData();
      formData.append('uploadId', uploadId);
      formData.append('chunkIndex', i.toString());
      formData.append('totalChunks', totalChunks.toString());
      formData.append('chunk', chunk);

      const res = await fetch(`/api/repos/${repo.owner.login}/${repo.name}/upload-chunk`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Chunk upload failed');
      }

      const data = await res.json();
      if (i === totalChunks - 1) {
        return data.sha;
      }
    }
    throw new Error('Upload incomplete');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) return;
    
    setIsUploading(true);
    setUploadProgress(0);
    
    try {
      const uploadedFiles: { path: string, sha: string }[] = [];
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const sha = await uploadFileInChunks(file);
        uploadedFiles.push({
          path: file.webkitRelativePath || file.name,
          sha
        });
        setUploadProgress(Math.round(((i + 1) / files.length) * 100));
      }

      const res = await fetch(`/api/repos/${repo.owner.login}/${repo.name}/commit-blobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branch,
          message: message || `Add ${files.length} files`,
          files: uploadedFiles
        }),
      });
      
      if (res.ok) {
        setFiles([]);
        setMessage('');
        setUploadProgress(0);
        if (fileInputRef.current) fileInputRef.current.value = '';
        onSuccess();
      } else {
        const data = await res.json();
        onError(data.error || 'Commit failed');
      }
    } catch (error: any) {
      onError(error.message || 'An error occurred during upload');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-6">
      <div 
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="border-2 border-dashed border-zinc-700 rounded-2xl p-12 flex flex-col items-center justify-center text-center hover:border-zinc-500 hover:bg-zinc-900/50 transition-all cursor-pointer"
        onClick={() => fileInputRef.current?.click()}
      >
        <UploadCloud className="w-12 h-12 text-zinc-500 mb-4" />
        <h3 className="text-lg font-medium text-zinc-200">Click or drag files here</h3>
        <p className="text-sm text-zinc-500 mt-1">Support for multiple files and folders</p>
        <input 
          type="file" 
          multiple 
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden" 
          // @ts-ignore
          webkitdirectory="true"
        />
      </div>

      {files.length > 0 && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-zinc-300">{files.length} files selected</h4>
            <button type="button" onClick={() => setFiles([])} className="text-sm text-red-400 hover:text-red-300">Clear all</button>
          </div>
          <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
            {files.map((file, i) => (
              <div key={i} className="flex items-center gap-3 text-sm text-zinc-400 bg-zinc-950 px-3 py-2 rounded-lg border border-zinc-800/50">
                <FileIcon className="w-4 h-4 shrink-0" />
                <span className="truncate">{file.webkitRelativePath || file.name}</span>
                <span className="ml-auto text-xs opacity-50 shrink-0">{(file.size / 1024).toFixed(1)} KB</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <label className="block text-sm font-medium text-zinc-300">Commit message</label>
        <input 
          type="text" 
          placeholder={`Add ${files.length || 'files'}...`}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2 focus:outline-none focus:border-zinc-600 focus:ring-1 focus:ring-zinc-600 transition-all"
        />
      </div>

      {isUploading && uploadProgress > 0 && (
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-zinc-400">
            <span>Uploading...</span>
            <span>{uploadProgress}%</span>
          </div>
          <div className="w-full bg-zinc-800 rounded-full h-2">
            <div className="bg-emerald-500 h-2 rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
          </div>
        </div>
      )}

      <button 
        type="submit" 
        disabled={isUploading || files.length === 0}
        className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isUploading && <Loader2 className="w-5 h-5 animate-spin" />}
        {isUploading ? 'Committing to GitHub...' : 'Commit changes'}
      </button>
    </form>
  );
}

function ZipUpload({ repo, branch, onSuccess, onError }: any) {
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [zipSessionId, setZipSessionId] = useState<string | null>(null);
  const [extractedFiles, setExtractedFiles] = useState<any[]>([]);
  const [excludedFiles, setExcludedFiles] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.name.endsWith('.zip')) {
        onError('Please select a .zip file');
        return;
      }
      setZipFile(file);
      await extractZip(file);
    }
  };

  const extractZip = async (file: File) => {
    setIsExtracting(true);
    
    try {
      const CHUNK_SIZE = 2 * 1024 * 1024; // 2MB
      const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
      const uploadId = uuidv4();

      let finalData = null;

      for (let i = 0; i < totalChunks; i++) {
        const start = i * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        const formData = new FormData();
        formData.append('uploadId', uploadId);
        formData.append('chunkIndex', i.toString());
        formData.append('totalChunks', totalChunks.toString());
        formData.append('chunk', chunk);

        const res = await fetch('/api/zip/upload-chunk', {
          method: 'POST',
          body: formData,
        });
        
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Chunk upload failed');
        }

        const data = await res.json();
        if (i === totalChunks - 1) {
          finalData = data;
        }
      }

      if (finalData) {
        setZipSessionId(finalData.sessionId);
        setExtractedFiles(finalData.fileTree);
        setExcludedFiles([]);
      } else {
        throw new Error('Extraction failed');
      }
    } catch (error: any) {
      onError(error.message || 'An error occurred during extraction');
      setZipFile(null);
    } finally {
      setIsExtracting(false);
    }
  };

  const toggleFile = (path: string) => {
    if (excludedFiles.includes(path)) {
      setExcludedFiles(excludedFiles.filter(p => p !== path));
    } else {
      setExcludedFiles([...excludedFiles, path]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zipSessionId) return;
    
    setIsUploading(true);
    const formData = new FormData();
    formData.append('branch', branch);
    formData.append('message', message || `Extract and add files from ${zipFile?.name}`);
    formData.append('zipSessionId', zipSessionId);
    formData.append('excludedFiles', JSON.stringify(excludedFiles));

    try {
      const res = await fetch(`/api/repos/${repo.owner.login}/${repo.name}/commit`, {
        method: 'POST',
        body: formData,
      });
      
      if (res.ok) {
        setZipFile(null);
        setZipSessionId(null);
        setExtractedFiles([]);
        setMessage('');
        if (fileInputRef.current) fileInputRef.current.value = '';
        onSuccess();
      } else {
        const data = await res.json();
        onError(data.error || 'Commit failed');
      }
    } catch (error) {
      onError('An error occurred during commit');
    } finally {
      setIsUploading(false);
    }
  };

  if (!zipFile) {
    return (
      <div className="max-w-2xl mx-auto">
        <div 
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
              const file = e.dataTransfer.files[0];
              if (file.name.endsWith('.zip')) {
                setZipFile(file);
                extractZip(file);
              } else {
                onError('Please select a .zip file');
              }
            }
          }}
          className="border-2 border-dashed border-zinc-700 rounded-2xl p-12 flex flex-col items-center justify-center text-center hover:border-zinc-500 hover:bg-zinc-900/50 transition-all cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <Archive className="w-12 h-12 text-zinc-500 mb-4" />
          <h3 className="text-lg font-medium text-zinc-200">Upload a ZIP file</h3>
          <p className="text-sm text-zinc-500 mt-1">We&apos;ll extract it and preserve the folder structure</p>
          <input 
            type="file" 
            accept=".zip"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden" 
          />
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-zinc-800 rounded-lg flex items-center justify-center">
            <Archive className="w-5 h-5 text-zinc-300" />
          </div>
          <div>
            <h4 className="font-medium text-zinc-200">{zipFile.name}</h4>
            <p className="text-xs text-zinc-500">{(zipFile.size / (1024 * 1024)).toFixed(2)} MB</p>
          </div>
        </div>
        <button 
          type="button" 
          onClick={() => { setZipFile(null); setZipSessionId(null); setExtractedFiles([]); }}
          className="text-sm text-zinc-400 hover:text-zinc-200"
        >
          Change file
        </button>
      </div>

      {isExtracting ? (
        <div className="flex flex-col items-center justify-center py-12 text-zinc-500 space-y-4 border border-zinc-800 rounded-xl bg-zinc-900/30">
          <Loader2 className="w-8 h-8 animate-spin" />
          <p>Extracting files...</p>
        </div>
      ) : (
        <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900/30">
          <div className="p-4 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between">
            <h4 className="font-medium text-zinc-300">Extracted Files Preview</h4>
            <span className="text-sm text-zinc-500">
              {extractedFiles.length - excludedFiles.length} of {extractedFiles.length} selected
            </span>
          </div>
          <div className="max-h-96 overflow-y-auto divide-y divide-zinc-800/50">
            {extractedFiles.map((file, i) => (
              <label key={i} className={`flex items-center gap-3 px-4 py-2 hover:bg-zinc-800/50 transition-colors cursor-pointer ${excludedFiles.includes(file.path) ? 'opacity-50' : ''}`}>
                <input 
                  type="checkbox" 
                  checked={!excludedFiles.includes(file.path)}
                  onChange={() => toggleFile(file.path)}
                  className="w-4 h-4 rounded text-zinc-100 bg-zinc-900 border-zinc-700 focus:ring-zinc-600 focus:ring-offset-zinc-950"
                />
                <FileIcon className="w-4 h-4 text-zinc-500 shrink-0" />
                <span className="text-sm font-medium text-zinc-300 truncate flex-1">{file.path}</span>
                <span className="text-xs text-zinc-500 shrink-0">{(file.size / 1024).toFixed(1)} KB</span>
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <label className="block text-sm font-medium text-zinc-300">Commit message</label>
        <input 
          type="text" 
          placeholder={`Extract and add files from ${zipFile.name}`}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2 focus:outline-none focus:border-zinc-600 focus:ring-1 focus:ring-zinc-600 transition-all"
        />
      </div>

      <button 
        type="submit" 
        disabled={isUploading || isExtracting || !zipSessionId || extractedFiles.length === excludedFiles.length}
        className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isUploading && <Loader2 className="w-5 h-5 animate-spin" />}
        {isUploading ? 'Committing to GitHub...' : 'Commit extracted files'}
      </button>
    </form>
  );
}
