import { Camera, CloudUpload, Flame } from 'lucide-react'
import { useState } from 'react'
import { signInWithGoogle, skipLogin, useCloud } from '../lib/cloud'

/** Primera pantalla si no hay sesión: invita a iniciar sesión para respaldar los saltos. */
export function Welcome() {
  const { error } = useCloud()
  const [busy, setBusy] = useState(false)

  return (
    <main className="screen welcome">
      <div className="welcome-hero">
        <div className="logo-glow">
          <img src="/logo.png" alt="" width={104} height={104} />
        </div>
        <h1>JumpTrack</h1>
        <p className="muted">Cuenta tus saltos con la cámara y mantén tu racha.</p>
      </div>

      <section className="card welcome-features">
        <div className="welcome-feature">
          <span className="feature-icon lime">
            <Camera size={22} />
          </span>
          <div>
            <strong>Conteo automático</strong>
            <p className="muted small">La cámara cuenta cada salto, sin tocar la pantalla.</p>
          </div>
        </div>
        <div className="welcome-feature">
          <span className="feature-icon flame">
            <Flame size={22} />
          </span>
          <div>
            <strong>Rachas y metas</strong>
            <p className="muted small">Entrena cada día y mira cómo crece tu racha.</p>
          </div>
        </div>
        <div className="welcome-feature">
          <span className="feature-icon cyan">
            <CloudUpload size={22} />
          </span>
          <div>
            <strong>Respaldo en la nube</strong>
            <p className="muted small">Inicia sesión y no pierdas tus entrenamientos si cambias de celular.</p>
          </div>
        </div>
      </section>

      <div className="welcome-actions">
        <button
          className="btn btn-primary btn-lg"
          disabled={busy}
          onClick={() => {
            setBusy(true)
            void signInWithGoogle().finally(() => setBusy(false))
          }}
        >
          {busy ? 'Abriendo Google…' : 'Iniciar sesión con Google'}
        </button>
        <button className="btn btn-text" onClick={() => void skipLogin()}>
          Continuar sin cuenta
        </button>
        {error && <p className="error-text small center">{error}</p>}
      </div>
    </main>
  )
}
