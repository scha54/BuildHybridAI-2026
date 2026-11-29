import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { App } from '@/App';

describe('App foundation shell', () => {
  it('renders landing hero headline and navigation', async () => {
    render(<App />);
    expect(
      await screen.findByRole(
        'heading',
        {
          name: /Your future isn't written\. Explore what it could become\./i,
        },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Doppelgänger/i })).toBeInTheDocument();
  });
});
