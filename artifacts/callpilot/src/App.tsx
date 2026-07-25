import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from 'wouter';
import { QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from 'sonner';
import { queryClient } from "@/lib/queryClient";

import Home from "./pages/home";
import DashboardHome from "./pages/dashboard/index";
import DashboardSetup from "./pages/dashboard/setup";
import AgentsList from "./pages/dashboard/agents";
import AgentDetail from "./pages/dashboard/agents/[id]";
import CallsList from "./pages/dashboard/calls";
import Settings from "./pages/dashboard/settings";
import Layout from "./components/layout";

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || "/" : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(238 86% 67%)", // #6366f1
    colorForeground: "hsl(210 40% 98%)",
    colorMutedForeground: "hsl(215 20.2% 65.1%)",
    colorDanger: "hsl(0 62.8% 30.6%)",
    colorBackground: "hsl(222 47% 11%)", // #111827
    colorInput: "hsl(225 50% 8%)", // #0a0f1e
    colorInputForeground: "hsl(210 40% 98%)",
    colorNeutral: "hsl(215 28% 17%)",
    fontFamily: "Inter, sans-serif",
    borderRadius: "0.5rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[#111827] rounded-2xl w-[440px] max-w-full overflow-hidden border border-[#1f2937]",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-white",
    headerSubtitle: "text-gray-400",
    socialButtonsBlockButtonText: "text-white font-medium",
    formFieldLabel: "text-gray-300 font-medium",
    footerActionLink: "text-indigo-400 hover:text-indigo-300",
    footerActionText: "text-gray-400",
    dividerText: "text-gray-500",
    identityPreviewEditButton: "text-indigo-400",
    formFieldSuccessText: "text-emerald-400",
    alertText: "text-red-400",
    logoBox: "mb-4",
    logoImage: "w-12 h-12",
    socialButtonsBlockButton: "border-[#1f2937] hover:bg-[#1f2937] bg-transparent text-white",
    formButtonPrimary: "bg-indigo-500 hover:bg-indigo-600 text-white font-semibold",
    formFieldInput: "bg-[#0a0f1e] border-[#1f2937] text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500",
    footerAction: "border-t border-[#1f2937] pt-4 mt-4",
    dividerLine: "bg-[#1f2937]",
    alert: "bg-red-950 border border-red-900",
    otpCodeFieldInput: "bg-[#0a0f1e] border-[#1f2937] text-white",
    formFieldRow: "mb-4",
    main: "gap-6",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#0a0f1e] px-4 py-12">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#0a0f1e] px-4 py-12">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/dashboard" />
      </Show>
      <Show when="signed-out">
        <Home />
      </Show>
    </>
  );
}

function ProtectedRoute({ component: Component }: { component: any }) {
  return (
    <>
      <Show when="signed-in">
        <Layout>
          <Component />
        </Layout>
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
    </>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <Switch>
          <Route path="/" component={HomeRedirect} />
          <Route path="/sign-in/*?" component={SignInPage} />
          <Route path="/sign-up/*?" component={SignUpPage} />
          
          <Route path="/dashboard" component={() => <ProtectedRoute component={DashboardHome} />} />
          <Route path="/dashboard/setup" component={() => <ProtectedRoute component={DashboardSetup} />} />
          <Route path="/dashboard/agents" component={() => <ProtectedRoute component={AgentsList} />} />
          <Route path="/dashboard/agents/:id" component={() => <ProtectedRoute component={AgentDetail} />} />
          <Route path="/dashboard/calls" component={() => <ProtectedRoute component={CallsList} />} />
          <Route path="/dashboard/settings" component={() => <ProtectedRoute component={Settings} />} />
          
          <Route component={() => (
            <div className="flex h-screen items-center justify-center text-white">404 Not Found</div>
          )} />
        </Switch>
        <Toaster theme="dark" />
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
