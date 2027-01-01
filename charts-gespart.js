Chart.register(ChartDataLabels);

const colorAusgeliehen = '#ff7256';

let chartGespart = null;
let activeIndexGespart = null;

document.addEventListener('DOMContentLoaded', () => {
  const csvUrl = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTXx02YVtknMhVpTr2xZL6jVSdCZs4WN4xN98xmeG19i47mqGn3Qlt8vmqsJ_KG76_TNsO0yX0FBEck/pub?gid=501012815&single=true&output=csv';
  const canvasId = 'gespartChart';

  if (!document.getElementById(canvasId)) {
    console.error(`Canvas-Element "${canvasId}" wurde im HTML nicht gefunden.`);
    return;
  }

  fetch(csvUrl)
    .then(response => {
      if (!response.ok) {
        throw new Error(`HTTP-Fehler ${response.status}`);
      }
      return response.text();
    })
    .then(csvText => {
      const rows = csvText
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .trim()
        .split('\n')
        .map(row =>
          row.split(',').map(cell => cell.trim().replace(/^"|"$/g, ''))
        );

      // Spalten A (0) und E (4) berücksichtigen
      const colMonat = 0;
      const colAusgeliehen = 4;

      const labels = [];
      const ausgeliehenData = [];

      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        const monat = row[colMonat] ?? '';
        if (!monat) continue;

        labels.push(monat);

        const ausgeliehenRaw = (row[colAusgeliehen] ?? '').replace(',', '.');
        ausgeliehenData.push(parseFloat(ausgeliehenRaw) || 0);
      }

      const maxValue = Math.max(125, ...ausgeliehenData);
      const yMax = Math.ceil(maxValue * 1.15);

      const optionsGespart = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: false,
        onHover: (event) => {
          if (!chartGespart) return;
          const xAxis = chartGespart.scales.x;
          const yAxis = chartGespart.scales.y;
          const x = event.offsetX;
          const y = event.offsetY;

          const index = Math.round(xAxis.getValueForPixel(x));
          if (
            index >= 0 && index < labels.length &&
            y > yAxis.bottom && y < yAxis.bottom + 30
          ) {
            activeIndexGespart = index;
          } else {
            const elements = chartGespart.getElementsAtEventForMode(
              event,
              'nearest',
              { intersect: true },
              false
            );
            activeIndexGespart = elements.length > 0 ? elements[0].index : null;
          }
          chartGespart.update('none');
        },
        plugins: {
          tooltip: { enabled: false },
          legend: { display: false },
          datalabels: {
            color: 'white',
            font: ctx => ({
              family: "'Dosis', sans-serif",
              weight: ctx.dataIndex === activeIndexGespart ? 'bold' : 'normal',
              size: 13
            }),
            anchor: 'end',
            align: 'top',
            formatter: value => value,
            display: ctx => activeIndexGespart === null || ctx.dataIndex === activeIndexGespart
          }
        },
        scales: {
          y: {
            display: false,
            min: 0,
            max: yMax,
            grid: { display: true },
            ticks: {
              display: true,
              font: { family: "'Dosis', sans-serif" }
            }
          },
          x: {
            ticks: {
              color: ctx => (ctx.index === activeIndexGespart ? colorAusgeliehen : 'white'),
              maxRotation: 0,
              minRotation: 0,
              font: ctx => ({
                family: "'Dosis', sans-serif",
                size: 16,
                weight: ctx.index === activeIndexGespart ? 'bold' : 'normal'
              })
            },
            grid: { display: false }
          }
        }
      };

      renderGespartChart(canvasId, labels, ausgeliehenData, optionsGespart);
    })
    .catch(err => console.error('Fehler beim Laden der CSV:', err));
});

function renderGespartChart(canvasId, labels, ausgeliehenData, options) {
  const canvas = document.getElementById(canvasId);
  const ctx = canvas.getContext('2d');

  if (chartGespart) {
    chartGespart.destroy();
  }

  chartGespart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Ausgeliehen',
          data: ausgeliehenData,
          backgroundColor: colorAusgeliehen,
          borderColor: colorAusgeliehen,
          borderWidth: 3,
          fill: false,
          tension: 0.4,
          pointRadius: ctx => (ctx.dataIndex === activeIndexGespart ? 8 : 5),
          pointHoverRadius: 10
        }
      ]
    },
    options: options,
    plugins: [ChartDataLabels]
  });
}