import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import Detalle from './Detalle';
import { compararFotosCoincidencias, marcarDevuelto, getCoincidencias, getMiReclamoCustodia, getObjeto, getQrRetiro, iniciarContacto, reclamarObjeto } from '../services/api';

vi.mock('../services/api', async (importOriginal) => ({
  ...await importOriginal(),
  getCoincidencias: vi.fn(),
  getObjeto: vi.fn(),
  iniciarContacto: vi.fn(),
  reclamarObjeto: vi.fn(),
  getMiReclamoCustodia: vi.fn(async () => ({ estado: 'SIN_RECLAMO' })),
  getQrRetiro: vi.fn(),
  compararFotosCoincidencias: vi.fn(),
  marcarDevuelto: vi.fn(),
}));
vi.mock('qrcode', () => ({ default: { toDataURL: vi.fn(async () => 'data:image/png;base64,QR') } }));

const objetoPerdido = {
  id: 15,
  nombre: 'Mochila extraviada',
  descripcion: 'Mochila azul',
  ubicacion: 'Biblioteca',
  fechaObjeto: '2026-10-18',
  tipo: 'PERDIDO',
  estado: 'ACTIVO',
  categoria: { id: 3, nombre: 'Mochila' },
  publicadoPor: { id: 1, nombre: 'Amalia', apellido: 'A.' },
  fotos: [],
};

const encontrado = {
  objetoId: 27,
  nombre: 'Mochila encontrada',
  tipo: 'ENCONTRADO',
  categoria: 'Mochila',
  ubicacion: 'Biblioteca',
  fechaObjeto: '2026-10-18',
  porcentaje: 90,
  nivel: 'ALTA',
};

