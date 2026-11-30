import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthGuard } from './AuthGuard';
import * as AuthProviderModule from './AuthProvider';

describe('AuthGuard', () => {
  it('redirects unauthenticated users to /login', () => {
    vi.spyOn(AuthProviderModule, 'useAuth').mockReturnValue({
      session: null,
      user: null,
      isAuthorised: false,
      isLoading: false,
      isConfigured: true,
      signInWithGoogle: vi.fn(),
      signOut: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route element={<AuthGuard />}>
            <Route path="/" element={<div>Protected Home</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Login Page')).toBeInTheDocument();
    expect(screen.queryByText('Protected Home')).not.toBeInTheDocument();
  });

  it('redirects unauthorised users to /unauthorised', () => {
    vi.spyOn(AuthProviderModule, 'useAuth').mockReturnValue({
      session: null,
      user: { id: 'u1', email: 'intruder@example.com' } as never,
      isAuthorised: false,
      isLoading: false,
      isConfigured: true,
      signInWithGoogle: vi.fn(),
      signOut: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/unauthorised" element={<div>Unauthorised Screen</div>} />
          <Route element={<AuthGuard />}>
            <Route path="/" element={<div>Protected Home</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Unauthorised Screen')).toBeInTheDocument();
    expect(screen.queryByText('Protected Home')).not.toBeInTheDocument();
  });

  it('renders protected content for authorised users', () => {
    vi.spyOn(AuthProviderModule, 'useAuth').mockReturnValue({
      session: null,
      user: { id: 'u1', email: 'owner@example.com' } as never,
      isAuthorised: true,
      isLoading: false,
      isConfigured: true,
      signInWithGoogle: vi.fn(),
      signOut: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route element={<AuthGuard />}>
            <Route path="/" element={<div>Protected Home</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Protected Home')).toBeInTheDocument();
  });
});
