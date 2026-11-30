import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ChatAsistente from './ChatAsistente';
import { AsistenteProvider } from '../context/AsistenteContext';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { CLAVE_FINDI, MAX_MENSAJES, guardarConversacion, leerConversacion, mensajesRecuperados } from '../utils/conversacionFindi';
import { buscarObjetos, cerrarSesionServidor, interpretarConIA, listarCategorias } from '../services/api';

vi.mock('../services/api', async (importOriginal) => ({
  ...await importOriginal(),
  buscarObjetos: vi.fn(),
  cerrarSesionServidor: vi.fn(),
  interpretarConIA: vi.fn(),
  listarCategorias: vi.fn(),
}));

const PREGUNTA = '¿Cómo funciona FoundIA?';
const ANA = { id: 1, nombre: 'Ana' };
const LUIS = { id: 2, nombre: 'Luis' };

function BotonSalir() {
  const { logout } = useAuth();
  return <button type="button" onClick={logout}>Salir de la cuenta</button>;
}

// Cada montaje equivale a abrir o recargar la página: solo queda lo guardado en el navegador
const montar = () => render(
  <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <AuthProvider>
      <AsistenteProvider>
        <BotonSalir />
        <ChatAsistente />
      </AsistenteProvider>
    </AuthProvider>
  </MemoryRouter>,
);
const recargar = () => { cleanup(); return montar(); };
const entrar = (usuario) => {
  localStorage.setItem('token', `jwt-${usuario.id}`);
  localStorage.setItem('usuario', JSON.stringify(usuario));
};
const chat = () => screen.queryByRole('dialog', { name: /FINDI/ });
const guardado = () => sessionStorage.getItem(CLAVE_FINDI) || '';

async function preguntar(texto = PREGUNTA) {
  const user = userEvent.setup();
  if (!chat()) await user.click(screen.getByRole('button', { name: /abrir asistente/i }));
  await user.type(screen.getByRole('textbox', { name: /escribe tu mensaje/i }), texto);
  await user.click(screen.getByRole('button', { name: 'Enviar mensaje' }));
  return user;
}
const respondio = () => waitFor(() => expect(within(chat()).getAllByText('Respuesta del motor local').length).toBeGreaterThan(0));

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  listarCategorias.mockResolvedValue([]);
  buscarObjetos.mockResolvedValue([]);
  interpretarConIA.mockResolvedValue(null);
  cerrarSesionServidor.mockResolvedValue({});
});
afterEach(() => { cleanup(); localStorage.clear(); });