function renderizar(conToken) {
  localStorage.clear();
  if (conToken) {
    localStorage.setItem('token', 'token-prueba');
    localStorage.setItem('usuario', JSON.stringify({ id: 1, nombre: 'Amalia' }));
  }
  return render(
    <MemoryRouter initialEntries={['/objeto/15']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <Routes>
          <Route path="/objeto/:id" element={<Detalle />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  getObjeto.mockResolvedValue(objetoPerdido);
  getCoincidencias.mockResolvedValue([encontrado]);
  iniciarContacto.mockResolvedValue({ id: 4, estado: 'PENDIENTE', repetido: false });
  reclamarObjeto.mockResolvedValue({ id: 3, estado: 'PENDIENTE', repetido: false });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('H18 - contacto desde coincidencia de un objeto propio', () => {
  it('permite enviar contacto al dueño del hallazgo sin mostrar datos personales', async () => {
    const conToken = renderizar(true);
    await screen.findByRole('heading', { name: 'Mochila encontrada' });
    expect(screen.getByText('Amalia A.')).toBeTruthy();
    // El número que pide Custodia del panel («#12») se ve en la publicación
    expect(screen.getByText(/^Publicación #\d+$/)).toBeTruthy();
    expect(screen.queryByText(/@/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Contactar' }));
    expect(await screen.findByText('Solicitud de contacto enviada.')).toBeTruthy();
    expect(iniciarContacto).toHaveBeenCalledWith(objetoPerdido.id, encontrado.objetoId);
    expect(screen.queryByRole('button', { name: 'Contactar' })).toBeNull();
    conToken.unmount();
  });

  it('no ofrece iniciar contacto a visitantes sin sesión', async () => {
    renderizar(false);
    await screen.findByRole('heading', { name: 'Mochila encontrada' });
    expect(screen.queryByRole('button', { name: 'Contactar' })).toBeNull();
    expect(iniciarContacto).not.toHaveBeenCalled();
  });

  it('si falla muestra el error en la tarjeta y permite reintentar sin éxito ficticio', async () => {
    iniciarContacto.mockRejectedValueOnce(new Error('Sin conexión'));
    renderizar(true);
    await screen.findByRole('heading', { name: 'Mochila encontrada' });

    fireEvent.click(screen.getByRole('button', { name: 'Contactar' }));
    const alerta = await screen.findByRole('alert');
    expect(alerta.closest('.coincidencia-card')).toBeTruthy();
    expect(screen.queryByText('Solicitud de contacto enviada.')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar contacto' }));
    expect(await screen.findByText('Solicitud de contacto enviada.')).toBeTruthy();
    await waitFor(() => expect(iniciarContacto).toHaveBeenCalledTimes(2));
  });

  it('explica qué genera el contacto al dueño del objeto perdido', async () => {
    renderizar(true);
    await screen.findByRole('heading', { name: 'Mochila encontrada' });
    expect(screen.getByText(/quien lo encontró recibirá un aviso/)).toBeTruthy();
  });

  it('un contacto repetido se informa sin enviar otro aviso nuevo', async () => {
    iniciarContacto.mockResolvedValueOnce({ id: 4, estado: 'PENDIENTE', repetido: true });
    renderizar(true);
    await screen.findByRole('heading', { name: 'Mochila encontrada' });
    fireEvent.click(screen.getByRole('button', { name: 'Contactar' }));
    expect(await screen.findByText('Ya habías enviado una solicitud de contacto.')).toBeTruthy();
  });
});

const hallazgoAjeno = {
  ...objetoPerdido,
  id: 27,
  nombre: 'Mochila encontrada',
  tipo: 'ENCONTRADO',
  publicadoPor: { id: 2, nombre: 'Bruno', apellido: 'B.' },
};

describe('H20 - reclamo de un objeto encontrado', () => {
  it('envía un reclamo autenticado al propietario después de confirmarlo', async () => {
    getObjeto.mockResolvedValue(hallazgoAjeno);
    const conToken = renderizar(true);
    await screen.findByRole('heading', { name: 'Mochila encontrada', level: 1 });
    expect(screen.getByText(/avisamos a quien lo encontró/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Reclamar este objeto' }));
    expect(reclamarObjeto).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Sí, reclamar' }));

    expect(await screen.findByText(/Reclamo enviado\. Quien lo publicó fue avisado\. Para conversar, publica tu objeto como perdido/)).toBeTruthy();
    expect(screen.queryByText(/coordinar la entrega/)).toBeNull();
    expect(reclamarObjeto).toHaveBeenCalledWith(27);
    conToken.unmount();
  });

  it('cancelar la confirmación no envía el reclamo', async () => {
    getObjeto.mockResolvedValue(hallazgoAjeno);
    renderizar(true);
    await screen.findByRole('heading', { name: 'Mochila encontrada', level: 1 });
    fireEvent.click(screen.getByRole('button', { name: 'Reclamar este objeto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(reclamarObjeto).not.toHaveBeenCalled();
  });

  it('si el reclamo falla no hay éxito ficticio y se puede reintentar', async () => {
    getObjeto.mockResolvedValue(hallazgoAjeno);
    reclamarObjeto.mockRejectedValueOnce({ response: { status: 400, data: { mensaje: 'No puedes reclamar este objeto' } } });
    renderizar(true);
    await screen.findByRole('heading', { name: 'Mochila encontrada', level: 1 });

    fireEvent.click(screen.getByRole('button', { name: 'Reclamar este objeto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sí, reclamar' }));
    expect(await screen.findByText('No puedes reclamar este objeto')).toBeTruthy();
    expect(screen.queryByText(/Reclamo enviado/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Reclamar este objeto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sí, reclamar' }));
    expect(await screen.findByText(/Reclamo enviado/)).toBeTruthy();
  });

  it('sin sesión no permite reclamar y ofrece iniciar sesión', async () => {
    getObjeto.mockResolvedValue({ ...hallazgoAjeno, nombre: 'Mochila extraviada' });
    renderizar(false);
    await screen.findByRole('heading', { name: 'Mochila extraviada', level: 1 });
    expect(screen.queryByRole('button', { name: 'Reclamar este objeto' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Inicia sesión para reclamar este objeto' }).getAttribute('href')).toBe('/login');
    expect(reclamarObjeto).not.toHaveBeenCalled();
  });

  it('quien publicó el hallazgo no ve la opción de reclamarlo', async () => {
    getObjeto.mockResolvedValue({ ...hallazgoAjeno, publicadoPor: { id: 1, nombre: 'Amalia', apellido: 'A.' } });
    renderizar(true);
    await screen.findByRole('heading', { name: 'Mochila encontrada', level: 1 });
    expect(screen.queryByRole('button', { name: 'Reclamar este objeto' })).toBeNull();
  });

  it('H42: pide una respuesta antes de confirmar el reclamo en custodia', async () => {
    getObjeto.mockResolvedValue({ ...hallazgoAjeno, estado: 'EN_CUSTODIA' });
    renderizar(true);
    const reclamar = await screen.findByRole('button', { name: 'Reclamar este objeto' });
    expect(reclamar.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText(/Qué detalle del objeto/), {
      target: { value: 'Llavero azul por dentro' },
    });
    fireEvent.click(reclamar);
    expect(reclamarObjeto).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Sí, reclamar' }));
    await waitFor(() => expect(reclamarObjeto).toHaveBeenCalledWith(hallazgoAjeno.id, 'Llavero azul por dentro'));
  });

  it('H42/H44: con un reclamo aceptado muestra el estado y el QR de retiro en vez del formulario', async () => {
    getObjeto.mockResolvedValue({ ...hallazgoAjeno, estado: 'EN_CUSTODIA' });
    getMiReclamoCustodia.mockResolvedValue({ id: 3, objetoId: hallazgoAjeno.id, estado: 'ACEPTADO' });
    getQrRetiro.mockResolvedValue({ token: 'tok', expira: '2026-11-23T15:30:00' });
    renderizar(true);
    expect(await screen.findByRole('heading', { name: '¡Reclamo aceptado!' })).toBeTruthy();
    expect(await screen.findByRole('img', { name: `QR de retiro de ${hallazgoAjeno.nombre}` })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reclamar este objeto' })).toBeNull();
  });

  it('en custodia no pide coincidencias (la API respondería 404) ni muestra un error', async () => {
    getObjeto.mockResolvedValue({ ...hallazgoAjeno, estado: 'EN_CUSTODIA' });
    renderizar(true);
    await screen.findByRole('heading', { name: hallazgoAjeno.nombre, level: 1 });
    expect(screen.getByText('En custodia')).toBeTruthy();
    expect(screen.getByLabelText(/Qué detalle del objeto/)).toBeTruthy();
    expect(getCoincidencias).not.toHaveBeenCalled();
    expect(screen.queryByRole('heading', { name: 'Coincidencias sugeridas' })).toBeNull();
    expect(screen.queryByText(/No se pudieron cargar las coincidencias/)).toBeNull();
  });

  it('un objeto activo sigue pidiendo y mostrando sus coincidencias', async () => {
    getObjeto.mockResolvedValue(hallazgoAjeno);
    renderizar(true);
    expect(await screen.findByRole('heading', { name: 'Coincidencias sugeridas' })).toBeTruthy();
    await waitFor(() => expect(getCoincidencias).toHaveBeenCalledWith('15'));
    expect(screen.queryByText('En custodia')).toBeNull();
  });

  it('H42: tras enviar el reclamo en custodia queda «en revisión»', async () => {
    getObjeto.mockResolvedValue({ ...hallazgoAjeno, estado: 'EN_CUSTODIA' });
    reclamarObjeto.mockResolvedValue({ id: 4, estado: 'PENDIENTE', repetido: false });
    renderizar(true);
    fireEvent.change(await screen.findByLabelText(/Qué detalle del objeto/), { target: { value: 'Tiene mis iniciales' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reclamar este objeto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sí, reclamar' }));
    expect(await screen.findByRole('heading', { name: 'Reclamo en revisión' })).toBeTruthy();
  });
});

describe('Coincidencias por imagen: comparar fotos con IA', () => {
  it('quien publicó con foto compara y ve el resultado en cada coincidencia', async () => {
    getObjeto.mockResolvedValue({ ...objetoPerdido, fotos: [{ id: 1, url: '/uploads/a.png' }] });
    compararFotosCoincidencias.mockResolvedValue({
      resultados: [{ objetoId: 27, coincidenciaId: '15-27', parecido: 86, nivel: 'ALTO', motivo: 'Mismo llavero y color' }],
      sinFoto: 2,
    });
    renderizar(true);
    fireEvent.click(await screen.findByRole('button', { name: /Comparar fotos con IA/ }));

    expect(await screen.findByText('Mismo llavero y color')).toBeTruthy();
    expect(screen.getByText('Foto muy parecida')).toBeTruthy();
    expect(screen.getByText(/86%/)).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(/Se compararon 1 foto\. 2 sin foto/);
    expect(compararFotosCoincidencias).toHaveBeenCalledWith(15);
  });

  it('si la IA no está disponible muestra el error y deja reintentar', async () => {
    getObjeto.mockResolvedValue({ ...objetoPerdido, fotos: [{ id: 1, url: '/uploads/a.png' }] });
    compararFotosCoincidencias.mockRejectedValue({ response: { status: 503, data: { mensaje: 'La IA no está configurada' } } });
    renderizar(true);
    fireEvent.click(await screen.findByRole('button', { name: /Comparar fotos con IA/ }));
    expect((await screen.findByRole('alert')).textContent).toBeTruthy();
    expect(screen.getByRole('button', { name: /Comparar fotos con IA/ })).toBeTruthy();
  });

  it('sin foto propia o sin sesión no ofrece comparar', async () => {
    renderizar(true);
    await screen.findByRole('heading', { name: 'Mochila encontrada' });
    expect(screen.queryByRole('button', { name: /Comparar fotos/ })).toBeNull();
    cleanup();
    getObjeto.mockResolvedValue({ ...objetoPerdido, fotos: [{ id: 1, url: '/uploads/a.png' }] });
    renderizar(false);
    await screen.findByRole('heading', { name: 'Mochila encontrada' });
    expect(screen.queryByRole('button', { name: /Comparar fotos/ })).toBeNull();
  });
});

describe('Cerrar un objeto encontrado cuando vuelve a su dueño', () => {
  const hallazgoPropio = { ...objetoPerdido, tipo: 'ENCONTRADO', nombre: 'Llavero azul' };

  it('quien lo encontró lo marca como devuelto y desaparece la opción', async () => {
    getObjeto.mockResolvedValue(hallazgoPropio);
    marcarDevuelto.mockResolvedValue({ ...hallazgoPropio, estado: 'RECUPERADO' });
    renderizar(true);
    expect(await screen.findByText('Buscando a su dueño')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ya lo devolví' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Sí, ya lo devolví' }));
    expect(await screen.findByText('Devuelto · caso cerrado')).toBeTruthy();
    expect(screen.getByText(/ya volvió a su dueño/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ya lo devolví' })).toBeNull();
    expect(marcarDevuelto).toHaveBeenCalledWith(15);
  });

  it('un objeto devuelto no se puede reclamar', async () => {
    getObjeto.mockResolvedValue({ ...hallazgoPropio, estado: 'RECUPERADO', publicadoPor: { id: 9, nombre: 'Luis' } });
    renderizar(true);
    expect(await screen.findByText('Devuelto · caso cerrado')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Reclamar este objeto/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ya lo devolví' })).toBeNull();
  });

  it('un hallazgo ajeno y abierto se puede reclamar y dice que busca a su dueño', async () => {
    getObjeto.mockResolvedValue({ ...hallazgoPropio, publicadoPor: { id: 9, nombre: 'Luis' } });
    renderizar(true);
    expect(await screen.findByText('Buscando a su dueño')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Reclamar este objeto/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ya lo devolví' })).toBeNull();
  });
});
