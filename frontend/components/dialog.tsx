"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Si apre quando compare e chiama `onClose` anche con Esc. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog ref={dialog} className="finestra" onClose={onClose} aria-labelledby="titolo-finestra">
      <h2 id="titolo-finestra">{title}</h2>
      {children}
    </dialog>
  );
}
