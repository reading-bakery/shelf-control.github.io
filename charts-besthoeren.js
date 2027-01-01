function parseDate2027(rawDatum) {
  if (!rawDatum) return null;
  const str = String(rawDatum).trim();

  let year, month, day;

  // Format: TT.MM.JJJJ (ggf. mit Uhrzeit)
  const deMatch = str.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (deMatch) {
    day = Number(deMatch[1]);
    month = Number(deMatch[2]);
    year = Number(deMatch[3]);
  } else {
    // Format: JJJJ-MM-TT
    const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (!isoMatch) return null;
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  }

  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  const start = new Date(2027, 0, 1);
  const end = new Date(2027, 11, 31);
  if (date < start || date > end) return null;

  const pad = n => String(n).padStart(2, '0');
  return {
    key: `${year}-${pad(month)}-${pad(day)}`,
    display: `${pad(day)}.${pad(month)}.${year}`
  };
}

async function loadBesthoeren() {
  const url = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTXx02YVtknMhVpTr2xZL6jVSdCZs4WN4xN98xmeG19i47mqGn3Qlt8vmqsJ_KG76_TNsO0yX0FBEck/pub?gid=1783910348&single=true&output=csv';

  try {
    const response = await fetch(url);
    const csvText = await response.text();

    const parsed = Papa.parse(csvText, {
      skipEmptyLines: true
    });

    const data = parsed.data;
    const minutenProTag = {};
    const datumAnzeige = {};

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const parsedDate = parseDate2027(row[5]);
      if (!parsedDate) continue;

      const minuten = parseInt(row[3], 10) || 0; // Spalte D = Minuten (Index 3)

      if (!minutenProTag[parsedDate.key]) {
        minutenProTag[parsedDate.key] = 0;
        datumAnzeige[parsedDate.key] = parsedDate.display;
      }

      minutenProTag[parsedDate.key] += minuten;
    }

    let besterTagKey = '';
    let maxMinuten = 0;

    for (const key in minutenProTag) {
      if (minutenProTag[key] > maxMinuten) {
        maxMinuten = minutenProTag[key];
        besterTagKey = key;
      }
    }

    const target = document.getElementById('besthoeren-summe');
    if (target) {
      if (!besterTagKey) {
        target.textContent = 'Keine Daten für 2027';
      } else {
        target.textContent = `${datumAnzeige[besterTagKey]} ${maxMinuten} Min.`;
      }
    } else {
      console.warn('Element mit ID "besthoeren-summe" nicht gefunden.');
    }

  } catch (error) {
    console.error('Fehler beim Laden oder Verarbeiten der Daten:', error);
    const target = document.getElementById('besthoeren-summe');
    if (target) target.textContent = 'Fehler';
  }
}

window.addEventListener('load', loadBesthoeren);