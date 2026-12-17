import { AlertIcon, CheckIcon, XIcon } from './Icons'

export default function Toasts({ toasts, onDismiss }) {
  return (
    <div className="toast-region" role="region" aria-label="Notificações">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast toast-${toast.type}`}
          role={toast.type === 'error' ? 'alert' : 'status'}
        >
          <span className="toast-icon">
            {toast.type === 'error' ? <AlertIcon size={18} /> : <CheckIcon size={18} />}
          </span>
          <p>{toast.message}</p>
          <button
            type="button"
            className="icon-button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Fechar notificação"
          >
            <XIcon size={16} />
          </button>
        </div>
      ))}
    </div>
  )
}
