import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  titulo: string;
  descricao?: string;
  onClose: () => void;
  children: ReactNode;
}

export default function Modal({ titulo, descricao, onClose, children }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-titulo"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button className="modal__close" onClick={onClose} aria-label="Fechar">
          <X size={18} />
        </button>
        <h2 id="modal-titulo" className="modal__title">{titulo}</h2>
        {descricao && <p className="modal__desc">{descricao}</p>}
        {children}
      </div>
    </div>
  );
}
