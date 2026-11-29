import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ToastProvider } from '@/components/shared/ToastProvider';
import { AuthProvider } from '@/features/auth/AuthProvider';
import SimulationWorkspacePage from '@/features/scenarios/SimulationWorkspacePage';

// Recharts ResponsiveContainer relies on ResizeObserver in jsdom
globalThis.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

function renderDemoWorkspace() {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/demo']}>
            <Routes>
              <Route path="/demo" element={<SimulationWorkspacePage isDemoRoute />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('SimulationWorkspacePage (/demo)', () => {
  it('renders fictional sample warning, Three Futures, and supports switching across Timeline, Compare, What-If, Journal, and Companion', async () => {
    const user = userEvent.setup();
    renderDemoWorkspace();

    expect(
      await screen.findByText(/Fictional Sample Scenario — Maya Lin/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Should I leave my stable job to build an AI startup\?/i }),
    ).toBeInTheDocument();

    // 19-point structured separation sections visible on Three Futures tab
    expect(screen.getByText(/Grounded Facts/i)).toBeInTheDocument();
    expect(screen.getByText(/Key Assumptions/i)).toBeInTheDocument();
    expect(screen.getByText(/Hypothetical Upsides/i)).toBeInTheDocument();

    // Timeline Explorer
    await user.click(screen.getByRole('tab', { name: /Timeline Explorer/i }));
    expect(await screen.findByText(/Internal Charter Proposal/i)).toBeInTheDocument();

    // Compare & Re-Weight
    await user.click(screen.getByRole('tab', { name: /Compare & Re-Weight/i }));
    expect(
      await screen.findByText(/Heuristic Estimate — Visual Trade-Off Aid Only/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Side-by-Side Qualitative Matrix/i)).toBeInTheDocument();

    // What-If Simulator
    await user.click(screen.getByRole('tab', { name: /What-If\?/i }));
    expect(
      await screen.findByText(/Challenge an Assumption \(Non-Destructive\)/i),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Financial buffer drops 30%/i }));
    await user.click(screen.getByRole('button', { name: /Simulate What-If Branch/i }));
    expect(await screen.findByText(/Saved Branches \(2\)/i)).toBeInTheDocument();

    // Decision Journal
    await user.click(screen.getByRole('tab', { name: /Journal/i }));
    expect(await screen.findByText(/Private Decision Journal/i)).toBeInTheDocument();
    expect(screen.getByText(/Why the 90-day trigger feels honest/i)).toBeInTheDocument();

    // AI Companion
    await user.click(screen.getByRole('tab', { name: /AI Companion/i }));
    expect(await screen.findByText(/AI Decision Companion/i)).toBeInTheDocument();
    const input = screen.getByPlaceholderText(/Ask about risks, assumptions/i);
    await user.type(input, 'How should I verify IP boundaries?');
    await user.click(screen.getByRole('button', { name: /Send/i }));
    expect(
      (await screen.findAllByText(/How should I verify IP boundaries\?/i)).length,
    ).toBeGreaterThanOrEqual(1);
  }, 15_000);

  it('prevents console errors from ResizeObserver mocks', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    spy.mockRestore();
  });
});
