import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { FINISH_TOAST_MESSAGES } from '../lib/finishToast.js';
import { FinishToast } from './FinishToast.js';

describe('FinishToast', () => {
  it('muestra el mensaje que recibe', () => {
    render(<FinishToast message={FINISH_TOAST_MESSAGES.delivered} />);

    expect(screen.getByRole('status')).toHaveTextContent(
      FINISH_TOAST_MESSAGES.delivered,
    );
  });

  it('no renderiza nada sin mensaje', () => {
    render(<FinishToast message={null} />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
