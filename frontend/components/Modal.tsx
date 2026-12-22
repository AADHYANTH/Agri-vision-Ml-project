"use client";

import { useEffect, useRef, type RefObject } from "react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  component?: React.ReactElement;
  returnFocusRef: RefObject<HTMLElement | null>;
}

export const Modal = ({ isOpen, onClose, component, returnFocusRef }: ModalProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) {
      dialog.close();
      returnFocusRef.current?.focus();
    }
  }, [isOpen, returnFocusRef]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="result-card-title"
      className="m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-2xl bg-transparent p-0 backdrop:bg-loam/50 backdrop:backdrop-blur-sm"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {isOpen && component}
    </dialog>
  );
};
