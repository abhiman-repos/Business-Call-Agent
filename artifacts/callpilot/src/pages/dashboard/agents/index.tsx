import { useListAgents, useListBusinesses, useCreateAgent } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Bot, Plus, ArrowRight, Activity, BrainCircuit, Headphones, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import { queryClient } from "@/lib/queryClient";
import { toast } from "sonner";
import { getListAgentsQueryKey } from "@workspace/api-client-react";

export default function AgentsList() {
  const { data: businesses } = useListBusinesses();
  const business = businesses?.[0];
  
  const { data: agents, isLoading } = useListAgents(business?.id ?? 0, {
    query: { enabled: !!business?.id, queryKey: getListAgentsQueryKey(business?.id ?? 0) }
  });

  const createAgent = useCreateAgent();
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateAgent = async () => {
    if (!business?.id) return;
    setIsCreating(true);
    try {
      await createAgent.mutateAsync({
        businessId: business.id,
        data: {
          name: "New Assistant",
          voice: "alloy",
          language: "en-US",
          systemPrompt: "You are a helpful AI assistant.",
          status: "inactive"
        }
      });
      queryClient.invalidateQueries({ queryKey: getListAgentsQueryKey(business.id) });
      toast.success("Agent created successfully");
    } catch (err) {
      toast.error("Failed to create agent");
    } finally {
      setIsCreating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-white">Agents</h1>
          <Skeleton className="w-32 h-10 bg-white/5 rounded-md" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3].map(i => <Skeleton key={i} className="h-64 bg-white/5 rounded-xl border border-white/10" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Agents</h1>
          <p className="text-gray-400 text-sm mt-1">Manage, train, and monitor your AI workforce.</p>
        </div>
        <Button 
          onClick={handleCreateAgent} 
          disabled={isCreating}
          className="bg-indigo-500 hover:bg-indigo-600 text-white"
        >
          {isCreating ? <Activity className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
          Deploy Agent
        </Button>
      </div>

      {agents?.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-12 text-center flex flex-col items-center justify-center">
          <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center text-indigo-400 mb-6">
            <Bot size={40} />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">No agents deployed</h3>
          <p className="text-gray-400 max-w-md mx-auto mb-8">
            Create your first AI agent to start handling calls automatically. You can train them on your specific business knowledge.
          </p>
          <Button onClick={handleCreateAgent} disabled={isCreating} className="bg-indigo-500 hover:bg-indigo-600 text-white">
            <Plus size={18} className="mr-2" /> Deploy First Agent
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {agents?.map(agent => (
            <div key={agent.id} className="bg-card border border-border rounded-xl flex flex-col group overflow-hidden hover:border-indigo-500/50 transition-colors">
              <div className="p-6 flex-1">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                    <Headphones size={24} />
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider ${
                    agent.status === 'active' ? 'bg-emerald-500/10 text-emerald-400' :
                    agent.status === 'training' ? 'bg-amber-500/10 text-amber-400' :
                    'bg-gray-500/10 text-gray-400'
                  }`}>
                    {agent.status}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mb-1">{agent.name}</h3>
                <div className="flex items-center text-sm text-gray-400 gap-3 mb-6">
                  <span className="flex items-center"><BrainCircuit size={14} className="mr-1.5" /> {agent.voice}</span>
                  <span>•</span>
                  <span>{agent.language}</span>
                </div>
                
                <div className="grid grid-cols-2 gap-4 py-4 border-y border-border mb-4">
                  <div>
                    <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Total Calls</div>
                    <div className="text-xl font-bold text-white">{agent.totalCalls || 0}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Resolution</div>
                    <div className="text-xl font-bold text-emerald-400">
                      {Math.round((agent.resolvedRate || 0) * 100)}%
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-4 bg-white/5 border-t border-border flex items-center gap-3">
                <Link href={`/dashboard/agents/${agent.id}`} className="flex-1 inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors h-9 px-4 py-2 bg-white/10 hover:bg-white/20 text-white">
                  Configure <ArrowRight size={16} className="opacity-70" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}