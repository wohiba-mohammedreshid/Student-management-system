import { apiRequest } from './httpApi';

export async function signInDemoAccount({ role, email, password }) {
  const { user } = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      schoolSlug: process.env.REACT_APP_SCHOOL_SLUG || undefined,
      role,
      email: email.trim().toLowerCase(),
      password,
    }),
  });
  return user;
}

export async function getCurrentUser() {
  const { user } = await apiRequest('/auth/me');
  return user;
}

export async function signOut() {
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } catch (error) {
    if (!/sign in|unauthenticated/i.test(error.message)) throw error;
  }
}
