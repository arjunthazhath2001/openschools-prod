"use client";

import { useState, useEffect, useRef, useCallback } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

const inputCls  = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500";
const selectCls = `${inputCls} cursor-pointer [color-scheme:dark]`;

// ─── Types ────────────────────────────────────────────────────────────────────

interface Syllabus {
  id:             number;
  container_slug: string;
  title:          string;
  institution:    { name: string };
  country:        { name: string };
  subject:        { name: string };
}

interface UploadLogEntry {
  id:             number;
  supermemory_id: string;
  filename:       string;
  file_type:      string;
  container_slug: string;
  uploaded_at:    string;
}

interface MemoryDoc {
  id:            string;
  title:         string;
  status:        string;
  type:          string;
  createdAt:     string;
  containerTags: string[];
}

type FileFormat = "pdf" | "docx" | "jpg";

const FORMAT_CONFIG: Record<FileFormat, { label: string; accept: string; mime: string; icon: string }> = {
  pdf:  { label: "PDF",  accept: ".pdf",        mime: "application/pdf",       icon: "📄" },
  docx: { label: "DOCX", accept: ".docx",        mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", icon: "📝" },
  jpg:  { label: "JPG",  accept: ".jpg,.jpeg",   mime: "image/jpeg",            icon: "🖼️" },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  const cls =
    s === "done"       ? "border-green-800 text-green-400 bg-green-950/30"    :
    s === "extracting" ? "border-yellow-700 text-yellow-400 bg-yellow-950/30" :
    s === "processing" ? "border-blue-800 text-blue-400 bg-blue-950/30"       :
    s === "failed"     ? "border-red-800 text-red-400 bg-red-950/30"          :
                         "border-gray-700 text-gray-400";
  return (
    <span className={`text-xs px-1.5 py-0.5 rounded border font-medium capitalize ${cls}`}>
      {status}
    </span>
  );
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DocumentsPage() {
  // Syllabi
  const [syllabi,      setSyllabi]      = useState<Syllabus[]>([]);
  const [loadingSyl,   setLoadingSyl]   = useState(true);
  const [selectedSlug, setSelectedSlug] = useState("");
  const [sylSearch,    setSylSearch]    = useState("");

  // Supermemory document list
  const [smDocs,        setSmDocs]        = useState<MemoryDoc[]>([]);
  const [loadingSmDocs, setLoadingSmDocs] = useState(false);
  const [smDocsTotal,   setSmDocsTotal]   = useState(0);
  const [smDocsError,   setSmDocsError]   = useState<string | null>(null);

  // Persistent upload log (from DB)
  const [uploadLog,        setUploadLog]        = useState<UploadLogEntry[]>([]);
  const [loadingUploadLog, setLoadingUploadLog] = useState(false);

  // Delete state
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // File state
  const [format,  setFormat]  = useState<FileFormat>("pdf");
  const [files,   setFiles]   = useState<File[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  // Upload progress
  const [uploading,      setUploading]      = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(null);
  const [error,          setError]          = useState<string | null>(null);

  // Load syllabi on mount
  useEffect(() => {
    fetch(`${API}/academic/syllabi`)
      .then((r) => r.json()).then(setSyllabi)
      .catch(() => setError("Failed to load syllabi"))
      .finally(() => setLoadingSyl(false));
  }, []);

  const loadSmDocs = useCallback((slug: string) => {
    if (!slug) { setSmDocs([]); setSmDocsTotal(0); return; }
    setLoadingSmDocs(true); setSmDocsError(null);
    fetch(`${API}/documents?slug=${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((data) => { setSmDocs(data.memories ?? []); setSmDocsTotal(data.pagination?.totalItems ?? 0); })
      .catch(() => setSmDocsError("Failed to fetch from Supermemory"))
      .finally(() => setLoadingSmDocs(false));
  }, []);

  const loadUploadLog = useCallback((slug: string) => {
    if (!slug) { setUploadLog([]); return; }
    setLoadingUploadLog(true);
    fetch(`${API}/documents/log?slug=${encodeURIComponent(slug)}`)
      .then((r) => r.json()).then(setUploadLog)
      .catch(() => {})
      .finally(() => setLoadingUploadLog(false));
  }, []);

  function handleSelectSlug(slug: string) {
    setSelectedSlug(slug);
    loadSmDocs(slug);
    loadUploadLog(slug);
  }

  function handleFormatChange(f: FileFormat) {
    setFormat(f); setFiles([]);
    if (fileRef.current) fileRef.current.value = "";
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFiles(Array.from(e.target.files ?? []));
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault(); setError(null);
    if (!selectedSlug)      { setError("Select a syllabus first"); return; }
    if (files.length === 0) { setError("Select at least one file"); return; }

    setUploading(true);
    setUploadProgress({ current: 0, total: files.length });
    const cfg = FORMAT_CONFIG[format];

    const existingFilenames = new Set(uploadLog.map((e) => e.filename));
    const skipped: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i]!;
      setUploadProgress({ current: i + 1, total: files.length });

      if (existingFilenames.has(file.name)) {
        skipped.push(file.name);
        continue;
      }

      try {
        const form = new FormData();
        form.append("file", file, file.name);
        form.append("slug", selectedSlug);
        const res = await fetch(`${API}/documents/upload`, { method: "POST", body: form });
        if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error((b as any).message ?? `Error ${res.status}`); }
        await res.json();
      } catch (err: any) {
        setError((prev) => prev ? `${prev}\n${file.name}: ${err.message}` : `${file.name}: ${err.message}`);
      }
    }

    if (skipped.length > 0) {
      const msg = `Skipped ${skipped.length} already-uploaded file${skipped.length !== 1 ? "s" : ""}:\n${skipped.join("\n")}`;
      setError((prev) => prev ? `${prev}\n\n${msg}` : msg);
    }

    setFiles([]);
    if (fileRef.current) fileRef.current.value = "";
    setUploading(false);
    setUploadProgress(null);

    // Refresh both lists
    loadSmDocs(selectedSlug);
    loadUploadLog(selectedSlug);
  }

  async function deleteDoc(id: string) {
    if (!confirm("Delete this document from Supermemory? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`${API}/documents/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error((b as any).message ?? `Error ${res.status}`); }
      setSmDocs((p) => p.filter((d) => d.id !== id));
      setSmDocsTotal((p) => Math.max(0, p - 1));
    } catch (err: any) {
      setError(err.message ?? "Delete failed");
    } finally {
      setDeletingId(null);
    }
  }

  const sylSearchLower = sylSearch.toLowerCase();
  const filteredSyl    = sylSearch
    ? syllabi.filter((s) =>
        s.container_slug.toLowerCase().includes(sylSearchLower) ||
        s.title.toLowerCase().includes(sylSearchLower) ||
        s.subject.name.toLowerCase().includes(sylSearchLower)
      )
    : syllabi;

  const selectedSyl    = syllabi.find((s) => s.container_slug === selectedSlug);
  const cfg            = FORMAT_CONFIG[format];
  const processingDocs = smDocs.filter((d) => d.status.toLowerCase() !== "done");

  // Build lookup map: supermemory_id → original filename (from our DB log)
  const idToFilename = new Map(uploadLog.map((e) => [e.supermemory_id, e.filename]));

  return (
    <div className="flex flex-col h-full gap-4">

      <div className="flex-shrink-0">
        <h1 className="text-2xl font-bold text-white">Documents</h1>
        <p className="text-sm text-gray-500 mt-1">Upload PDF, DOCX, or JPG files to Supermemory, tagged by syllabus</p>
      </div>

      {error && (
        <div className="flex items-center justify-between px-4 py-3 bg-red-950 border border-red-800 text-red-400 text-sm rounded-lg flex-shrink-0 whitespace-pre-wrap">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4 flex-shrink-0">✕</button>
        </div>
      )}

      <div className="flex gap-4 flex-1 min-h-0">

        {/* Left: Syllabus selector */}
        <div className="flex flex-col w-72 flex-shrink-0 bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-800 flex-shrink-0 space-y-2">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Select Syllabus</p>
            <input
              type="text"
              value={sylSearch}
              onChange={(e) => setSylSearch(e.target.value)}
              placeholder="Search by subject, class…"
              className="w-full bg-gray-800 border border-gray-700 rounded px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-600">{filteredSyl.length} of {syllabi.length} shown</p>
          </div>
          {loadingSyl ? (
            <p className="text-xs text-gray-600 p-4">Loading syllabi...</p>
          ) : (
            <ul className="flex-1 overflow-y-auto divide-y divide-gray-800">
              {filteredSyl.map((s) => (
                <li key={s.id} onClick={() => handleSelectSlug(s.container_slug)}
                  className={`px-3 py-2.5 cursor-pointer transition-colors border-l-2 ${
                    selectedSlug === s.container_slug ? "border-blue-500 bg-blue-950/30" : "border-transparent hover:bg-gray-800/50"
                  }`}
                >
                  <div className="text-xs font-mono text-gray-500 truncate">{s.container_slug}</div>
                  <div className="text-xs text-gray-400 mt-0.5 truncate">{s.title || "—"}</div>
                  <div className="text-xs text-gray-600 mt-0.5 truncate">
                    <span className="text-blue-400/70">{s.institution.name}</span>
                    <span className="mx-1">·</span>{s.subject.name}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Right: upload + lists */}
        <div className="flex flex-col flex-1 min-w-0 gap-4 overflow-y-auto">

          {/* Upload card */}
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 flex-shrink-0">
            {!selectedSlug ? (
              <div className="flex items-center justify-center h-32 text-gray-600">
                <p className="text-sm">← Select a syllabus to get started</p>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-5 pb-4 border-b border-gray-800">
                  <span className="text-xs text-gray-500">Container:</span>
                  <span className="text-xs font-mono bg-gray-800 text-blue-300 px-2 py-1 rounded">{selectedSlug}</span>
                  {selectedSyl && <span className="text-xs text-gray-600 truncate">{selectedSyl.institution.name} · {selectedSyl.country.name} · {selectedSyl.subject.name}</span>}
                </div>

                <form onSubmit={handleUpload} className="space-y-5">
                  <div>
                    <p className="text-xs text-gray-500 mb-2">File format</p>
                    <div className="flex gap-2">
                      {(Object.entries(FORMAT_CONFIG) as [FileFormat, typeof FORMAT_CONFIG[FileFormat]][]).map(([key, c]) => (
                        <button key={key} type="button" onClick={() => handleFormatChange(key)}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                            format === key ? "border-blue-600 bg-blue-950/40 text-blue-300" : "border-gray-700 text-gray-500 hover:border-gray-600 hover:text-gray-300"
                          }`}
                        >
                          <span>{c.icon}</span><span>{c.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <input ref={fileRef} type="file" accept={cfg.accept} multiple className="hidden" onChange={handleFileChange} />
                    <div onClick={() => !uploading && fileRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                        uploading ? "border-blue-700 bg-blue-950/20 cursor-not-allowed"
                          : files.length > 0 ? "border-blue-700 bg-blue-950/20 cursor-pointer"
                          : "border-gray-700 hover:border-gray-600 cursor-pointer"
                      }`}
                    >
                      {uploading && uploadProgress ? (
                        <>
                          <p className="text-2xl mb-2">⏳</p>
                          <p className="text-sm text-blue-300 font-medium">Uploading {uploadProgress.current} of {uploadProgress.total}…</p>
                          <div className="mt-3 w-full max-w-xs mx-auto bg-gray-800 rounded-full h-1.5">
                            <div className="bg-blue-500 h-1.5 rounded-full transition-all" style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }} />
                          </div>
                          <p className="text-xs text-gray-600 mt-2">{Math.round((uploadProgress.current / uploadProgress.total) * 100)}%</p>
                        </>
                      ) : files.length > 0 ? (
                        <>
                          <p className="text-2xl mb-2">{cfg.icon}</p>
                          <p className="text-sm text-gray-200 font-medium">{files.length} {cfg.label} file{files.length !== 1 ? "s" : ""} selected</p>
                          <ul className="mt-2 space-y-0.5">
                            {files.slice(0, 5).map((f, i) => <li key={i} className="text-xs text-gray-500 truncate max-w-xs mx-auto">{f.name}</li>)}
                            {files.length > 5 && <li className="text-xs text-gray-600">…and {files.length - 5} more</li>}
                          </ul>
                          <p className="text-xs text-gray-600 mt-2">Click to change selection</p>
                        </>
                      ) : (
                        <>
                          <p className="text-3xl mb-3">{cfg.icon}</p>
                          <p className="text-sm text-gray-400">Click to select <strong className="text-gray-200">{cfg.label}</strong> files</p>
                          <p className="text-xs text-gray-600 mt-1">Hold Ctrl / ⌘ or Shift to select multiple · Max 50 MB each</p>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    {files.length > 0 && !uploading && (
                      <p className="text-xs text-gray-500">{files.length} file{files.length !== 1 ? "s" : ""} · sent one by one to Supermemory</p>
                    )}
                    <div className="ml-auto">
                      <button type="submit" disabled={uploading || files.length === 0}
                        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-sm font-medium rounded-lg transition-colors"
                      >
                        {uploading ? `Uploading ${uploadProgress?.current ?? 0}/${uploadProgress?.total ?? 0}…`
                          : files.length > 1 ? `Upload ${files.length} files to Supermemory`
                          : `Upload ${cfg.label} to Supermemory`}
                      </button>
                    </div>
                  </div>
                </form>
              </>
            )}
          </div>

          {/* Supermemory document list — cross-referenced with upload log */}
          {selectedSlug && (
            <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex-shrink-0">
              <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Supermemory — {selectedSlug}</p>
                  {!loadingSmDocs && !smDocsError && (
                    <p className="text-xs text-gray-600 mt-0.5">
                      {smDocsTotal} document{smDocsTotal !== 1 ? "s" : ""} total
                      {processingDocs.length > 0 && <span className="text-yellow-500 ml-2">· {processingDocs.length} still processing</span>}
                    </p>
                  )}
                </div>
                <button onClick={() => { loadSmDocs(selectedSlug); loadUploadLog(selectedSlug); }} disabled={loadingSmDocs}
                  className="text-xs px-2.5 py-1 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-400 rounded transition-colors disabled:opacity-40"
                >
                  {loadingSmDocs ? "Loading..." : "Refresh"}
                </button>
              </div>

              {smDocsError ? (
                <p className="text-xs text-red-400 p-4">{smDocsError}</p>
              ) : loadingSmDocs ? (
                <p className="text-xs text-gray-600 p-4">Fetching from Supermemory…</p>
              ) : smDocs.length === 0 ? (
                <p className="text-xs text-gray-600 p-4">No documents in this container yet.</p>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-800 bg-gray-800/30">
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Extracted Title</th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Original Filename</th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Status</th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Supermemory ID</th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Uploaded</th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {smDocs.map((d) => {
                      const originalName = idToFilename.get(d.id);
                      const isProcessing = d.status.toLowerCase() !== "done";
                      return (
                        <tr key={d.id} className={`border-b border-gray-800 ${isProcessing ? "bg-yellow-950/10" : ""}`}>
                          <td className="px-4 py-3 max-w-[240px]">
                            {d.title
                              ? <span className="text-xs text-gray-200 break-words">{d.title}</span>
                              : <span className="text-xs text-gray-600 italic">Not yet extracted</span>
                            }
                          </td>
                          <td className="px-4 py-3">
                            {originalName
                              ? <span className="text-xs font-mono text-blue-300">{originalName}</span>
                              : <span className="text-xs text-gray-600 italic">—</span>
                            }
                          </td>
                          <td className="px-4 py-3"><StatusBadge status={d.status} /></td>
                          <td className="px-4 py-3 text-xs font-mono text-gray-600 max-w-[140px] truncate">{d.id}</td>
                          <td className="px-4 py-3 text-xs text-gray-500">{fmtDate(d.createdAt)}</td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => deleteDoc(d.id)}
                              disabled={deletingId === d.id}
                              className="text-xs px-2 py-0.5 rounded border border-red-800 text-red-400 hover:bg-red-950 transition-colors disabled:opacity-40"
                            >
                              {deletingId === d.id ? "..." : "Delete"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* Persistent Upload Log (from DB) */}
          {selectedSlug && uploadLog.length > 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex-shrink-0">
              <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Upload Log — all time</p>
                  <p className="text-xs text-gray-600 mt-0.5">{uploadLog.length} file{uploadLog.length !== 1 ? "s" : ""} recorded in database</p>
                </div>
              </div>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-800/30">
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Filename</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Type</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Supermemory ID</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Uploaded At</th>
                  </tr>
                </thead>
                <tbody>
                  {uploadLog.map((e) => (
                    <tr key={e.id} className="border-b border-gray-800 hover:bg-gray-800/20">
                      <td className="px-4 py-2.5 text-xs font-mono text-blue-300">{e.filename}</td>
                      <td className="px-4 py-2.5 text-xs text-gray-500">{e.file_type}</td>
                      <td className="px-4 py-2.5 text-xs font-mono text-gray-600 max-w-[200px] truncate">{e.supermemory_id}</td>
                      <td className="px-4 py-2.5 text-xs text-gray-500">
                        {new Date(e.uploaded_at).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
