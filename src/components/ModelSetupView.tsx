import { useEffect, useState } from 'react';
import { Check, Copy, Database, Cpu, FileCode2 } from 'lucide-react';
import type { EngineHealth } from '../types';

interface ReferenceFile {
  name: string;
  content: string;
}

interface ModelSetupViewProps {
  health: EngineHealth | null;
}

export function ModelSetupView({ health }: ModelSetupViewProps) {
  const [files, setFiles] = useState<ReferenceFile[]>([]);
  const [activeFile, setActiveFile] = useState<string>('README.md');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/reference-files')
      .then((res) => res.json())
      .then((data: { files?: ReferenceFile[] }) => {
        if (!active || !data.files) return;
        setFiles(data.files);
        if (data.files.length > 0 && !data.files.some((f) => f.name === 'README.md')) {
          setActiveFile(data.files[0].name);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const currentFile = files.find((f) => f.name === activeFile) ?? files[0];

  const handleCopy = async () => {
    if (!currentFile) return;
    await navigator.clipboard.writeText(currentFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[#111C15]">
          Model &amp; Setup
        </h1>
        <p className="text-sm text-[#52635A]">
          Active live inference configuration and full reference source code for the Python FastAPI + PyTorch EfficientNet-B0 backend.
        </p>
      </div>

      {/* Transparent Runtime Architecture Summary */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <section className="rounded-xl border border-[#DCE4DE] bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#166534]">
            <Cpu className="h-4 w-4" />
            Active Inference Engine
          </div>
          <p className="text-sm font-semibold text-[#111C15]">
            {health?.activeEngine ?? 'Gemini Vision (gemini-helium)'}
          </p>
          <p className="text-xs leading-relaxed text-[#52635A]">
            {health?.geminiConfigured
              ? 'Connected server-side for live produce identification, Fresh/Rotten classification, and spatial attention regions.'
              : 'GEMINI_API_KEY is not configured yet on the server. Add it in Settings > Secrets to run live classification.'}
          </p>
        </section>

        <section className="rounded-xl border border-[#DCE4DE] bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#166534]">
            <Database className="h-4 w-4" />
            Persistent Storage
          </div>
          <p className="text-sm font-semibold text-[#111C15]">
            {health?.database ?? 'SQLite (data/freshvision.sqlite)'}
          </p>
          <p className="text-xs leading-relaxed text-[#52635A]">
            Every inspection record, confidence score, Grad-CAM attention map, and image thumbnail is persisted with parameterized SQL queries.
          </p>
        </section>

        <section className="rounded-xl border border-[#DCE4DE] bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#166534]">
            <FileCode2 className="h-4 w-4" />
            Local Training Target
          </div>
          <p className="text-sm font-semibold text-[#111C15]">
            EfficientNet-B0 + PyTorch Grad-CAM
          </p>
          <p className="text-xs leading-relaxed text-[#52635A]">
            Because a local PyTorch GPU checkpoint is not hosted in this Node.js preview environment, complete FastAPI + EfficientNet-B0 source code is bundled below.
          </p>
        </section>
      </div>

      {/* Reference Python Backend Code Browser */}
      {files.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-[#DCE4DE] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6EDE8] bg-[#F8FAF8] px-5 py-3">
            <div className="flex flex-wrap items-center gap-1">
              {files.map((file) => (
                <button
                  key={file.name}
                  type="button"
                  onClick={() => setActiveFile(file.name)}
                  className={`rounded-md px-3 py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
                    activeFile === file.name
                      ? 'bg-white text-[#111C15] font-semibold shadow-sm border border-[#D4DFD7]'
                      : 'text-[#52635A] hover:text-[#111C15]'
                  }`}
                >
                  {file.name}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D4DFD7] bg-white px-3 py-1.5 text-xs font-medium text-[#213328] hover:bg-[#F1F5F2] whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#15803D]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy File
                </>
              )}
            </button>
          </div>

          <pre className="max-h-[480px] overflow-auto bg-[#0F1912] p-5 font-mono text-xs leading-relaxed text-[#E3EFE6]">
            <code>{currentFile?.content ?? ''}</code>
          </pre>
        </section>
      )}
    </div>
  );
}
