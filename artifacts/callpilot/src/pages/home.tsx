import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useMemo, Component, type ReactNode } from "react";
import * as THREE from "three";
import { Link } from "wouter";
import { Phone, ArrowRight, Activity, Shield, Zap } from "lucide-react";

class WebGLErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode; fallback: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  render() { return this.state.hasError ? this.props.fallback : this.props.children; }
}

function ParticleNetwork() {
  const count = 150;
  const positions = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      p[i * 3] = (Math.random() - 0.5) * 10;
      p[i * 3 + 1] = (Math.random() - 0.5) * 10;
      p[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    return p;
  }, []);

  const ref = useRef<THREE.Points>(null);
  const linesRef = useRef<THREE.LineSegments>(null);

  useFrame((state) => {
    if (ref.current && linesRef.current) {
      ref.current.rotation.y = state.clock.elapsedTime * 0.05;
      ref.current.rotation.x = state.clock.elapsedTime * 0.02;
      linesRef.current.rotation.y = state.clock.elapsedTime * 0.05;
      linesRef.current.rotation.x = state.clock.elapsedTime * 0.02;
    }
  });

  const lines = useMemo(() => {
    const l = [];
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const x1 = positions[i * 3];
        const y1 = positions[i * 3 + 1];
        const z1 = positions[i * 3 + 2];
        const x2 = positions[j * 3];
        const y2 = positions[j * 3 + 1];
        const z2 = positions[j * 3 + 2];
        const dist = Math.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2 + (z1 - z2) ** 2);
        if (dist < 1.5) {
          l.push(x1, y1, z1, x2, y2, z2);
        }
      }
    }
    return new Float32Array(l);
  }, [positions]);

  return (
    <group>
      <points ref={ref}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[positions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.05}
          color="#818cf8"
          transparent
          opacity={0.8}
          sizeAttenuation
        />
      </points>
      <lineSegments ref={linesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[lines, 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#6366f1" transparent opacity={0.15} />
      </lineSegments>
    </group>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-hidden flex flex-col">
      {/* Navbar */}
      <header className="border-b border-white/5 bg-background/50 backdrop-blur-md fixed top-0 w-full z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Phone size={18} />
            </div>
            <span className="font-semibold text-lg tracking-tight">CallPilot</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/sign-in" className="text-sm text-gray-400 hover:text-white transition-colors">
              Sign In
            </Link>
            <Link href="/sign-up" className="text-sm bg-white text-black px-4 py-2 rounded-full font-medium hover:bg-gray-200 transition-colors">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 pt-16 relative">
        {/* 3D Background */}
        <div className="absolute inset-0 z-0">
          <WebGLErrorBoundary fallback={
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/20 via-background to-background" />
          }>
            <Canvas camera={{ position: [0, 0, 8], fov: 60 }}>
              <ParticleNetwork />
            </Canvas>
          </WebGLErrorBoundary>
          {/* Gradients */}
          <div className="absolute inset-0 bg-gradient-to-b from-background via-background/80 to-background pointer-events-none" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[600px] bg-indigo-500/10 blur-[120px] rounded-full pointer-events-none" />
        </div>

        <div className="max-w-7xl mx-auto px-6 relative z-10 pt-32 pb-24 lg:pt-48 lg:pb-32">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-sm font-medium mb-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
              </span>
              Command Center for AI Voice Agents
            </div>
            <h1 className="text-5xl lg:text-7xl font-bold tracking-tight text-white mb-8 leading-[1.1]">
              Deploy voice agents that actually <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">sound human.</span>
            </h1>
            <p className="text-xl text-gray-400 mb-10 max-w-2xl leading-relaxed">
              Automate inbound support, qualify outbound leads, and manage your entire phone network from a single, powerful dashboard.
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <Link href="/sign-up" className="w-full sm:w-auto flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white px-8 py-4 rounded-full font-semibold transition-all">
                Start Deploying <ArrowRight size={18} />
              </Link>
              <Link href="/sign-in" className="w-full sm:w-auto flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 px-8 py-4 rounded-full font-medium transition-all">
                View Dashboard
              </Link>
            </div>
          </div>
        </div>

        {/* Features grid */}
        <div className="max-w-7xl mx-auto px-6 relative z-10 pb-32">
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white/5 border border-white/10 p-8 rounded-2xl backdrop-blur-sm">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center mb-6">
                <Activity size={24} />
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">Real-time Telemetry</h3>
              <p className="text-gray-400">Monitor live calls, view transcripts as they happen, and jump in when human intervention is needed.</p>
            </div>
            <div className="bg-white/5 border border-white/10 p-8 rounded-2xl backdrop-blur-sm">
              <div className="w-12 h-12 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mb-6">
                <Zap size={24} />
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">Instant Deployment</h3>
              <p className="text-gray-400">Upload your knowledge base, select a voice profile, and assign a phone number in under 3 minutes.</p>
            </div>
            <div className="bg-white/5 border border-white/10 p-8 rounded-2xl backdrop-blur-sm">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-6">
                <Shield size={24} />
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">Enterprise Reliability</h3>
              <p className="text-gray-400">Built on top of leading telecom infrastructure ensuring your agents never miss a beat.</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}