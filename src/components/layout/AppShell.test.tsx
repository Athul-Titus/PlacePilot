import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { queryClient } from '@/lib/queryClient';
import { ThemeProvider } from '@/app/ThemeProvider';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { AppShell } from './AppShell';

describe('AppShell', () => {
  it('renders primary navigation and toggles theme', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <MemoryRouter initialEntries={['/']}>
              <Routes>
                <Route path="/" element={<AppShell />}>
                  <Route index element={<div>Dashboard Content</div>} />
                </Route>
              </Routes>
            </MemoryRouter>
          </AuthProvider>
        </QueryClientProvider>
      </ThemeProvider>,
    );

    expect(screen.getByText('PlacePilot')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('On-Campus')).toBeInTheDocument();
    expect(screen.getByText('Off-Campus')).toBeInTheDocument();
    expect(screen.getByText('Resume Vault')).toBeInTheDocument();
    expect(screen.getByText('Dashboard Content')).toBeInTheDocument();

    const themeBtn = screen.getByRole('button', { name: /switch to light theme/i });
    await user.click(themeBtn);
    expect(document.documentElement.classList.contains('light')).toBe(true);
  });
});
