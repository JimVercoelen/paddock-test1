import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { App } from './App';

describe('App', () => {
  it('shows the empty trip list placeholder', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Trips' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'No trips yet' })).toBeInTheDocument();
    expect(screen.getByText('Saved on this phone only.')).toBeInTheDocument();
  });
});
