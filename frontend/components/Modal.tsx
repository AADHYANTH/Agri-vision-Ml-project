interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  component?: JSX.Element;
}

export const Modal = ({ isOpen, onClose, component }: ModalProps) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-loam/50 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={onClose}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        role="presentation"
      >
        {component}
      </div>
    </div>
  );
};
