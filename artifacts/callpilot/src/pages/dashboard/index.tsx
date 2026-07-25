import { useListBusinesses, useGetBusinessDashboard, getGetBusinessDashboardQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { PhoneCall, Users, PhoneIncoming, CheckCircle2, TrendingUp, Clock, Plus, Bot } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardHome() {
  const { data: businesses, isLoading: isLoadingBusiness } = useListBusinesses();
  const business = businesses?.[0];
  
  const { data: stats, isLoading: isLoadingStats } = useGetBusinessDashboard(business?.id ?? 0, {
    query: { enabled: !!business?.id, queryKey: getGetBusinessDashboardQueryKey(business?.id ?? 0) }
  });

  if (isLoadingBusiness || isLoadingStats) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-white mb-6">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-32 bg-white/5 rounded-xl border border-white/10" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          <Skeleton className="col-span-2 h-96 bg-white/5 rounded-xl border border-white/10" />
          <Skeleton className="h-96 bg-white/5 rounded-xl border border-white/10" />
        </div>
      </div>
    );
  }

  if (!business || !stats) return null;

  const statCards = [
    { label: "Total Calls", value: stats.totalCalls, icon: PhoneCall, trend: "+12.5%", color: "text-indigo-400", bg: "bg-indigo-500/10" },
    { label: "Active Agents", value: stats.activeAgents, icon: Users, trend: "+2", color: "text-cyan-400", bg: "bg-cyan-500/10" },
    { label: "Resolved Rate", value: `${Math.round(stats.resolvedRate * 100)}%`, icon: CheckCircle2, trend: "+4.1%", color: "text-emerald-400", bg: "bg-emerald-500/10" },
    { label: "Calls Today", value: stats.callsToday, icon: PhoneIncoming, trend: "-2.3%", color: "text-amber-400", bg: "bg-amber-500/10" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Welcome back, {business.name}</h1>
          <p className="text-gray-400 text-sm mt-1">Here's what's happening across your agent network.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/dashboard/agents" className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors h-9 px-4 py-2 border border-white/10 text-white bg-transparent hover:bg-white/5">
            <Users size={16} className="text-indigo-400" /> View Agents
          </Link>
          <Link href="/dashboard/calls" className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors h-9 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white">
            <PhoneCall size={16} /> View Call Log
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div key={i} className="bg-card border border-border p-5 rounded-xl shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 right-0 -mr-4 -mt-4 w-24 h-24 bg-white/5 rounded-full blur-xl group-hover:bg-white/10 transition-colors pointer-events-none"></div>
              <div className="flex items-start justify-between mb-4 relative z-10">
                <div className={`w-10 h-10 rounded-lg ${card.bg} flex items-center justify-center ${card.color}`}>
                  <Icon size={20} />
                </div>
                <div className="flex items-center text-xs font-medium text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-full">
                  <TrendingUp size={12} className="mr-1" />
                  {card.trend}
                </div>
              </div>
              <div className="relative z-10">
                <h3 className="text-3xl font-bold text-white tracking-tight">{card.value}</h3>
                <p className="text-gray-400 text-sm mt-1 font-medium">{card.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Calls Feed */}
        <div className="col-span-1 lg:col-span-2 bg-card border border-border rounded-xl shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Recent Calls</h2>
            <Link href="/dashboard/calls" className="text-sm text-indigo-400 hover:text-indigo-300 font-medium">View All</Link>
          </div>
          <div className="p-0 flex-1 overflow-auto max-h-[400px]">
            {stats.recentCalls.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-500 p-8 text-center">
                <PhoneCall size={32} className="mb-3 opacity-50" />
                <p>No recent calls recorded yet.</p>
              </div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-gray-400 uppercase bg-white/5 border-b border-border">
                  <tr>
                    <th className="px-5 py-3 font-medium">Caller</th>
                    <th className="px-5 py-3 font-medium">Agent</th>
                    <th className="px-5 py-3 font-medium">Duration</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {stats.recentCalls.slice(0, 5).map(call => (
                    <tr key={call.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-5 py-4 font-medium text-white">
                        {call.callerName || call.callerId}
                        {call.direction === 'inbound' 
                          ? <span className="ml-2 text-[10px] uppercase bg-cyan-500/10 text-cyan-400 px-1.5 py-0.5 rounded">IN</span>
                          : <span className="ml-2 text-[10px] uppercase bg-indigo-500/10 text-indigo-400 px-1.5 py-0.5 rounded">OUT</span>
                        }
                      </td>
                      <td className="px-5 py-4 text-gray-300">Agent #{call.agentId}</td>
                      <td className="px-5 py-4 text-gray-400 flex items-center">
                        <Clock size={14} className="mr-1.5 opacity-70" />
                        {call.durationSeconds ? `${Math.floor(call.durationSeconds / 60)}m ${call.durationSeconds % 60}s` : '-'}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          call.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400' :
                          call.status === 'missed' ? 'bg-red-500/10 text-red-400' :
                          'bg-amber-500/10 text-amber-400'
                        }`}>
                          {call.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Top Agents */}
        <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-border">
            <h2 className="text-lg font-semibold text-white">Top Agents</h2>
          </div>
          <div className="p-5 flex-1 flex flex-col gap-4">
            {stats.topAgents.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-500 text-center">
                <Bot size={32} className="mb-3 opacity-50" />
                <p>No active agents.</p>
              </div>
            ) : (
              stats.topAgents.slice(0, 4).map(agent => (
                <div key={agent.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/10 hover:border-white/20 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold uppercase">
                      {agent.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white">{agent.name}</h4>
                      <p className="text-xs text-gray-400">{agent.totalCalls || 0} calls • <span className="capitalize">{agent.voice}</span></p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-emerald-400">{Math.round((agent.resolvedRate || 0) * 100)}%</div>
                    <div className="text-[10px] text-gray-500 uppercase tracking-wider">Resolved</div>
                  </div>
                </div>
              ))
            )}
            
            <Link href="/dashboard/agents" className="mt-auto w-full inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors h-9 px-4 py-2 border border-dashed border-white/20 text-gray-400 hover:text-white hover:border-white/40 bg-transparent">
              <Plus size={16} /> Add New Agent
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

