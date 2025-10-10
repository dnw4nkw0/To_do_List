/**
 * Login Page
 * ==========
 * User authentication page.
 */

'use client';

import LoginForm from '@/components/auth/LoginForm';
import { withPublicRoute } from '@/contexts/AuthContext';

function LoginPage() {
  return <LoginForm />;
}

export default withPublicRoute(LoginPage);

