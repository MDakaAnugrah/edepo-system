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
      { menu: "shippingline", to: "/master/shippingline", label: "Shipping Line" },
      { menu: "consignee", to: "/master/consignee", label: "Consignee" },
    ],
  },
  {
    label: "Transaction",
    items: [
      { menu: "payment-in", to: "/payment-in", label: "Administration and Payment IN" },
      { menu: "payment-out", to: "/payment-out", label: "Administration and Payment OUT" },
      { menu: "storing-order", to: "/storing-order", label: "Storing Order / Container IN" },
      { menu: "survey", to: "/survey", label: "Survey Gate In" },
      { menu: "delivery-order", to: "/delivery-order", label: "Delivery Order" },
      { menu: "release-order", to: "/release-order", label: "Release Order / Container OUT" },
      { menu: "survey-out", to: "/survey-out", label: "Survey Gate Out" },
      { menu: "eor", to: "/eor", label: "Estimate Of Repair" },
      { menu: "update-inout", to: "/update-inout", label: "Update In / Out" },
      { menu: "block", to: "/block", label: "Block / Unblock Container" },
      { menu: "yard", to: "/yard", label: "Container Location" },
    ],
  },
  {
    label: "Report",
    items: [
      { menu: "report-move-in", to: "/report/move-in", label: "Move In Report" },
      { menu: "report-move-out", to: "/report/move-out", label: "Move Out Report" },
      { menu: "report-duration", to: "/report/duration", label: "Duration Report" },
      { menu: "report-recap-stock", to: "/report/recap-stock", label: "Recap Stock Report" },
      { menu: "report-activity", to: "/report/activity", label: "Activity Report" },
      { menu: "report-billing", to: "/report/billing", label: "Billing Report" },
      { menu: "report-eor", to: "/report/eor", label: "E.O.R Report" },
      { menu: "report-edi-in", to: "/report/edi-in", label: "EDI In Report" },
      { menu: "report-edi-out", to: "/report/edi-out", label: "EDI Out Report" },
      { menu: "report-edi-log", to: "/report/edi-log", label: "EDI Log Report" },
      { menu: "riwayat", to: "/riwayat", label: "Riwayat Container" },
    ],
  },
];

export const canOpen = (user, name) => user.role === "admin" || user.menus.includes(name);

export default menu;
