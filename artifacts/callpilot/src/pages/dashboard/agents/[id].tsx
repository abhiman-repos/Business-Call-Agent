import { useGetAgent, useUpdateAgent, useListTrainingFiles, useCreateTrainingFile } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { ArrowLeft, Bot, Save, FileText, Upload, Brain, Mic, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { queryClient } from "@/lib/queryClient";
import { getGetAgentQueryKey, getListTrainingFilesQueryKey } from "@workspace/api-client-react";

export default function AgentDetail() {
  const { id } = useParams<{ id: string }>();
  const agentId = parseInt(id, 10);
  
  const { data: agent, isLoading } = useGetAgent(agentId, {
    query: { enabled: !!agentId, queryKey: getGetAgentQueryKey(agentId) }
  });
  
  const { data: files } = useListTrainingFiles(agentId, {
    query: { enabled: !!agentId, queryKey: getListTrainingFilesQueryKey(agentId) }
  });

  const updateAgent = useUpdateAgent();
  const createTrainingFile = useCreateTrainingFile();

  const [formData, setFormData] = useState({
    name: "",
    voice: "",
    status: "",
    systemPrompt: ""
  });
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'config' | 'training'>('config');

  const initializedForId = useRef<number | null>(null);

  useEffect(() => {
    if (agent && initializedForId.current !== agentId) {
      initializedForId.current = agentId;
      setFormData({
        name: agent.name || "",
        voice: agent.voice || "",
        status: agent.status || "",
        systemPrompt: agent.systemPrompt || ""
      });
    }
  }, [agent, agentId]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateAgent.mutateAsync({
        id: agentId,
        data: formData
      });
      queryClient.setQueryData(getGetAgentQueryKey(agentId), (old: any) => 
        old ? { ...old, ...formData } : old
      );
      toast.success("Agent configured successfully");
    } catch (err) {
      toast.error("Failed to save configuration");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSimulateUpload = async () => {
    try {
      await createTrainingFile.mutateAsync({
        agentId,
        data: {
          name: `training_doc_${Math.floor(Math.random()*100)}.pdf`,
          fileType: "pdf",
          fileSize: 1024 * 500, // 500kb
          extractedText: "Mock extracted knowledge base content."
        }
      });
      queryClient.invalidateQueries({ queryKey: getListTrainingFilesQueryKey(agentId) });
      toast.success("File uploaded & processing started");
    } catch (err) {
      toast.error("Upload failed");
    }
  };

  if (isLoading || !agent) {
    return (
      <div className="space-y-6">
        <Skeleton className="w-32 h-10 bg-white/5 rounded-md" />
        <Skeleton className="h-96 bg-white/5 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in max-w-5xl mx-auto">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/agents" className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-9 w-9 text-gray-400 hover:text-white rounded-full">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white">{agent.name}</h1>
            <span className={`px-2.5 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider ${
              formData.status === 'active' ? 'bg-emerald-500/10 text-emerald-400' :
              formData.status === 'training' ? 'bg-amber-500/10 text-amber-400' :
              'bg-gray-500/10 text-gray-400'
            }`}>
              {formData.status}
            </span>
          </div>
          <p className="text-sm text-gray-400 mt-1">Configure persona, voice, and knowledge.</p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <Button onClick={handleSave} disabled={isSaving} className="bg-indigo-500 hover:bg-indigo-600 text-white">
            <Save size={16} className="mr-2" /> {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl w-fit">
        <button 
          onClick={() => setActiveTab('config')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'config' ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-gray-200'}`}
        >
          <Settings2 size={16} /> Configuration
        </button>
        <button 
          onClick={() => setActiveTab('training')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'training' ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-gray-200'}`}
        >
          <Brain size={16} /> Knowledge Base
        </button>
      </div>

      {activeTab === 'config' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="col-span-1 lg:col-span-2 space-y-6">
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-white mb-4">Core Persona</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-gray-300">Agent Name</Label>
                    <Input 
                      value={formData.name} 
                      onChange={e => setFormData(f => ({ ...f, name: e.target.value }))}
                      className="bg-[#0a0f1e] border-white/10 text-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-gray-300">Status</Label>
                    <Select value={formData.status} onValueChange={v => setFormData(f => ({ ...f, status: v }))}>
                      <SelectTrigger className="bg-[#0a0f1e] border-white/10 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#111827] border-white/10">
                        <SelectItem value="active">Active (Taking calls)</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                        <SelectItem value="training">Training</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label className="text-gray-300">System Prompt</Label>
                  <p className="text-xs text-gray-500 mb-2">The core instructions that dictate how your agent behaves, speaks, and responds.</p>
                  <Textarea 
                    value={formData.systemPrompt} 
                    onChange={e => setFormData(f => ({ ...f, systemPrompt: e.target.value }))}
                    className="bg-[#0a0f1e] border-white/10 text-white font-mono text-sm min-h-[300px]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Mic className="text-indigo-400" size={20} />
                <h2 className="text-lg font-semibold text-white">Voice Profile</h2>
              </div>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'].map(v => (
                    <button
                      key={v}
                      onClick={() => setFormData({ ...formData, voice: v })}
                      className={`
                        flex items-center justify-between p-3 rounded-lg border text-left transition-all
                        ${formData.voice === v ? 'border-indigo-500 bg-indigo-500/10' : 'border-white/10 bg-[#0a0f1e] hover:border-white/20'}
                      `}
                    >
                      <span className="capitalize text-sm font-medium text-white">{v}</span>
                      {formData.voice === v && (
                        <div className="w-4 h-4 rounded-full bg-indigo-500/20 flex items-center justify-center">
                          <div className="w-1.5 h-1.5 rounded-full bg-indigo-400"></div>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Quick Stats</h2>
              <div className="space-y-4">
                <div className="flex justify-between items-center pb-4 border-b border-white/10">
                  <span className="text-gray-400">Total Calls</span>
                  <span className="text-white font-medium">{agent.totalCalls || 0}</span>
                </div>
                <div className="flex justify-between items-center pb-4 border-b border-white/10">
                  <span className="text-gray-400">Resolution Rate</span>
                  <span className="text-emerald-400 font-medium">{Math.round((agent.resolvedRate || 0) * 100)}%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Created</span>
                  <span className="text-white font-medium text-sm">{new Date(agent.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl p-8 shadow-sm">
          <div className="flex flex-col md:flex-row gap-8">
            <div className="md:w-1/3 space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-white mb-2">Knowledge Base</h2>
                <p className="text-sm text-gray-400">
                  Upload PDFs, CSVs, or text documents to train your agent on your products, pricing, and FAQs.
                </p>
              </div>
              
              <div 
                className="border-2 border-dashed border-white/20 rounded-xl p-8 text-center bg-[#0a0f1e] hover:bg-white/5 transition-colors cursor-pointer group"
                onClick={handleSimulateUpload}
              >
                <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4 text-indigo-400 group-hover:scale-110 transition-transform">
                  <Upload size={24} />
                </div>
                <p className="text-sm font-medium text-white mb-1">Click to upload document</p>
                <p className="text-xs text-gray-500">PDF, CSV, TXT (Max 10MB)</p>
              </div>
            </div>
            
            <div className="md:w-2/3">
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Training Materials</h3>
              
              {(!files || files.length === 0) ? (
                <div className="bg-[#0a0f1e] rounded-xl border border-white/10 p-8 flex flex-col items-center justify-center text-center">
                  <FileText size={32} className="text-gray-600 mb-3" />
                  <p className="text-gray-400 text-sm">No training materials uploaded yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {files.map(file => (
                    <div key={file.id} className="flex items-center justify-between p-4 rounded-xl bg-[#0a0f1e] border border-white/10">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                          <FileText size={20} />
                        </div>
                        <div>
                          <h4 className="text-sm font-medium text-white">{file.name}</h4>
                          <p className="text-xs text-gray-500">{(file.fileSize / 1024).toFixed(1)} KB • {new Date(file.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <span className={`px-2 py-1 rounded text-[10px] uppercase font-bold tracking-wider ${
                        file.status === 'ready' ? 'bg-emerald-500/10 text-emerald-400' :
                        file.status === 'processing' ? 'bg-amber-500/10 text-amber-400 animate-pulse' :
                        'bg-red-500/10 text-red-400'
                      }`}>
                        {file.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}