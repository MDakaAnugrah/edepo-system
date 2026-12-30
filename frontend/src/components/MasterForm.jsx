import FieldsForm from "./FieldsForm.jsx";
import Modal from "./Modal.jsx";

// row kosong = tambah, row terisi = ubah
export default function MasterForm({ type, master, row, onClose, onSaved }) {
  const fields = master.fields.map((field) => ({ ...field, disabled: Boolean(row) && field.name === master.key }));

  return (
    <Modal title={`${row ? "Ubah" : "Tambah"} ${master.title}`} onClose={onClose}>
      <FieldsForm
        fields={fields}
        initial={row}
        path={row ? `/masters/${type}/${row[master.key]}` : `/masters/${type}`}
        method={row ? "PUT" : "POST"}
        onSaved={onSaved}
      />
    </Modal>
  );
}
