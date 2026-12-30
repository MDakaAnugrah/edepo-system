export default function Pagination({ page, pages, total, onChange }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-4">
      <button type="button" disabled={page === 1} onClick={() => onChange(page - 1)} className="btn">Sebelumnya</button>
      <span>Halaman {page} dari {pages}, total {total}</span>
      <button type="button" disabled={page >= pages} onClick={() => onChange(page + 1)} className="btn">Berikutnya</button>
    </div>
  );
}
