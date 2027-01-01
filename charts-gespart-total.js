document.addEventListener('DOMContentLoaded', () => {
  const csvUrl = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTXx02YVtknMhVpTr2xZL6jVSdCZs4WN4xN98xmeG19i47mqGn3Qlt8vmqsJ_KG76_TNsO0yX0FBEck/pub?gid=501012815&single=true&output=csv';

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

      // Spalte E (Index 4): Geld gespart
      const gespartIndex = 4;

      let summeGespart = 0;
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (!row[0]) continue;
        const rawValue = (row[gespartIndex] ?? '').replace(',', '.');
        summeGespart += parseFloat(rawValue) || 0;
      }

      const summeContainer = document.getElementById('gespart-summe');
      if (summeContainer) {
        summeContainer.textContent = Math.round(summeGespart) + ' €';
      }
    })
    .catch(err => console.error('Fehler beim Laden der CSV:', err));
});