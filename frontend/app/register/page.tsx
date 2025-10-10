/**
 * Register Page
 * =============
 * User registration page.
 */

'use client';

import RegisterForm from '@/components/auth/RegisterForm';
import { withPublicRoute } from '@/contexts/AuthContext';

function RegisterPage() {
  return <RegisterForm />;
}

export default withPublicRoute(RegisterPage);

