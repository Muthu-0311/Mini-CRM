import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Login from '../pages/Login.jsx';
import { AuthContext } from '../context/AuthContext.jsx';

function renderWithAuth(loginMock) {
  return render(
    <AuthContext.Provider value={{ login: loginMock, user: null, loading: false, isAuthenticated: false }}>
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('Login page', () => {
  let loginMock;

  beforeEach(() => {
    loginMock = vi.fn().mockResolvedValue({ id: '1', name: 'Jane' });
  });

  it('shows validation errors for empty submission', async () => {
    renderWithAuth(loginMock);
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/enter a valid email/i)).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it('calls login with entered credentials', async () => {
    renderWithAuth(loginMock);

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'jane@test.com' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith('jane@test.com', 'password123');
    });
  });
});
