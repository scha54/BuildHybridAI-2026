import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ToastProvider } from '@/components/shared/ToastProvider';
import { AuthProvider } from '@/features/auth/AuthProvider';
import DecisionWizardPage from '@/features/decisions/DecisionWizardPage';
import SimulationWorkspacePage from '@/features/scenarios/SimulationWorkspacePage';

globalThis.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

describe('DecisionWizardPage 7-step flow', () => {
  it('validates step 1, progresses through all 7 steps, and generates a Demo Template simulation', async () => {
    const user = userEvent.setup();
    window.localStorage.clear();

    render(
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={['/decisions/new']}>
              <Routes>
                <Route path="/decisions/new" element={<DecisionWizardPage />} />
                <Route path="/decisions/:decisionId" element={<SimulationWorkspacePage />} />
              </Routes>
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>,
    );

    // Step 1 validation check
    await user.click(screen.getByRole('button', { name: /Continue/i }));
    expect(await screen.findByText(/Please resolve before continuing/i)).toBeInTheDocument();

    // Fill Step 1
    await user.type(
      screen.getByLabelText(/Decision Title/i),
      'Relocate to Seattle for Staff Role',
    );
    await user.type(
      screen.getByLabelText(/Core Decision Question/i),
      'Should I relocate to Seattle for a staff engineering role or stay remote?',
    );
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 2: Situation
    expect(await screen.findByLabelText(/Current Situation/i)).toBeInTheDocument();
    await user.type(
      screen.getByLabelText(/Current Situation/i),
      'I currently work remotely with 8 months of savings and strong local ties.',
    );
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 3: Options (pre-populated with 3 valid options)
    expect(await screen.findByText(/Define 2 to 6 distinct options/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 4: Constraints
    expect(await screen.findByLabelText(/Primary Decision Horizon/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 5: Assumptions
    expect(await screen.findByText(/Key Assumptions/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 6: Priorities
    expect(await screen.findByText(/Weight what matters most/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 7: Review & Simulate
    expect(
      await screen.findByText(/Local-First Brief Summary & Assumption Check/i),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: /Summarize & Extract Hidden Assumptions/i }),
    );
    expect(await screen.findByText(/Structured Brief/i)).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Generate Three Futures \(Demo Template\)/i }),
    );

    expect(
      await screen.findByRole('heading', { name: /Relocate to Seattle for Staff Role/i }),
    ).toBeInTheDocument();
  }, 15_000);
});
