// menu = kunci akses yang dicentang admin di form User. "admin" = khusus admin.
const menu = [
  {
    label: "Master",
    items: [
      { menu: "depot", to: "/master/depot", label: "Depot" },
      { menu: "admin", to: "/user", label: "User" },
      { menu: "cedex", to: "/master/cedex", label: "Cedex" },
      { menu: "isocode", to: "/master/isocode", label: "ISO Code" },
      { menu: "service", to: "/master/service", label: "Service" },
      {
        menu: "shippingline",
        to: "/master/shippingline",
        label: "Shipping Line",
      },
      { menu: "consignee", to: "/master/consignee", label: "Consignee" },
    ],
  },
  {
    label: "Transaction",
    items: [
      {
        menu: "storing-order",
        to: "/storing-order",
        label: "Storing Order / Container IN",
      },
      { menu: "survey", to: "/survey", label: "Survey Gate In" },
      { menu: "yard", to: "/yard", label: "Container Location" },
    ],
  },
  {
    label: "Report",
    items: [{ menu: "riwayat", to: "/riwayat", label: "Riwayat Container" }],
  },
];

export const canOpen = (user, name) =>
  user.role === "admin" || user.menus.includes(name);

export default menu;
