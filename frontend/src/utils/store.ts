export const pickupAddress =
  "Av. Nilo Peçanha, 468, Alto da Boa Vista, Araruama – RJ, CEP 28970-000";
export const landmark =
  "Centro, em frente à Cardam, ao lado da floricultura Casa das Flores.";
export const whatsapp = (text = "") =>
  "https://wa.me/5522981542972" +
  (text ? "?text=" + encodeURIComponent(text) : "");
const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
export const money = (amount: number) => currency.format(Number(amount));

const statusLabels: Record<string, string> = {
  pending: "Pendente",
  approved: "Aprovado",
  confirmed: "Confirmado",
  paid: "Pago",
  preparing: "Em preparação",
  ready: "Pronto",
  out_for_delivery: "Saiu para entrega",
  cancelled: "Cancelado",
  shipped: "Enviado",
  delivered: "Entregue",
  rejected: "Recusado",
  refunded: "Reembolsado",
  in_process: "Em processamento",
  charged_back: "Estornado",
};
export function statusLabel(value: string) {
  return statusLabels[value] ?? "Consulte a loja";
}
