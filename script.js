// === Lista de cidades do Rio Grande do Sul ===
const cidades = [
  { nome: "Porto Alegre", lat: -30.03, lon: -51.23 },
  { nome: "Canoas", lat: -29.92, lon: -51.18 },
  { nome: "Sapucaia do Sul", lat: -29.83, lon: -51.15 },
  { nome: "Esteio", lat: -29.86, lon: -51.18 },
  { nome: "São Leopoldo", lat: -29.76, lon: -51.15 },
  { nome: "Campo Bom", lat: -29.67, lon: -51.05 },
  { nome: "Novo Hamburgo", lat: -29.68, lon: -51.13 },
  { nome: "Estância Velha", lat: -29.65, lon: -51.18 },
  { nome: "Sapiranga", lat: -29.63, lon: -51.00 }
];

const tableBody = document.getElementById('tableBody');
const loadBtn = document.getElementById('loadData');

let chartHoje = null;
let chartSemana = null;

loadBtn.addEventListener('click', async () => {
  tableBody.innerHTML = `
    <tr>
      <td colspan="4" class="py-4 text-gray-500 animate-pulse">
        ⏳ Carregando previsões...
      </td>
    </tr>`;

  const resultados = [];

  // === Dados base para os gráficos ===
  const baseCity = cidades[0]; // Porto Alegre
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${baseCity.lat}&longitude=${baseCity.lon}&current_weather=true&hourly=temperature_2m,precipitation_probability&daily=precipitation_probability_max&timezone=America/Sao_Paulo`;

  const resp = await fetch(url);
  const dataBase = await resp.json();

  // === GRÁFICO 1: Probabilidade de chuva hoje ===
  const horas = dataBase.hourly.time.slice(0, 24).map(t => new Date(t).getHours() + "h");
  const chuvaHoje = dataBase.hourly.precipitation_probability.slice(0, 24);

  // === GRÁFICO 2: Probabilidade média semanal ===
  const dias = dataBase.daily.time.map(t => {
    const d = new Date(t);
    return d.toLocaleDateString('pt-BR', { weekday: 'short' });
  });
  const chuvaSemana = dataBase.daily.precipitation_probability_max;

  // === Atualiza a tabela ===
  for (const cidade of cidades) {
    try {
      const urlCidade = `https://api.open-meteo.com/v1/forecast?latitude=${cidade.lat}&longitude=${cidade.lon}&current_weather=true&hourly=temperature_2m&timezone=America/Sao_Paulo`;
      const resp = await fetch(urlCidade);
      const data = await resp.json();

      const tempAtual = data.current_weather.temperature;
      const horaAtual = new Date(data.current_weather.time).toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit'
      });

      const agora = data.hourly.time.findIndex(t => t === data.current_weather.time);
      const proximasHoras = data.hourly.time.slice(agora + 1, agora + 7);
      const proximasTemp = data.hourly.temperature_2m.slice(agora + 1, agora + 7);

      const previsao = proximasHoras.map((t, i) => {
        const hora = new Date(t).getHours();
        return `${hora}h: ${proximasTemp[i]}°C`;
      }).join(" | ");

      resultados.push({
        nome: cidade.nome,
        temp: tempAtual,
        hora: horaAtual,
        previsao
      });

    } catch (error) {
      console.error(error);
      resultados.push({
        nome: cidade.nome,
        temp: 'Erro',
        hora: '-',
        previsao: 'Não disponível'
      });
    }
  }

  tableBody.innerHTML = resultados.map(c => `
    <tr class="hover:bg-gray-50 transition">
      <td class="py-3 px-4 font-medium text-gray-700">${c.nome}</td>
      <td class="py-3 px-4 text-gray-800">${c.temp}°C</td>
      <td class="py-3 px-4 text-gray-600">${c.hora}</td>
      <td class="py-3 px-4 text-gray-700">${c.previsao}</td>
    </tr>
  `).join('');

  // === GRÁFICO DE LINHA (Hoje) ===
  if (chartHoje) chartHoje.destroy();
  const ctxHoje = document.getElementById('chartHoje').getContext('2d');
  chartHoje = new Chart(ctxHoje, {
    type: 'line',
    data: {
      labels: horas,
      datasets: [{
        label: 'Probabilidade de Chuva (%) - Hoje',
        data: chuvaHoje,
        borderColor: 'rgb(37, 99, 235)',
        backgroundColor: 'rgba(37, 99, 235, 0.3)',
        tension: 0.4,
        fill: true
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: { beginAtZero: true, max: 100 }
      },
      plugins: {
        legend: { display: true, position: 'bottom' }
      }
    }
  });

  // === GRÁFICO DE BARRAS (Semana) ===
  if (chartSemana) chartSemana.destroy();
  const ctxSemana = document.getElementById('chartSemana').getContext('2d');
  chartSemana = new Chart(ctxSemana, {
    type: 'bar',
    data: {
      labels: dias,
      datasets: [{
        label: 'Probabilidade Média de Chuva (%) - Semana',
        data: chuvaSemana,
        backgroundColor: 'rgba(59, 130, 246, 0.6)',
        borderColor: 'rgb(37, 99, 235)',
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: { beginAtZero: true, max: 100 }
      },
      plugins: {
        legend: { display: true, position: 'bottom' }
      }
    }
  });
});
