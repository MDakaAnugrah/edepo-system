// Satu entri = satu menu Master. Tabel, form, dan validasinya dibuat dari sini.
const code = { name: "code", label: "Kode", required: true, maxLength: 10 };
const email = { name: "email", label: "Email", type: "email", maxLength: 150 };

const masters = {
  depot: {
    title: "Depot",
    table: "yards",
    fields: [
      code,
      { name: "name", label: "Nama", required: true, maxLength: 100 },
      { name: "city", label: "Kota", required: true, maxLength: 100 },
      { name: "address", label: "Alamat", maxLength: 255 },
      { name: "pic", label: "PIC", maxLength: 100 },
      email,
    ],
  },
  cedex: {
    title: "Cedex",
    table: "repair_codes",
    fields: [
      {
        name: "category",
        label: "Kelompok",
        required: true,
        options: {
          component: "Komponen",
          damage: "Kerusakan",
          repair: "Perbaikan",
        },
      },
      { ...code, maxLength: 5 },
      {
        name: "description",
        label: "Keterangan",
        required: true,
        maxLength: 100,
      },
    ],
  },
  isocode: {
    title: "ISO Code",
    table: "container_types",
    key: "iso_code",
    fields: [
      { name: "iso_code", label: "ISO code", required: true, maxLength: 4 },
      { name: "label", label: "Tipe", required: true, maxLength: 50 },
      {
        name: "length_ft",
        label: "Panjang (kaki)",
        required: true,
        options: { 20: "20", 40: "40", 45: "45" },
      },
    ],
  },
  service: {
    title: "Service",
    table: "services",
    fields: [
      code,
      { name: "name", label: "Nama", required: true, maxLength: 100 },
      {
        name: "category",
        label: "Kelompok",
        required: true,
        options: {
          handling: "Handling",
          cleaning: "Pencucian",
          storage: "Penumpukan",
          admin: "Administrasi",
        },
      },
      { name: "price", label: "Harga (Rp)", type: "number", required: true },
    ],
  },
  shippingline: {
    title: "Shipping Line",
    table: "shipping_lines",
    fields: [
      code,
      { name: "name", label: "Nama", required: true, maxLength: 100 },
      email,
      {
        name: "free_days",
        label: "Bebas biaya (hari)",
        type: "number",
        required: true,
      },
    ],
  },
  consignee: {
    title: "Consignee",
    table: "consignees",
    fields: [
      { name: "name", label: "Nama", required: true, maxLength: 150 },
      { name: "address", label: "Alamat", maxLength: 255 },
      { name: "phone", label: "Telepon", maxLength: 30 },
      email,
    ],
  },
};

export default masters;
