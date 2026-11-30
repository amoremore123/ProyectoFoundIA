import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { TemaProvider } from '../context/TemaContext';
import Navbar from './Navbar';
import { getFotoPerfil } from '../services/api';
import { avisarCambioFotoPerfil } from '../hooks/useMiFotoPerfil';

vi.mock('../services/api', async (original) => ({ ...await original(), getFotoPerfil: vi.fn() }));
vi.mock('../hooks/useNotificaciones', () => ({ useNotificaciones: () => ({ noLeidas: 0 }) }));

function abrir(conSesion = true) {
  if (conSesion) {
    localStorage.setItem('token', 'prueba');
    localStorage.setItem('usuario', JSON.stringify({ id: 4, nombre: 'Carla', apellido: 'Flores' }));
  }
  return render(<MemoryRouter><TemaProvider><AuthProvider><Navbar /></AuthProvider></TemaProvider></MemoryRouter>);
}
const avatar = () => screen.getByRole('link', { name: /Perfil/ });

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  URL.createObjectURL = vi.fn(() => 'blob:mi-foto');
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => { cleanup(); localStorage.clear(); });

it('H64: con foto, el avatar de la barra la muestra en vez de las iniciales', async () => {
  getFotoPerfil.mockResolvedValue(new Blob(['x'], { type: 'image/png' }));
  abrir();
  await waitFor(() => expect(avatar().querySelector('img')?.getAttribute('src')).toBe('blob:mi-foto'));
  expect(avatar().textContent).not.toContain('CF');
});

it('H64: sin foto (404) o si falla, quedan las iniciales', async () => {
  getFotoPerfil.mockResolvedValueOnce(null);
  abrir();
  await waitFor(() => expect(getFotoPerfil).toHaveBeenCalled());
  expect(avatar().textContent).toContain('CF');
  expect(avatar().querySelector('img')).toBeNull();
  cleanup();
  getFotoPerfil.mockRejectedValueOnce(new Error('Sin conexión'));
  abrir();
  await waitFor(() => expect(getFotoPerfil).toHaveBeenCalledTimes(2));
  expect(avatar().textContent).toContain('CF');
});

it('H64: al subir o quitar la foto, la barra se actualiza sin recargar', async () => {
  getFotoPerfil.mockResolvedValueOnce(null).mockResolvedValueOnce(new Blob(['x'], { type: 'image/png' })).mockResolvedValueOnce(null);
  abrir();
  await waitFor(() => expect(getFotoPerfil).toHaveBeenCalledTimes(1));
  expect(avatar().querySelector('img')).toBeNull();
  await act(async () => { avisarCambioFotoPerfil(); });
  await waitFor(() => expect(avatar().querySelector('img')).toBeTruthy());
  await act(async () => { avisarCambioFotoPerfil(); });
  await waitFor(() => expect(avatar().querySelector('img')).toBeNull());
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mi-foto');
});

it('sin sesión no pide la foto', () => {
  abrir(false);
  expect(getFotoPerfil).not.toHaveBeenCalled();
  expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toBeTruthy();
});