describe('FINDI conserva la conversación hasta que la persona la termina', () => {
  it('al recargar, el chat sigue abierto con la pregunta y la respuesta', async () => {
    montar();
    await preguntar();
    await respondio();
    recargar();
    expect(chat()).toBeTruthy();
    expect(within(chat()).getByText(PREGUNTA)).toBeTruthy();
    expect(within(chat()).getByText('Respuesta del motor local')).toBeTruthy();
    // Sigue conversando después de recargar, sin perder lo anterior
    await preguntar('¿Qué es una custodia?');
    await waitFor(() => expect(within(chat()).getAllByText('Respuesta del motor local')).toHaveLength(2));
    expect(within(chat()).getByText(PREGUNTA)).toBeTruthy();
  });

  it('la X solo oculta el chat: al recargar sigue cerrado y al abrirlo está la conversación', async () => {
    montar();
    const user = await preguntar();
    await respondio();
    await user.click(within(chat()).getByRole('button', { name: 'Cerrar asistente' }));
    recargar();
    expect(chat()).toBeNull();
    await userEvent.setup().click(screen.getByRole('button', { name: /abrir asistente/i }));
    expect(within(chat()).getByText(PREGUNTA)).toBeTruthy();
  });

  it('pide confirmar antes de terminar; cancelar o Escape no borran ni cierran nada', async () => {
    montar();
    expect(screen.queryByRole('button', { name: 'Terminar conversación' })).toBeNull();
    const user = await preguntar();
    await respondio();
    await user.click(screen.getByRole('button', { name: 'Terminar conversación' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }));
    expect(within(chat()).getByText(PREGUNTA)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Terminar conversación' }));
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(within(chat()).getByText(PREGUNTA)).toBeTruthy();
  });

  it('al terminar se borra, queda lista para otra y no vuelve al recargar', async () => {
    montar();
    const user = await preguntar();
    await respondio();
    await user.click(screen.getByRole('button', { name: 'Terminar conversación' }));
    await user.click(screen.getByRole('button', { name: 'Sí, terminar' }));
    expect(screen.queryByText(PREGUNTA)).toBeNull();
    expect(screen.getByText(/Conversación terminada/)).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Accesos rápidos' })).toBeTruthy();
    expect(guardado()).not.toContain(PREGUNTA);
    recargar();
    expect(screen.queryByText(PREGUNTA)).toBeNull();
  });

  it('una respuesta que llega después de terminar no aparece', async () => {
    let responderIA;
    interpretarConIA.mockReturnValue(new Promise((r) => { responderIA = r; }));
    montar();
    const user = await preguntar();
    await waitFor(() => expect(interpretarConIA).toHaveBeenCalled());
    await user.click(screen.getByRole('button', { name: 'Terminar conversación' }));
    await user.click(screen.getByRole('button', { name: 'Sí, terminar' }));
    await act(async () => { responderIA(null); });
    expect(screen.queryByText('Respuesta del motor local')).toBeNull();
    expect(guardado()).not.toContain(PREGUNTA);
  });

  it('si la página se recarga antes de responder, ofrece reintentar', async () => {
    interpretarConIA.mockReturnValueOnce(new Promise(() => {}));
    montar();
    await preguntar();
    await waitFor(() => expect(interpretarConIA).toHaveBeenCalled());
    recargar();
    expect(screen.getByText('La página se recargó antes de que pudiera responder.')).toBeTruthy();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Reintentar' }));
    await respondio();
    expect(screen.getAllByText(PREGUNTA)).toHaveLength(1);
  });
});

describe('La conversación con FINDI es de una sola cuenta', () => {
  it('lo conversado sin sesión continúa al iniciarla', async () => {
    montar();
    await preguntar();
    await respondio();
    cleanup();
    entrar(ANA);
    montar();
    expect(within(chat()).getByText(PREGUNTA)).toBeTruthy();
  });

  it('la misma cuenta la conserva al volver a entrar, pero otra cuenta no la ve', async () => {
    entrar(ANA);
    montar();
    await preguntar();
    await respondio();
    recargar();
    expect(screen.getByText(PREGUNTA)).toBeTruthy();
    cleanup();
    entrar(LUIS);
    montar();
    expect(screen.queryByText(PREGUNTA)).toBeNull();
    expect(chat()).toBeNull();
    expect(guardado()).not.toContain(PREGUNTA);
  });

  it('cerrar sesión la borra de la pantalla y del navegador, y no reaparece con una respuesta tardía', async () => {
    entrar(ANA);
    montar();
    const user = await preguntar();
    await respondio();
    let responderIA;
    interpretarConIA.mockReturnValue(new Promise((r) => { responderIA = r; }));
    await preguntar('pregunta privada de Ana');
    await user.click(screen.getByRole('button', { name: 'Salir de la cuenta' }));
    expect(chat()).toBeNull();
    expect(guardado()).toBe('');
    await act(async () => { responderIA(null); });
    expect(guardado()).toBe('');
    recargar();
    await userEvent.setup().click(screen.getByRole('button', { name: /abrir asistente/i }));
    expect(screen.queryByText(PREGUNTA)).toBeNull();
    expect(screen.queryByText('pregunta privada de Ana')).toBeNull();
  });
});

describe('Lo que se guarda de la conversación', () => {
  const bot = { id: 'bienvenida', de: 'bot', texto: 'Hola' };

  it('no guarda las fotos ni las acciones que llevan un archivo', () => {
    guardarConversacion({
      dueno: 1, abierto: true,
      mensajes: [bot, { id: 1, de: 'usuario', texto: 'Busca esto', foto: 'blob:foto-privada' }, {
        id: 2, de: 'bot', texto: 'Listo',
        acciones: [{ texto: 'Publicar con esta foto', to: '/publicar', state: { fotoAdjunta: {} } }, { texto: 'Buscar', to: '/buscar' }],
      }],
    });
    expect(guardado()).not.toMatch(/blob:|fotoAdjunta/);
    const { mensajes } = leerConversacion(1);
    expect(mensajes[1].fotoNoGuardada).toBe(true);
    expect(mensajes[2].acciones).toEqual([{ texto: 'Buscar', to: '/buscar' }]);
  });

  it('guarda como máximo los últimos mensajes', () => {
    const mensajes = Array.from({ length: MAX_MENSAJES + 5 }, (_, i) => ({ id: i + 1, de: 'bot', texto: `m${i + 1}` }));
    guardarConversacion({ dueno: null, abierto: false, mensajes });
    const leidos = leerConversacion(null).mensajes;
    expect(leidos).toHaveLength(MAX_MENSAJES);
    expect(leidos.at(-1).texto).toBe(`m${MAX_MENSAJES + 5}`);
  });

  it('un dato dañado se descarta sin romper el chat', () => {
    sessionStorage.setItem(CLAVE_FINDI, '{dañado');
    expect(leerConversacion(null)).toBeNull();
    expect(guardado()).toBe('');
  });

  it('una búsqueda con foto interrumpida pide elegir la foto otra vez, sin reintento de texto', () => {
    const recuperados = mensajesRecuperados({ mensajes: [bot, { id: 1, de: 'usuario', texto: 'Busca', fotoNoGuardada: true }] });
    expect(recuperados.at(-1).texto).toMatch(/Vuelve a elegir la foto/);
    expect(recuperados.at(-1).reintentar).toBeUndefined();
  });
});
