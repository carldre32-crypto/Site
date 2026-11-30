// Tema de Natal: troque a data limite aqui (ano-mês-dia)
const NATAL = { limitePedidos: "2026-12-15", fimDoTema: "2026-12-25" };

(function () {
  // Data de hoje no fuso de Belém, no formato ano-mês-dia
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Belem", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  if (hoje > NATAL.fimDoTema) return; // o tema some sozinho depois do Natal

  const dias = Math.round((Date.parse(NATAL.limitePedidos) - Date.parse(hoje)) / 86400000);
  const [, mes, dia] = NATAL.limitePedidos.split("-");
  const data = `${dia}/${mes}`;
  let texto = `Faltam ${dias} dias para pedir (até ${data})`;
  if (dias === 1) texto = `Falta 1 dia para pedir (até ${data})`;
  if (dias === 0) texto = `Hoje (${data}) é o último dia para pedir`;
  if (dias < 0) texto = "Prazo de Natal encerrado: consulte pelo WhatsApp";
  document.querySelector("[data-natal-contagem]").textContent = texto;

  const neve = document.querySelector("[data-natal-neve]");
  for (let i = 0; i < 18; i++) {
    const floco = document.createElement("i");
    floco.style.cssText = `--x:${(i * 5.6 + (i % 3) * 1.3).toFixed(1)}%;--t:${3 + (i % 4)}px;--d:${6 + (i % 5)}s;--a:${((i * 7) % 18) / 3}s`;
    neve.appendChild(floco);
  }

  document.querySelectorAll("[data-natal]").forEach((el) => { el.hidden = false; });
})();
