export const paymentLabels = {
  EFECTIVO: "Efectivo",
  TARJETA: "Tarjeta",
  YAPE: "Yape",
};
export function paymentLabel(method) {
  return paymentLabels[method] || "No especificado";
}
