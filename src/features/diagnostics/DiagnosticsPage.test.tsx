import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ToastProvider } from '@/components/shared/ToastProvider';
import { AuthProvider } from '@/features/auth/AuthProvider';
import DiagnosticsPage from '@/features/diagnostics/DiagnosticsPage';

describe('DiagnosticsPage', () => {
  it('renders honest browser Prompt API status, Remote Config defaults, and task routing policy', async () => {
    render(
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter>
              <DiagnosticsPage />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>,
    );

    expect(
      await screen.findByRole('heading', { name: /Hybrid AI Diagnostics/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/gemini-3\.8-flash/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/gemini-3\.5-flash-lite/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Decision DNA Preference Extraction/i)).toBeInTheDocument();
    expect(screen.getByText(/Three Futures Simulation/i)).toBeInTheDocument();
  });
});
