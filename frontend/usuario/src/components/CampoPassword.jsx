import { useId, useState } from 'react';
import Icono from './Icono';

// Campo de contraseña con un botón (ojito) para verla u ocultarla. Empieza oculta.
// El botón va fuera de la etiqueta: así pulsar el texto «Contraseña» sigue llevando al campo.
export default function CampoPassword({ etiqueta, ayudaBoton = 'Mostrar contraseña', error = '', ...props }) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  return (
    <div className="campo">
      <label className="campo-label" htmlFor={id}>{etiqueta} *</label>
      <div className="campo-password">
        <input
          {...props}
          id={id}
          type={visible ? 'text' : 'password'}
          className={`input ${error ? 'input-error' : ''}`}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        <button
          type="button"
          className="campo-password-ver"
          onClick={() => setVisible((v) => !v)}
          aria-label={ayudaBoton}
          aria-pressed={visible}
          aria-controls={id}
          title={visible ? 'Ocultar' : 'Mostrar'}
        >
          <Icono nombre={visible ? 'ojoOff' : 'ojo'} tamano={20} />
        </button>
      </div>
      {error && <span className="campo-error" id={`${id}-error`}>{error}</span>}
    </div>
  );
}
