import React from 'react';
import { render, screen } from '@testing-library/react';
import LandingPage from './LandingPage';

test('renders the TradedByDesign landing page', () => {
  render(<LandingPage />);
  expect(screen.getByText(/fundamental fx bias, scored automatically/i)).toBeInTheDocument();
});
