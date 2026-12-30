import Swal from "sweetalert2";

const swal = Swal.mixin({
  buttonsStyling: false,
  customClass: {
    popup: "swal-popup",
    actions: "swal-actions",
    confirmButton: "btn-primary",
    cancelButton: "btn",
  },
});

// Kalau ada Modal yang terbuka, tampilkan di dalamnya supaya tidak tertutup
const findTarget = () => document.querySelector("dialog[open]") ?? "body";

export function showSuccess(text) {
  swal.fire({
    icon: "success",
    title: "Berhasil",
    text,
    timer: 1800,
    timerProgressBar: true,
    showConfirmButton: false,
  });
}

export function showError(text) {
  swal.fire({
    icon: "error",
    title: "Gagal",
    text,
    target: findTarget(),
    confirmButtonText: "Mengerti",
  });
}

// Tanya dulu, jalankan run(), lalu hasilnya dikembalikan.
// Selama run() berjalan tombolnya menjadi loading. Kalau gagal, pesannya muncul di popup yang sama.
export async function confirmAction({ title, text, confirmText, run }) {
  const { isConfirmed, value } = await swal.fire({
    icon: "question",
    title,
    text,
    target: findTarget(),
    showCancelButton: true,
    reverseButtons: true,
    confirmButtonText: confirmText,
    cancelButtonText: "Batal",
    showLoaderOnConfirm: true,
    allowOutsideClick: () => !Swal.isLoading(),
    preConfirm: async () => {
      try {
        return (await run()) ?? true;
      } catch (err) {
        Swal.showValidationMessage(err.message);
      }
    },
  });
  return isConfirmed ? value : null;
}
