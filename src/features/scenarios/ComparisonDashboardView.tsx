import * as React from 'react';
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { SlidersHorizontal } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { deriveScenarioComparison } from '@/domain/decisionEngine';
import type { DecisionScenario, PriorityWeight } from '@/types/domain';

interface ComparisonDashboardViewProps {
  scenarios: DecisionScenario[];
  initialPriorities: PriorityWeight[];
}

export function ComparisonDashboardView({
  scenarios,
  initialPriorities,
}: ComparisonDashboardViewProps) {
  const [weights, setWeights] = React.useState<PriorityWeight[]>(initialPriorities);

  React.useEffect(() => {
    setWeights(initialPriorities);
  }, [initialPriorities]);

  const comparison = React.useMemo(
    () => deriveScenarioComparison(scenarios, weights),
    [scenarios, weights],
  );

  const byPath = React.useMemo(() => {
    const map = new Map(scenarios.map((s) => [s.pathType, s]));
    return {
      safe: map.get('safe'),
      balanced: map.get('balanced'),
      bold: map.get('bold'),
    };
  }, [scenarios]);

  const radarData = [
    {
      metric: 'Financial Stability',
      Safe: byPath.safe?.heuristicScores.financialStability ?? 0,
      Balanced: byPath.balanced?.heuristicScores.financialStability ?? 0,
      Bold: byPath.bold?.heuristicScores.financialStability ?? 0,
    },
    {
      metric: 'Upside Potential',
      Safe: byPath.safe?.heuristicScores.upsidePotential ?? 0,
      Balanced: byPath.balanced?.heuristicScores.upsidePotential ?? 0,
      Bold: byPath.bold?.heuristicScores.upsidePotential ?? 0,
    },
    {
      metric: 'Autonomy',
      Safe: byPath.safe?.heuristicScores.autonomy ?? 0,
      Balanced: byPath.balanced?.heuristicScores.autonomy ?? 0,
      Bold: byPath.bold?.heuristicScores.autonomy ?? 0,
    },
    {
      metric: 'Sustainability',
      Safe: byPath.safe?.heuristicScores.emotionalSustainability ?? 0,
      Balanced: byPath.balanced?.heuristicScores.emotionalSustainability ?? 0,
      Bold: byPath.bold?.heuristicScores.emotionalSustainability ?? 0,
    },
    {
      metric: 'Learning Speed',
      Safe: byPath.safe?.heuristicScores.learningVelocity ?? 0,
      Balanced: byPath.balanced?.heuristicScores.learningVelocity ?? 0,
      Bold: byPath.bold?.heuristicScores.learningVelocity ?? 0,
    },
    {
      metric: 'Reversibility',
      Safe: byPath.safe?.heuristicScores.reversibility ?? 0,
      Balanced: byPath.balanced?.heuristicScores.reversibility ?? 0,
      Bold: byPath.bold?.heuristicScores.reversibility ?? 0,
    },
  ];

  return (
    <div className="space-y-6">
      <Alert tone="info" title="Heuristic Estimate — Visual Trade-Off Aid Only">
        {comparison.disclaimer}
      </Alert>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>6-Axis Trade-Off Radar</CardTitle>
              <Badge tone="amber">Heuristic Estimate</Badge>
            </div>
            <CardDescription>
              Relative profile across Safe, Balanced, and Bold futures (1–10 scale).
            </CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="72%">
                <PolarGrid stroke="rgba(148, 163, 184, 0.25)" />
                <PolarAngleAxis
                  dataKey="metric"
                  tick={{ fill: '#8a9bb5', fontSize: 11 }}
                />
                <PolarRadiusAxis angle={30} domain={[0, 10]} tick={false} axisLine={false} />
                <Radar
                  name="Safe"
                  dataKey="Safe"
                  stroke="#34d399"
                  fill="#34d399"
                  fillOpacity={0.18}
                />
                <Radar
                  name="Balanced"
                  dataKey="Balanced"
                  stroke="#38bdf8"
                  fill="#38bdf8"
                  fillOpacity={0.2}
                />
                <Radar
                  name="Bold"
                  dataKey="Bold"
                  stroke="#8b5cf6"
                  fill="#8b5cf6"
                  fillOpacity={0.2}
                />
                <Legend />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-accent-blue" />
              Interactive Priority Re-Weighting
            </CardTitle>
            <CardDescription>
              Adjust your priority sliders to see how weighted heuristic alignment shifts in real time.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2.5">
              {weights.map((item, idx) => (
                <div key={item.priority} className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-text-secondary">{item.priority}</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={item.weight}
                      aria-label={`Priority weight ${item.priority}`}
                      onChange={(e) =>
                        setWeights((prev) =>
                          prev.map((p, i) =>
                            i === idx ? { ...p, weight: Number(e.target.value) } : p,
                          ),
                        )
                      }
                      className="accent-accent-blue"
                    />
                    <span className="w-5 text-right font-mono text-text-primary">
                      {item.weight}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-border-subtle pt-4 space-y-2">
              <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                Weighted Heuristic Alignment (Estimate)
              </p>
              {comparison.weightedHeuristicRanking.map((item, rank) => (
                <div
                  key={item.pathType}
                  className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-surface/60 px-3.5 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-text-muted">#{rank + 1}</span>
                    <span className="font-medium text-text-primary">{item.title}</span>
                  </div>
                  <Badge
                    tone={
                      item.pathType === 'safe'
                        ? 'emerald'
                        : item.pathType === 'balanced'
                          ? 'blue'
                          : 'violet'
                    }
                  >
                    {item.weightedScore.toFixed(1)} / 10
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Side-by-Side Qualitative Matrix</CardTitle>
          <CardDescription>
            Direct qualitative comparison across security, momentum, stress exposure, flexibility, and reversibility.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-subtle text-text-muted">
                  <th className="py-2.5 pr-4 font-medium">Dimension</th>
                  <th className="py-2.5 pr-4 font-medium text-accent-emerald">Safe</th>
                  <th className="py-2.5 pr-4 font-medium text-accent-blue">Balanced</th>
                  <th className="py-2.5 font-medium text-accent-violet">Bold</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-text-secondary">
                {comparison.dimensionComparisons.map((row) => (
                  <tr key={row.dimension}>
                    <td className="py-3 pr-4 font-medium text-text-primary">{row.dimension}</td>
                    <td className="py-3 pr-4">{row.safe}</td>
                    <td className="py-3 pr-4">{row.balanced}</td>
                    <td className="py-3">{row.bold}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
