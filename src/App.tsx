import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Terminal, 
  FileText, 
  CheckCircle2, 
  Loader2, 
  AlertCircle, 
  HelpCircle,
  Server,
  Layers,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';

interface AgentState {
  id: string;
  name: string;
  role: string;
  status: 'idle' | 'executing' | 'completed' | 'failed';
  log: string;
  progress: number;
}

export default function App() {
  const [question, setQuestion] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [apiKeyStatus, setApiKeyStatus] = useState<'configured' | 'missing'>('missing');
  const [logs, setLogs] = useState<string[]>([]);
  const [modelUsed, setModelUsed] = useState<string>('');
  const [finalReport, setFinalReport] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  
  const [agents, setAgents] = useState<AgentState[]>([
    {
      id: 'research',
      name: 'Research Agent',
      role: 'Subject Matter Expert / Info Gatherer',
      status: 'idle',
      log: 'Waiting to analyze query...',
      progress: 0
    },
    {
      id: 'summarizer',
      name: 'Summarizer Agent',
      role: 'Condensation & Structure Specialist',
      status: 'idle',
      log: 'Waiting for Research Agent output...',
      progress: 0
    },
    {
      id: 'factchecker',
      name: 'Fact Checker Agent',
      role: 'LLM-Based Fact Checker & Reviewer',
      status: 'idle',
      log: 'Waiting for Summarizer Agent output...',
      progress: 0
    },
    {
      id: 'report',
      name: 'Report Generator Agent',
      role: 'Technical Writer / Markdown Formatter',
      status: 'idle',
      log: 'Waiting for Fact Checker Agent output...',
      progress: 0
    }
  ]);

  // Check backend status on mount
  useEffect(() => {
    checkBackend();
  }, []);

  const checkBackend = async () => {
    try {
      setBackendStatus('checking');
      const res = await fetch('http://localhost:8000/');
      if (res.ok) {
        const data = await res.json();
        setBackendStatus('online');
        setApiKeyStatus(data.api_key_status);
      } else {
        setBackendStatus('offline');
      }
    } catch (e) {
      setBackendStatus('offline');
    }
  };

  const handleStartResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    setIsExecuting(true);
    setErrorMessage('');
    setFinalReport('');
    setModelUsed('');
    setLogs(['[SYSTEM] Initializing client-server connection...', '[SYSTEM] Verification: Resetting all agents in the swarm...']);
    
    // Reset agent states
    setAgents(prev => prev.map(agent => ({
      ...agent,
      status: 'idle',
      log: agent.id === 'research' ? 'Waiting to analyze query...' : `Waiting for previous agent...`,
      progress: 0
    })));

    try {
      // 1. Research Agent starts
      updateAgent('research', 'executing', 'Analyzing core concepts & gathering details...', 30);
      
      const response = await fetch('http://localhost:8000/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question })
      });

      const data = await response.json();
      
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to complete research execution.');
      }

      // Add backend execution logs
      if (data.logs && Array.isArray(data.logs)) {
        setLogs(prev => [...prev, ...data.logs]);
      }
      
      setModelUsed(data.model_used || 'Gemini');
      setFinalReport(data.steps.report || '');

      // Successfully ran sequentially, update the agent UI stages
      updateAgent('research', 'completed', `Completed. Raw data: ${data.steps.research.substring(0, 100)}...`, 100);
      
      updateAgent('summarizer', 'completed', `Completed. Condensing and structuring completed.`, 100);
      
      updateAgent('factchecker', 'completed', `Completed. Claims verified internally using LLM memory.`, 100);
      
      updateAgent('report', 'completed', `Completed. Final markdown formatted report generated.`, 100);

      setLogs(prev => [
        ...prev,
        `[PIPELINE SUCCESS] Sequential multi-agent pipeline completed successfully using ${data.model_used}.`
      ]);

    } catch (err: any) {
      setErrorMessage(err.message || 'An unexpected error occurred.');
      setLogs(prev => [...prev, `[PIPELINE FAILURE] Error: ${err.message || 'Execution halted.'}`]);
      
      // Determine which agent failed
      setAgents(prev => prev.map(agent => {
        if (agent.status === 'executing') {
          return { ...agent, status: 'failed', log: 'Failed during API call.' };
        }
        return agent;
      }));
    } finally {
      setIsExecuting(false);
    }
  };

  const updateAgent = (id: string, status: 'idle' | 'executing' | 'completed' | 'failed', log: string, progress: number) => {
    setAgents(prev => prev.map(agent => {
      if (agent.id === id) {
        return { ...agent, status, log, progress };
      }
      // If we completed one, set the next to executing to show simulated forward movement in UI
      if (id === 'research' && status === 'completed' && agent.id === 'summarizer') {
        return { ...agent, status: 'executing', log: 'Processing Research Agent output...', progress: 50 };
      }
      if (id === 'summarizer' && status === 'completed' && agent.id === 'factchecker') {
        return { ...agent, status: 'executing', log: 'Reviewing summary structure & facts...', progress: 50 };
      }
      if (id === 'factchecker' && status === 'completed' && agent.id === 'report') {
        return { ...agent, status: 'executing', log: 'Assembling document sections...', progress: 50 };
      }
      return agent;
    }));
  };

  return (
    <div className="bg-[#09090b] text-[#fafafa] font-sans min-h-screen flex flex-col">
      {/* Header */}
      <header className="h-16 border-b border-[#27272a] flex items-center justify-between px-8 bg-[#09090b]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-3.5 h-3.5 rounded-full bg-blue-500 shadow-[0_0_12px_rgba(59,130,246,0.8)] animate-pulse"></div>
          <h1 className="text-sm font-semibold tracking-wider uppercase text-white">Swarm AI Research Assistant</h1>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono">
          {/* Backend Status indicator */}
          <div className="flex items-center gap-2 px-3 py-1 bg-[#18181b] border border-[#27272a] rounded-full">
            <span className="text-[#a1a1aa]">API Backend:</span>
            {backendStatus === 'checking' && <Loader2 className="w-3 h-3 animate-spin text-yellow-500" />}
            {backendStatus === 'online' && (
              <span className="flex items-center gap-1 text-green-400">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span> ONLINE
              </span>
            )}
            {backendStatus === 'offline' && (
              <span className="flex items-center gap-1 text-red-400">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span> OFFLINE
              </span>
            )}
          </div>
          {/* API Key configuration status */}
          {backendStatus === 'online' && (
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full border ${
              apiKeyStatus === 'configured' 
                ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-400' 
                : 'bg-amber-950/20 border-amber-800/40 text-amber-400'
            }`}>
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{apiKeyStatus === 'configured' ? 'API Key Set' : 'Missing API Key'}</span>
            </div>
          )}
        </div>
      </header>

      {/* Main Panel */}
      <main className="flex-1 grid grid-cols-12 gap-0 overflow-hidden">
        {/* Left Control Panel */}
        <section className="col-span-12 lg:col-span-5 border-r border-[#27272a] p-8 flex flex-col justify-between bg-[#0b0b0d]">
          <div className="space-y-6">
            <div>
              <h2 className="text-xs font-bold text-[#71717a] uppercase tracking-widest mb-3">Input Research Query</h2>
              <form onSubmit={handleStartResearch} className="space-y-3">
                <textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g., Explain quantum computing to a beginner."
                  disabled={isExecuting || backendStatus !== 'online'}
                  className="w-full h-32 px-4 py-3 bg-[#18181b] border border-[#27272a] rounded-lg text-sm text-[#fafafa] placeholder-[#52525b] focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none disabled:opacity-55"
                />
                
                <button
                  type="submit"
                  disabled={isExecuting || !question.trim() || backendStatus !== 'online'}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-[#27272a] text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:cursor-not-allowed shadow-[0_4px_12px_rgba(59,130,246,0.2)]"
                >
                  {isExecuting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Executing Agent Swarm...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>Start Research Pipeline</span>
                    </>
                  )}
                </button>
              </form>
              
              {backendStatus === 'offline' && (
                <div className="mt-4 p-3 bg-red-950/20 border border-red-900/40 rounded-lg text-xs text-red-400 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-semibold block">Python Backend Offline</span>
                    Please start the Python server by running: <code className="bg-[#1c1917] px-1 py-0.5 rounded text-white select-all">python api_server.py</code> in the backend directory.
                  </div>
                </div>
              )}

              {backendStatus === 'online' && apiKeyStatus === 'missing' && (
                <div className="mt-4 p-3 bg-amber-950/20 border border-amber-900/40 rounded-lg text-xs text-amber-400 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-semibold block">Missing Gemini API Key</span>
                    Please set your <code className="font-mono text-white">GEMINI_API_KEY</code> in the <code className="font-mono text-white">swarm-ai-research-assistant/.env</code> file and restart the python server.
                  </div>
                </div>
              )}
            </div>

            {/* Agent Pipeline */}
            <div className="border-t border-[#27272a] pt-6">
              <h2 className="text-xs font-bold text-[#71717a] uppercase tracking-widest mb-4 flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-blue-500" />
                <span>Agent Pipeline Status</span>
              </h2>
              
              <div className="space-y-4">
                {agents.map((agent, index) => (
                  <div key={agent.id} className={`p-3 rounded-lg border transition-all ${
                    agent.status === 'executing' 
                      ? 'bg-blue-950/10 border-blue-500/30' 
                      : agent.status === 'completed'
                      ? 'bg-emerald-950/10 border-emerald-500/20 opacity-80'
                      : agent.status === 'failed'
                      ? 'bg-red-950/10 border-red-500/30'
                      : 'bg-[#18181b]/30 border-[#27272a]/50 opacity-50'
                  }`}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-[#71717a]">0{index + 1}</span>
                        <h3 className="text-xs font-semibold text-white">{agent.name}</h3>
                      </div>
                      
                      {/* Badge */}
                      <span className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                        agent.status === 'executing'
                          ? 'bg-blue-500/20 text-blue-400 animate-pulse'
                          : agent.status === 'completed'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : agent.status === 'failed'
                          ? 'bg-red-500/20 text-red-400'
                          : 'bg-[#27272a] text-[#71717a]'
                      }`}>
                        {agent.status}
                      </span>
                    </div>
                    
                    <p className="text-[10px] text-[#a1a1aa] italic leading-normal mb-1">{agent.role}</p>
                    <p className="text-[11px] font-mono text-[#71717a] truncate">{agent.log}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-[#27272a] text-[10px] text-[#71717a] flex flex-col gap-1">
            <p>Architecture: Sequential Swarm Orchestration</p>
            <p>Fact Checker: LLM-Based review (no live external verification)</p>
          </div>
        </section>

        {/* Right Output & Logs View */}
        <section className="col-span-12 lg:col-span-7 flex flex-col bg-[#070709] h-[calc(100vh-4rem)] overflow-y-auto">
          {/* Logs / Console View */}
          <div className="border-b border-[#27272a] bg-[#0c0c0e]">
            <div className="h-9 px-4 bg-[#18181b]/50 border-b border-[#27272a] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-blue-400" />
                <span className="text-[10px] font-mono uppercase text-[#a1a1aa]">Swarm Coordination Console</span>
              </div>
              {modelUsed && (
                <span className="text-[9px] font-mono bg-blue-900/30 border border-blue-500/20 px-1.5 py-0.5 rounded text-blue-400">
                  {modelUsed}
                </span>
              )}
            </div>
            
            <div className="p-4 font-mono text-xs text-[#d4d4d8] space-y-1.5 max-h-56 overflow-y-auto bg-[#09090b]/80">
              {logs.length === 0 ? (
                <p className="text-[#52525b] italic">Pipeline idle. Enter a query and run the swarm assistant to view outputs.</p>
              ) : (
                logs.map((log, index) => {
                  let color = 'text-[#a1a1aa]';
                  if (log.startsWith('[SYSTEM]')) color = 'text-blue-400';
                  else if (log.startsWith('[PIPELINE]')) color = 'text-cyan-400';
                  else if (log.startsWith('[PIPELINE SUCCESS]')) color = 'text-green-400 font-bold';
                  else if (log.startsWith('[PIPELINE FAILURE]')) color = 'text-red-400 font-bold';
                  
                  return (
                    <p key={index} className={color}>
                      {log}
                    </p>
                  );
                })
              )}
            </div>
          </div>

          {/* Final Report View */}
          <div className="flex-1 p-8">
            <div className="flex items-center gap-2 mb-6 border-b border-[#27272a] pb-4 justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-500" />
                <h2 className="text-base font-bold text-white uppercase tracking-tight">Generated Research Report</h2>
              </div>
              {finalReport && (
                <span className="text-xs text-[#71717a] font-mono">
                  Saved to: <code className="bg-[#18181b] text-white px-1.5 py-0.5 rounded">output/report.md</code>
                </span>
              )}
            </div>

            {errorMessage && (
              <div className="p-4 bg-red-950/20 border border-red-900/40 rounded-lg text-sm text-red-400 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
                <div>
                  <h3 className="font-bold">Pipeline Error</h3>
                  <p className="mt-1 text-xs text-red-400/80 leading-relaxed">{errorMessage}</p>
                </div>
              </div>
            )}

            {isExecuting && !finalReport && (
              <div className="h-64 flex flex-col items-center justify-center text-center gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                <p className="text-xs text-[#a1a1aa] animate-pulse">Running sequential agent tasks. This may take 15-30 seconds...</p>
              </div>
            )}

            {!finalReport && !isExecuting && !errorMessage && (
              <div className="h-64 flex flex-col items-center justify-center text-center border border-dashed border-[#27272a] rounded-xl p-8 bg-[#18181b]/10">
                <HelpCircle className="w-10 h-10 text-[#27272a] mb-2" />
                <h3 className="text-sm font-semibold text-[#a1a1aa]">No Report Generated</h3>
                <p className="text-xs text-[#52525b] mt-1 max-w-sm">Enter a topic on the left panel to begin the collaborative multi-agent research pipeline.</p>
              </div>
            )}

            {finalReport && (
              <div className="prose prose-invert max-w-none text-sm text-[#d4d4d8] leading-relaxed whitespace-pre-wrap font-sans bg-[#0c0c0f] border border-[#27272a] p-6 rounded-xl shadow-lg">
                {finalReport}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
