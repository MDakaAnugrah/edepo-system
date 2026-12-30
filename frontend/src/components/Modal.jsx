import { useEffect, useRef } from "react";

export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);

  useEffect(() => {
    ref.current.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto max-h-[90vh] w-[min(48rem,92vw)] rounded-lg bg-paper p-6 text-petrol backdrop:bg-petrol/60"
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <h2 className="font-display text-3xl font-bold">{title}</h2>
        <button
          type="button"
          onClick={() => ref.current.close()}
          className="btn"
        >
          Tutup
        </button>
      </div>
      {children}
    </dialog>
  );
}
