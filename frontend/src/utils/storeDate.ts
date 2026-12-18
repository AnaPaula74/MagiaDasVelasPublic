const timeZone = "America/Sao_Paulo";
const calendar = new Intl.DateTimeFormat("pt-BR", { timeZone });
const timestamp = new Intl.DateTimeFormat("pt-BR", {
  timeZone,
  dateStyle: "short",
  timeStyle: "medium",
  hour12: false,
});

// Datas de vencimento e encomendas representam dias do calendário, sem hora.
export function calendarDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? [match[3], match[2], match[1]].join("/") : "—";
}

export function storeDate(value: string, withTime = false) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return calendarDate(value);
  const instant = new Date(value);
  if (Number.isNaN(instant.getTime())) return "—";
  return (withTime ? timestamp : calendar).format(instant);
}

export function storeToday(now = new Date()) {
  return calendar.format(now).split("/").reverse().join("-");
}
