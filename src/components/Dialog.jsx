import { useEffect, useRef } from 'react'
import { XIcon } from './Icons'

/**
 * Janela modal baseada no <dialog> nativo: o navegador cuida do foco preso dentro dela,
 * da tecla Esc e do fundo escurecido.
 */
export default function Dialog({ title, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current

    if (dialog && !dialog.open) dialog.showModal()

    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // O clique no fundo escurecido chega no próprio <dialog> (a caixa interna cobre o resto).
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
    >
      <div className="dialog-box">
        <header className="dialog-head">
          <h2 id="dialog-title">{title}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Fechar">
            <XIcon size={18} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
