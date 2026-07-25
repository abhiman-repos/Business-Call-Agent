import { useUser, useClerk } from "@clerk/react";
import { Link, useLocation } from "wouter";
import { LayoutDashboard, Users, Phone, Settings, LogOut, ChevronRight, Menu } from "lucide-react";
import { useState, useEffect } from "react";
import { useListBusinesses } from "@workspace/api-client-react";

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const { signOut } = useClerk();
  const [location, setLocation] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // We need to check if the user has a business and if it's set up
  const { data: businesses, isLoading } = useListBusinesses();
  
  useEffect(() => {
    if (!isLoading && businesses && businesses.length > 0) {
      const business = businesses[0];
      if (!business.setupComplete && location !== '/dashboard/setup') {
        setLocation('/dashboard/setup');
      }
    } else if (!isLoading && businesses?.length === 0 && location !== '/dashboard/setup') {
      setLocation('/dashboard/setup');
    }
  }, [businesses, isLoading, location, setLocation]);

  const navItems = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Agents", href: "/dashboard/agents", icon: Users },
    { label: "Call Logs", href: "/dashboard/calls", icon: Phone },
    { label: "Settings", href: "/dashboard/settings", icon: Settings },
  ];

  const handleSignOut = () => {
    signOut({ redirectUrl: "/" });
  };

  // Hide sidebar during setup wizard
  if (location === '/dashboard/setup') {
    return (
      <div className="min-h-screen bg-background">
        <header className="h-16 border-b border-white/5 flex items-center px-6 justify-between bg-card">
          <div className="flex items-center gap-2 text-white">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Phone size={18} />
            </div>
            <span className="font-semibold tracking-tight">CallPilot Setup</span>
          </div>
          <button onClick={handleSignOut} className="text-sm text-gray-400 hover:text-white transition-colors">
            Sign Out
          </button>
        </header>
        <main>{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden h-16 border-b border-border bg-card flex items-center justify-between px-4">
        <div className="flex items-center gap-2 text-white">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Phone size={18} />
          </div>
          <span className="font-semibold tracking-tight">CallPilot</span>
        </div>
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="text-gray-400 hover:text-white"
        >
          <Menu size={24} />
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`
        ${isMobileMenuOpen ? 'flex' : 'hidden'} 
        md:flex flex-col w-full md:w-64 bg-card border-r border-border min-h-screen
        fixed md:sticky top-0 z-40
      `}>
        <div className="h-16 hidden md:flex items-center gap-2 px-6 border-b border-border">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Phone size={18} />
          </div>
          <span className="font-semibold text-white tracking-tight">CallPilot</span>
        </div>
        
        <div className="p-4 flex-1">
          {businesses && businesses.length > 0 && (
            <div className="mb-6 px-3 py-2 bg-white/5 rounded-lg border border-white/10 flex items-center justify-between cursor-pointer hover:bg-white/10 transition-colors">
              <div className="flex flex-col">
                <span className="text-xs text-gray-400 font-medium">Business</span>
                <span className="text-sm text-white font-medium truncate w-32">{businesses[0].name}</span>
              </div>
              <ChevronRight size={16} className="text-gray-500" />
            </div>
          )}

          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = location === item.href || (location.startsWith(item.href) && item.href !== "/dashboard");
              const Icon = item.icon;
              return (
                <Link 
                  key={item.href} 
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`
                    flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm transition-all
                    ${isActive 
                      ? "bg-indigo-500/10 text-indigo-400" 
                      : "text-gray-400 hover:bg-white/5 hover:text-white"}
                  `}
                >
                  <Icon size={18} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <img src={user?.imageUrl} alt={user?.fullName || "User"} className="w-8 h-8 rounded-full bg-gray-800" />
            <div className="flex flex-col overflow-hidden">
              <span className="text-sm font-medium text-white truncate">{user?.fullName}</span>
              <span className="text-xs text-gray-500 truncate">{user?.primaryEmailAddress?.emailAddress}</span>
            </div>
          </div>
          <button 
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium text-sm text-gray-400 hover:bg-white/5 hover:text-red-400 transition-all"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-x-hidden p-6 md:p-8">
        {children}
      </main>
    </div>
  );
}