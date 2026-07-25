import { useListCalls, useListBusinesses, getListCallsQueryKey } from "@workspace/api-client-react";
import { Phone, PhoneIncoming, PhoneOutgoing, CheckCircle2, XCircle, Search } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { format } from "date-fns";

export default function CallsList() {
  const { data: businesses } = useListBusinesses();
  const business = businesses?.[0];
  
  const { data: calls, isLoading } = useListCalls(business?.id ?? 0, {
    query: { enabled: !!business?.id, queryKey: getListCallsQueryKey(business?.id ?? 0) }
  });

  const [filter, setFilter] = useState<'all' | 'inbound' | 'outbound' | 'missed'>('all');
  const [search, setSearch] = useState('');

  const filteredCalls = calls?.filter(call => {
    if (filter !== 'all') {
      if (filter === 'missed' && call.status !== 'missed') return false;
      if (filter === 'inbound' && call.direction !== 'inbound') return false;
      if (filter === 'outbound' && call.direction !== 'outbound') return false;
    }
    if (search) {
      const q = search.toLowerCase();
      if (!call.callerId.toLowerCase().includes(q) && 
          !(call.callerName && call.callerName.toLowerCase().includes(q)) &&
          !(call.topic && call.topic.toLowerCase().includes(q))) {
        return false;
      }
    }
    return true;
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-white mb-6">Call Logs</h1>
        <Skeleton className="h-[600px] w-full bg-white/5 rounded-xl border border-white/10" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 h-full flex flex-col">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Call Logs</h1>
          <p className="text-gray-400 text-sm mt-1">Review transcripts and metrics from all automated interactions.</p>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm flex flex-col flex-1 overflow-hidden min-h-[600px]">
        {/* Toolbar */}
        <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-4 justify-between items-center bg-white/5">
          <div className="flex bg-[#0a0f1e] p-1 rounded-lg border border-white/10 w-full sm:w-auto">
            {['all', 'inbound', 'outbound', 'missed'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f as any)}
                className={`flex-1 sm:flex-none px-4 py-1.5 rounded-md text-xs font-medium capitalize transition-all ${
                  filter === f ? 'bg-indigo-500 text-white shadow-sm' : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
            <Input 
              placeholder="Search caller, number, topic..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-[#0a0f1e] border-white/10 text-white h-9 text-sm"
            />
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          {!filteredCalls || filteredCalls.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-500 py-16 text-center">
              <Phone size={48} className="mb-4 opacity-30" />
              <h3 className="text-lg font-medium text-white mb-1">No calls found</h3>
              <p className="text-sm">There are no calls matching your current filters.</p>
            </div>
          ) : (
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead className="text-xs text-gray-400 uppercase bg-[#0a0f1e] sticky top-0 z-10 border-b border-border">
                <tr>
                  <th className="px-6 py-4 font-medium">Contact</th>
                  <th className="px-6 py-4 font-medium">Direction</th>
                  <th className="px-6 py-4 font-medium">Duration</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 font-medium">Topic / Summary</th>
                  <th className="px-6 py-4 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredCalls.map(call => (
                  <tr key={call.id} className="hover:bg-white/5 transition-colors cursor-pointer group">
                    <td className="px-6 py-4">
                      <div className="font-medium text-white">{call.callerName || 'Unknown Caller'}</div>
                      <div className="text-xs text-gray-500 font-mono mt-0.5">{call.callerId}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className={`flex items-center gap-2 text-xs font-medium uppercase tracking-wider ${
                        call.direction === 'inbound' ? 'text-cyan-400' : 'text-indigo-400'
                      }`}>
                        {call.direction === 'inbound' ? <PhoneIncoming size={14} /> : <PhoneOutgoing size={14} />}
                        {call.direction}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-300 font-mono text-xs">
                      {call.durationSeconds ? `${Math.floor(call.durationSeconds / 60)}m ${call.durationSeconds % 60}s` : '--:--'}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1 items-start">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${
                          call.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400' :
                          call.status === 'missed' ? 'bg-red-500/10 text-red-400' :
                          call.status === 'in_progress' ? 'bg-indigo-500/10 text-indigo-400 animate-pulse' :
                          'bg-amber-500/10 text-amber-400'
                        }`}>
                          {call.status}
                        </span>
                        {call.status === 'completed' && (
                          <span className={`flex items-center text-[10px] ${call.resolved ? 'text-emerald-500' : 'text-amber-500'}`}>
                            {call.resolved ? <CheckCircle2 size={10} className="mr-1" /> : <XCircle size={10} className="mr-1" />}
                            {call.resolved ? 'Resolved' : 'Needs Action'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-gray-300 truncate max-w-[250px]" title={call.topic || ''}>
                        {call.topic || <span className="text-gray-600 italic">No topic extracted</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-400 text-xs">
                      {format(new Date(call.createdAt), "MMM d, yyyy h:mm a")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}