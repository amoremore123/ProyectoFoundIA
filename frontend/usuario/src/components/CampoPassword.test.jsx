import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CampoPassword from './CampoPassword';

afterEach(cleanup);

function Formulario({ alEnviar = () => {}, ...props }) {
  const [valor, setValor] = useState('');
  return (
    <form onSubmit={(e) => { e.preventDefault(); alEnviar(); }}>
      <CampoPassword etiqueta="Contraseña" value={valor} onChange={(e) => setValor(e.target.value)} {...props} />
    </form>
  );
}

describe('Ojito de la contraseña', () => {
  it('empieza oculta; el ojito la muestra y la vuelve a ocultar sin perder lo escrito ni enviar el formulario', async () => {
    const user = userEvent.setup();
    const alEnviar = vi.fn();
    render(<Formulario alEnviar={alEnviar} />);
    const campo = screen.getByLabelText('Contraseña *');
    const ojito = screen.getByRole('button', { name: 'Mostrar contraseña' });
    await user.type(campo, 'Clave#123');
    expect(campo.type).toBe('password');
    expect(ojito.getAttribute('aria-pressed')).toBe('false');

    await user.click(ojito);
    expect(campo.type).toBe('text');
    expect(campo.value).toBe('Clave#123');
    expect(ojito.getAttribute('aria-pressed')).toBe('true');

    await user.click(ojito);
    expect(campo.type).toBe('password');
    expect(alEnviar).not.toHaveBeenCalled();
  });

  it('se puede usar con el teclado', async () => {
    const user = userEvent.setup();
    render(<Formulario />);
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    await user.keyboard('{Enter}');
    expect(screen.getByLabelText('Contraseña *').type).toBe('text');
  });

  it('el error queda asociado al campo', () => {
    render(<Formulario error="Es obligatoria" />);
    const campo = screen.getByLabelText('Contraseña *');
    expect(campo.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(campo.getAttribute('aria-describedby')).textContent).toBe('Es obligatoria');
  });
});
