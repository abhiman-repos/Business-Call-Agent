import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Building2, MapPin, PhoneCall, Bot, CheckCircle2, Loader2, ArrowRight, ArrowLeft } from "lucide-react";
import { useCreateBusiness, useUpdateBusiness, useCreateAgent, useCreatePhoneNumber, useListBusinesses } from "@workspace/api-client-react";
import { toast } from "sonner";
import { queryClient } from "@/lib/queryClient";

export default function DashboardSetup() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: businesses, isLoading: isLoadingBusinesses } = useListBusinesses();
  const existingBusiness = businesses?.[0];

  const createBusiness = useCreateBusiness();
  const updateBusiness = useUpdateBusiness();
  const createAgent = useCreateAgent();
  const createPhoneNumber = useCreatePhoneNumber();

  const [formData, setFormData] = useState({
    // Step 1
    name: "",
    type: "agency",
    // Step 2
    location: "",
    description: "",
    website: "",
    phone: "",
    // Step 3
    inboundNumber: "+1 (555) 123-4567", // Default mock number for setup
    // Step 4
    agentName: "Support Assistant",
    agentVoice: "alloy",
  });

  // If already set up, redirect (use effect to avoid setState during render)
  useEffect(() => {
    if (!isLoadingBusinesses && existingBusiness?.setupComplete) {
      setLocation("/dashboard");
    }
  }, [isLoadingBusinesses, existingBusiness?.setupComplete, setLocation]);

  if (isLoadingBusinesses) {
    return <div className="flex h-screen items-center justify-center text-white"><Loader2 className="animate-spin w-8 h-8" /></div>;
  }

  const handleNext = () => setStep(s => s + 1);
  const handleBack = () => setStep(s => s - 1);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      let businessId = existingBusiness?.id;
      
      if (!businessId) {
        const bus = await createBusiness.mutateAsync({
          data: {
            name: formData.name,
            type: formData.type,
            location: formData.location,
            description: formData.description,
            website: formData.website,
            phone: formData.phone,
            setupComplete: true
          }
        });
        businessId = bus.id;
      } else {
        await updateBusiness.mutateAsync({
          id: businessId,
          data: {
            name: formData.name,
            type: formData.type,
            location: formData.location,
            description: formData.description,
            website: formData.website,
            phone: formData.phone,
            setupComplete: true
          }
        });
      }

      await createPhoneNumber.mutateAsync({
        businessId,
        data: {
          number: formData.inboundNumber,
          type: "inbound",
          label: "Main Inbound",
          status: "active"
        }
      });

      await createAgent.mutateAsync({
        businessId,
        data: {
          name: formData.agentName,
          voice: formData.agentVoice,
          language: "en-US",
          systemPrompt: `You are ${formData.agentName}, a helpful AI assistant for ${formData.name}.`,
          status: "active"
        }
      });

      queryClient.invalidateQueries();
      toast.success("Setup complete! Welcome to CallPilot.");
      setLocation("/dashboard");
    } catch (error) {
      toast.error("Failed to complete setup. Please try again.");
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const steps = [
    { title: "Company Details", icon: Building2 },
    { title: "Location & Identity", icon: MapPin },
    { title: "Phone Network", icon: PhoneCall },
    { title: "First Agent", icon: Bot },
  ];

  return (
    <div className="max-w-3xl mx-auto py-12 px-6">
      <div className="mb-10 text-center">
        <h1 className="text-3xl font-bold text-white mb-2">Welcome to CallPilot</h1>
        <p className="text-gray-400">Let's set up your mission control. This will only take a minute.</p>
      </div>

      <div className="flex items-center justify-between mb-12 relative">
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-0.5 bg-white/10 -z-10"></div>
        <div className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-indigo-500 transition-all duration-300 -z-10" style={{ width: `${((step - 1) / 3) * 100}%` }}></div>
        
        {steps.map((s, i) => {
          const isActive = step >= i + 1;
          const Icon = s.icon;
          return (
            <div key={i} className="flex flex-col items-center gap-3">
              <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all bg-card ${isActive ? 'border-indigo-500 text-indigo-400' : 'border-white/10 text-gray-500'}`}>
                {step > i + 1 ? <CheckCircle2 size={20} className="text-indigo-400" /> : <Icon size={20} />}
              </div>
              <span className={`text-xs font-medium uppercase tracking-wider ${isActive ? 'text-indigo-400' : 'text-gray-500'}`}>{s.title}</span>
            </div>
          );
        })}
      </div>

      <div className="bg-card border border-border rounded-xl p-8 shadow-xl">
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
            <div>
              <h2 className="text-xl font-semibold text-white mb-1">Tell us about your business</h2>
              <p className="text-sm text-gray-400">This helps us tailor the AI's default behavior.</p>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-white">Business Name</Label>
                <Input 
                  id="name" 
                  placeholder="Acme Corp" 
                  value={formData.name} 
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="bg-white/5 border-white/10 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-white">Industry / Type</Label>
                <Select value={formData.type} onValueChange={(val) => setFormData({ ...formData, type: val })}>
                  <SelectTrigger className="bg-white/5 border-white/10 text-white">
                    <SelectValue placeholder="Select industry" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#111827] border-white/10 text-white">
                    <SelectItem value="agency">Agency / Consulting</SelectItem>
                    <SelectItem value="real_estate">Real Estate</SelectItem>
                    <SelectItem value="ecommerce">E-Commerce</SelectItem>
                    <SelectItem value="healthcare">Healthcare / Clinic</SelectItem>
                    <SelectItem value="local_service">Local Service (Plumbing, HVAC)</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
            <div>
              <h2 className="text-xl font-semibold text-white mb-1">Location & Identity</h2>
              <p className="text-sm text-gray-400">Give your AI context on where and how you operate.</p>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Primary Location</Label>
                  <Input 
                    placeholder="e.g. San Francisco, CA" 
                    value={formData.location} 
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="bg-white/5 border-white/10 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-white">Website (Optional)</Label>
                  <Input 
                    placeholder="https://" 
                    value={formData.website} 
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    className="bg-white/5 border-white/10 text-white"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-white">Business Description</Label>
                <Textarea 
                  placeholder="What does your business do? Who do you serve? (This is used as context for the AI)" 
                  rows={4}
                  value={formData.description} 
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="bg-white/5 border-white/10 text-white resize-none"
                />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
            <div>
              <h2 className="text-xl font-semibold text-white mb-1">Claim your Phone Number</h2>
              <p className="text-sm text-gray-400">This is the number your customers will call to speak with the AI.</p>
            </div>
            
            <div className="space-y-4">
              <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-6 flex flex-col items-center justify-center text-center gap-4">
                <div className="w-16 h-16 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <PhoneCall size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-medium text-white mb-1">Your new number is ready</h3>
                  <div className="text-2xl font-mono text-indigo-400 tracking-wider">
                    {formData.inboundNumber}
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2">You can add more numbers or port existing ones later from Settings.</p>
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
            <div>
              <h2 className="text-xl font-semibold text-white mb-1">Configure First Agent</h2>
              <p className="text-sm text-gray-400">Name your agent and pick a voice profile.</p>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-white">Agent Name</Label>
                <Input 
                  placeholder="e.g. Sarah" 
                  value={formData.agentName} 
                  onChange={(e) => setFormData({ ...formData, agentName: e.target.value })}
                  className="bg-white/5 border-white/10 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-white">Voice Profile</Label>
                <div className="grid grid-cols-2 gap-3">
                  {['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'].map(v => (
                    <button
                      key={v}
                      onClick={() => setFormData({ ...formData, agentVoice: v })}
                      className={`
                        flex items-center justify-between p-3 rounded-lg border text-left transition-all
                        ${formData.agentVoice === v ? 'border-indigo-500 bg-indigo-500/10' : 'border-white/10 bg-white/5 hover:border-white/20'}
                      `}
                    >
                      <span className="capitalize text-sm font-medium text-white">{v}</span>
                      <div className="w-6 h-6 rounded-full bg-black/20 flex items-center justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse"></div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
          <Button 
            variant="ghost" 
            onClick={handleBack} 
            disabled={step === 1 || isSubmitting}
            className="text-gray-400 hover:text-white"
          >
            <ArrowLeft size={16} className="mr-2" /> Back
          </Button>
          
          {step < 4 ? (
            <Button 
              onClick={handleNext} 
              disabled={step === 1 && !formData.name}
              className="bg-indigo-500 hover:bg-indigo-600 text-white"
            >
              Continue <ArrowRight size={16} className="ml-2" />
            </Button>
          ) : (
            <Button 
              onClick={handleSubmit} 
              disabled={isSubmitting || !formData.agentName}
              className="bg-indigo-500 hover:bg-indigo-600 text-white"
            >
              {isSubmitting ? (
                <><Loader2 size={16} className="mr-2 animate-spin" /> Finalizing Setup...</>
              ) : (
                <>Launch Mission Control <ArrowRight size={16} className="ml-2" /></>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}