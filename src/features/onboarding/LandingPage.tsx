import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Compass, Cpu, GitBranch, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SAMPLE_DECISION, SAMPLE_SCENARIOS } from '@/domain/sampleDecision';

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-16">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="mx-auto max-w-3xl text-center"
      >
        <Badge tone="violet" className="mb-4">
          <Sparkles className="h-3 w-3" />
          Firebase AI Logic Hybrid Inference
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight text-text-primary sm:text-5xl">
          Your future isn&apos;t written. Explore what it could become.
        </h1>
        <p className="mt-4 text-base text-text-secondary sm:text-lg leading-relaxed">
          Doppelgänger maps consequential life and career decisions into three structured futures — Safe, Balanced, and Bold — separating grounded facts from assumptions so you decide with clarity.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/decisions/new">
            <Button size="lg">
              Explore Your Futures
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link to="/demo">
            <Button size="lg" variant="secondary">
              Explore Sample Decision
            </Button>
          </Link>
          <Link to="/dashboard">
            <Button size="lg" variant="ghost">
              Open Workspace
            </Button>
          </Link>
        </div>
      </motion.section>

      <section aria-label="Sample Three Futures Preview" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
              Fictional Sample Preview
            </p>
            <h2 className="text-lg font-semibold text-text-primary">
              {SAMPLE_DECISION.title}
            </h2>
          </div>
          <Link to="/demo" className="text-sm font-medium text-accent-blue hover:underline">
            Inspect full 19-point simulation →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {SAMPLE_SCENARIOS.map((scenario) => {
            const tone =
              scenario.pathType === 'safe'
                ? 'emerald'
                : scenario.pathType === 'balanced'
                  ? 'blue'
                  : 'violet';
            return (
              <Card key={scenario.id} className="flex flex-col justify-between">
                <CardHeader>
                  <Badge tone={tone} className="w-fit uppercase">
                    {scenario.pathType} path
                  </Badge>
                  <CardTitle className="pt-1">{scenario.title}</CardTitle>
                  <CardDescription>{scenario.tagline}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs text-text-secondary">
                  <p>{scenario.narrativeSummary}</p>
                  <div className="rounded-lg border border-border-subtle bg-bg-surface/70 p-2.5">
                    <span className="font-medium text-text-primary">Reversibility: </span>
                    {scenario.reversibilityNotes}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        <Card>
          <CardHeader>
            <Cpu className="h-5 w-5 text-accent-emerald mb-1" />
            <CardTitle>Local Intelligence First</CardTitle>
            <CardDescription>
              Routine preference and assumption extraction routes via <code className="font-mono text-xs">PREFER_ON_DEVICE</code> to Chrome Gemini Nano when available, with honest telemetry.
            </CardDescription>
          </CardHeader>
          <CardContent />
        </Card>
        <Card>
          <CardHeader>
            <GitBranch className="h-5 w-5 text-accent-blue mb-1" />
            <CardTitle>Non-Destructive What-Ifs</CardTitle>
            <CardDescription>
              Stress-test critical assumptions across 30d to 3y horizons without overwriting your original baseline paths.
            </CardDescription>
          </CardHeader>
          <CardContent />
        </Card>
        <Card>
          <CardHeader>
            <Lock className="h-5 w-5 text-accent-violet mb-1" />
            <CardTitle>Privacy & Explicit Consent</CardTitle>
            <CardDescription>
              No silent cloud transmission. Owner-isolated Firestore rules, full JSON export, and one-click account & data deletion.
            </CardDescription>
          </CardHeader>
          <CardContent />
        </Card>
      </section>

      <section className="rounded-2xl border border-border-subtle bg-bg-elevated/70 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 text-accent-emerald shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-medium text-text-primary">Structured exploration — never false prediction</p>
            <p className="text-text-secondary">
              Doppelgänger clearly separates your stated facts from unverified assumptions and hypothetical possibilities.
            </p>
          </div>
        </div>
        <Link to="/diagnostics" className="shrink-0">
          <Button variant="secondary" size="sm">
            <Compass className="h-4 w-4" />
            Inspect Hybrid AI Diagnostics
          </Button>
        </Link>
      </section>
    </div>
  );
}
