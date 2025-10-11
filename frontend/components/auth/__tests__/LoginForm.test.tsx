import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import LoginForm from '../LoginForm';
import { useAuth } from '@/contexts/AuthContext';

// Mock the useAuth hook
jest.mock('@/contexts/AuthContext');

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

describe('LoginForm', () => {
  it('renders email and password inputs', () => {
    mockUseAuth.mockReturnValue({
      login: jest.fn(),
      user: null,
      loading: false,
      logout: jest.fn(),
      refreshUser: jest.fn(),
    });
    render(<LoginForm />);
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  });

  it('calls login function on form submit', () => {
    const loginMock = jest.fn();
    mockUseAuth.mockReturnValue({
      login: loginMock,
      user: null,
      loading: false,
      logout: jest.fn(),
      refreshUser: jest.fn(),
    });
    render(<LoginForm />);
    
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'password' } });
    fireEvent.click(screen.getByRole('button', { name: /login/i }));
    
    expect(loginMock).toHaveBeenCalledWith('test@example.com', 'password');
  });
});
