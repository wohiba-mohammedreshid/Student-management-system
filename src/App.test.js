import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the student management page', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /student management/i })).toBeInTheDocument();
});
