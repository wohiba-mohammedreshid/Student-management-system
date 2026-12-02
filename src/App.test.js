import { render, screen } from '@testing-library/react';
import App from './App';

test('shows the home overview when signed out', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /every student’s journey/i })).toBeInTheDocument();
});
