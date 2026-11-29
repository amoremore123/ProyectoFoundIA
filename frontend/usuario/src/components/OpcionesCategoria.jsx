// Opciones de categoría para los filtros (Buscar e Inicio). Las desactivadas no se usan para publicar (M1/H26),
// pero siguen sirviendo para encontrar publicaciones antiguas: van al final, en un grupo aparte y con un texto que
// entiende cualquiera, en lugar de mezclarse con las activas.
export const TEXTO_YA_NO_SE_USA = ' (ya no se usa)';

export default function OpcionesCategoria({ categorias }) {
  const activas = categorias.filter((c) => c.estado !== false);
  const anteriores = categorias.filter((c) => c.estado === false);
  return (
    <>
      {activas.map((c) => (
        <option key={c.id} value={c.id}>{c.nombre}</option>
      ))}
      {anteriores.length > 0 && (
        <optgroup label="Categorías anteriores">
          {anteriores.map((c) => (
            <option key={c.id} value={c.id}>{c.nombre}{TEXTO_YA_NO_SE_USA}</option>
          ))}
        </optgroup>
      )}
    </>
  );
}
