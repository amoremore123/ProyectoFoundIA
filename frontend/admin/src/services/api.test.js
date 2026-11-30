import { describe, expect, it } from 'vitest';
import { rutaSiguiente } from './api';

describe('rutaSiguiente (paginación detrás del proxy HTTPS)', () => {
  it('convierte el enlace http:// de Django en una ruta con su consulta', () => {
    expect(rutaSiguiente('http://192.168.1.10:8446/api/admin/publicaciones/?page=2')).toBe('/api/admin/publicaciones/?page=2');
  });

  it('conserva todos los parámetros de la consulta', () => {
    expect(rutaSiguiente('http://192.168.1.10:8446/api/admin/usuarios/?page=3&estado=ACTIVO')).toBe('/api/admin/usuarios/?page=3&estado=ACTIVO');
  });

  it('sin siguiente página devuelve null', () => {
    expect(rutaSiguiente(null)).toBeNull();
    expect(rutaSiguiente('')).toBeNull();
  });

  it('una ruta que ya es relativa se deja igual', () => {
    expect(rutaSiguiente('/api/admin/reportes/?page=2')).toBe('/api/admin/reportes/?page=2');
  });
});
