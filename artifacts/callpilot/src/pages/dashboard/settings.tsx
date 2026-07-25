import { useGetBusiness, useUpdateBusiness, useListBusinesses } from "@workspace/api-client-react";
import { Building2, Save, MapPin, Globe, Phone, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { queryClient } from "@/lib/queryClient";
import { getGetBusinessQueryKey } from "@workspace/api-client-react";

export default function Settings() {
  const { data: businesses, isLoading: isLoadingList } = useListBusinesses();
  const businessId = businesses?.[0]?.id;

  const { data: business, isLoading } = useGetBusiness(businessId ?? 0, {
    query: { enabled: !!businessId, queryKey: getGetBusinessQueryKey(businessId ?? 0) }
  });

  const updateBusiness = useUpdateBusiness();

  const [formData, setFormData] = useState({
    name: "",
    location: "",
    website: "",
    phone: "",
    description: "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const initializedForId = useRef<number | null | undefined>(null);

  useEffect(() => {
    if (business && initializedForId.current !== businessId) {
      initializedForId.current = businessId;
      setFormData({
        name: business.name || "",
        location: business.location || "",
        website: business.website || "",
        phone: business.phone || "",
        description: business.description || "",
      });
    }
  }, [business, businessId]);

  const handleSave = async () => {
    if (!businessId) return;
    setIsSaving(true);
    try {
      await updateBusiness.mutateAsync({
        id: businessId,
        data: formData
      });
      queryClient.setQueryData(getGetBusinessQueryKey(businessId), (old: any) => 
        old ? { ...old, ...formData } : old
      );
      toast.success("Business profile updated");
    } catch (err) {
      toast.error("Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoadingList || isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-6">Settings</h1>
        <Skeleton className="h-[500px] w-full bg-white/5 rounded-xl border border-white/10" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-white">Business Settings</h1>
        <p className="text-gray-400 text-sm mt-1">Manage your organization's core profile and identity.</p>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-border bg-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Building2 size={20} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Organization Profile</h2>
              <p className="text-xs text-gray-400">Used as global context across all deployed agents.</p>
            </div>
          </div>
        </div>

        <div className="p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <Label className="text-gray-300 flex items-center gap-2">
                <Building2 size={14} className="text-gray-500" /> Organization Name
              </Label>
              <Input 
                value={formData.name} 
                onChange={e => setFormData(f => ({ ...f, name: e.target.value }))}
                className="bg-[#0a0f1e] border-white/10 text-white"
              />
            </div>
            <div className="space-y-3">
              <Label className="text-gray-300 flex items-center gap-2">
                <MapPin size={14} className="text-gray-500" /> Primary Location
              </Label>
              <Input 
                value={formData.location} 
                onChange={e => setFormData(f => ({ ...f, location: e.target.value }))}
                className="bg-[#0a0f1e] border-white/10 text-white"
              />
            </div>
            <div className="space-y-3">
              <Label className="text-gray-300 flex items-center gap-2">
                <Globe size={14} className="text-gray-500" /> Website
              </Label>
              <Input 
                value={formData.website} 
                onChange={e => setFormData(f => ({ ...f, website: e.target.value }))}
                placeholder="https://"
                className="bg-[#0a0f1e] border-white/10 text-white"
              />
            </div>
            <div className="space-y-3">
              <Label className="text-gray-300 flex items-center gap-2">
                <Phone size={14} className="text-gray-500" /> Contact Phone
              </Label>
              <Input 
                value={formData.phone} 
                onChange={e => setFormData(f => ({ ...f, phone: e.target.value }))}
                className="bg-[#0a0f1e] border-white/10 text-white"
              />
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/5">
            <Label className="text-gray-300 flex items-center gap-2">
              <FileText size={14} className="text-gray-500" /> Global Description
            </Label>
            <p className="text-xs text-gray-500 mb-2">A concise summary of what your business does, who you serve, and your value proposition. All agents inherit this context automatically.</p>
            <Textarea 
              value={formData.description} 
              onChange={e => setFormData(f => ({ ...f, description: e.target.value }))}
              className="bg-[#0a0f1e] border-white/10 text-white min-h-[150px] resize-y"
            />
          </div>
        </div>

        <div className="p-6 border-t border-border bg-black/20 flex justify-end">
          <Button onClick={handleSave} disabled={isSaving || !formData.name} className="bg-indigo-500 hover:bg-indigo-600 text-white px-8">
            <Save size={16} className="mr-2" /> {isSaving ? "Saving..." : "Save Profile"}
          </Button>
        </div>
      </div>
    </div>
  );
}