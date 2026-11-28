document.addEventListener("DOMContentLoaded", () => {
  const container = document.querySelector(".lesejahr-archiv");
  const csvUrl =
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vTXx02YVtknMhVpTr2xZL6jVSdCZs4WN4xN98xmeG19i47mqGn3Qlt8vmqsJ_KG76_TNsO0yX0FBEck/pub?gid=158437862&single=true&output=csv";
  const abortedCsvUrl =
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vTXx02YVtknMhVpTr2xZL6jVSdCZs4WN4xN98xmeG19i47mqGn3Qlt8vmqsJ_KG76_TNsO0yX0FBEck/pub?gid=1684516782&single=true&output=csv";

  async function loadCSV(url) {
    const bustUrl = `${url}${url.includes("?") ? "&" : "?"}_t=${Date.now()}`;
    const response = await fetch(bustUrl, { cache: "no-store" });
    const text = await response.text();
    return parseCSV(text);
  }

  function splitCSVLine(line) {
    const result = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  }

  function parseCSV(text) {
    const lines = text.trim().split(/\r?\n/);
    const headers = splitCSVLine(lines.shift()).map(h => h.replace(/^"|"$/g, "").trim());
    return lines
      .filter(line => line.trim() !== "")
      .map(line => {
        const values = splitCSVLine(line).map(v => v.replace(/^"|"$/g, "").trim());
        const obj = {};
        headers.forEach((header, i) => {
          obj[header] = values[i] || "";
        });
        return obj;
      });
  }

  function normalizeTitle(title) {
    return (title || "").trim().toLowerCase();
  }

  function extractYear(row) {
    const dateStr = row['Datum "beendet"'] || row["Datum beendet"] || row.Zeitstempel || "";
    const match = dateStr.match(/\b(20\d{2})\b/);
    return match ? match[1] : "";
  }

  function buildAbortedSet(responsesData) {
    const abortedKeys = new Set();
    responsesData.forEach(row => {
      const fazit = (row.Fazit || "").trim().toLowerCase();
      if (fazit === "abgebrochen") {
        const title = normalizeTitle(row.Buch || row.Titel);
        const year = extractYear(row);
        if (title) {
          if (year) abortedKeys.add(`${year}::${title}`);
          abortedKeys.add(`*::${title}`);
        }
      }
    });
    return abortedKeys;
  }

  function isAbortedMonth(month) {
    return (month || "").trim().toLowerCase() === "abgebrochen";
  }

  function isAbortedBook(book, year, month, abortedKeys) {
    if (isAbortedMonth(month) || isAbortedMonth(book.Monat)) return true;

    const title = normalizeTitle(book.Buch || book.Titel);
    if (!title) return false;

    return abortedKeys.has(`${year}::${title}`) || abortedKeys.has(`*::${title}`);
  }

  function groupByYearMonth(data) {
    const grouped = {};
    data.forEach(item => {
      if (!item.Buch && !item.Cover) return;

      const year = (item.Jahr || "Unbekannt").trim();
      const month = (item.Monat || "Unbekannt").trim();
      if (!grouped[year]) grouped[year] = {};
      if (!grouped[year][month]) grouped[year][month] = [];
      grouped[year][month].push(item);
    });
    return grouped;
  }

  function createStarsDOM(sterne, coverWidthPx) {
    const container = document.createElement("div");
    container.style.display = "flex";
    container.style.justifyContent = "center";
    container.style.alignItems = "center";
    container.style.width = coverWidthPx + "px";
    container.style.gap = "2px";
    container.style.boxSizing = "border-box";

    const fullStars = Math.floor(sterne);
    const halfStar = sterne % 1 >= 0.5;
    const maxStars = 5;
    const starSizePx = Math.min(((coverWidthPx - (maxStars - 1) * 2) / maxStars) * 1.25, 20);

    for (let i = 0; i < fullStars; i++) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("width", starSizePx);
      svg.setAttribute("height", starSizePx);
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.innerHTML = `<polygon points="12,2 15,8.5 22,9.3 17,14.1 18.5,21 12,17.8 5.5,21 7,14.1 2,9.3 9,8.5" fill="gold"/>`;
      container.appendChild(svg);
    }

    if (halfStar) {
      const gradId = `half-grad-${Math.random().toString(36).substr(2, 9)}`;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("width", starSizePx);
      svg.setAttribute("height", starSizePx);
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.innerHTML = `
        <defs>
          <linearGradient id="${gradId}" x1="0" x2="1" y1="0" y2="0">
            <stop offset="50%" stop-color="gold"/>
            <stop offset="50%" stop-color="#555"/>
          </linearGradient>
        </defs>
        <polygon points="12,2 15,8.5 22,9.3 17,14.1 18.5,21 12,17.8 5.5,21 7,14.1 2,9.3 9,8.5" fill="url(#${gradId})"/>
      `;
      container.appendChild(svg);
    }

    return container;
  }

  function renderYears(groupedData, abortedKeys) {
    container.innerHTML = "";
    const years = Object.keys(groupedData).sort((a, b) => b - a);

    years.forEach(year => {
      const yearDiv = document.createElement("div");
      yearDiv.classList.add("lesejahr");

      const yearHeader = document.createElement("div");
      yearHeader.classList.add("jahr-header-container");

      const titleSpan = document.createElement("h2");
      titleSpan.textContent = year;
      yearHeader.appendChild(titleSpan);

      // Gesamtzahl minus abgebrochene Bücher sowie Sterne-Durchschnitt berechnen
      let rawTotal = 0;
      let abortedCount = 0;
      let totalStars = 0;
      let starCount = 0;
      const months = groupedData[year];

      for (const month in months) {
        months[month].forEach(book => {
          rawTotal++;
          if (isAbortedBook(book, year, month, abortedKeys)) {
            abortedCount++;
            return;
          }

          const sterne = parseFloat(book.Sterne?.replace(",", ".")) || 0;
          if (sterne > 0) {
            totalStars += sterne;
            starCount++;
          }
        });
      }

      const totalBooks = rawTotal - abortedCount;
      const avgStars = starCount > 0 ? (totalStars / starCount).toFixed(2).replace(".", ",") : "–";

      const statsDiv = document.createElement("div");
      statsDiv.classList.add("jahr-stats");
      statsDiv.innerHTML = `
        <span class="stat-badge">📚 ${totalBooks} ${totalBooks === 1 ? "Buch" : "Bücher"}</span>
        <span class="stat-badge">⭐ ${avgStars}</span>
      `;
      yearHeader.appendChild(statsDiv);
      yearDiv.appendChild(yearHeader);

      const monthCollapses = [];

      for (const month in months) {
        const monthBtn = document.createElement("button");
        monthBtn.classList.add("month-button");
        monthBtn.textContent = month;

        const collapseDiv = document.createElement("div");
        collapseDiv.classList.add("collapse");
        collapseDiv.style.display = "none";
        collapseDiv.style.flexWrap = "wrap";
        collapseDiv.style.gap = "10px";
        collapseDiv.style.marginTop = "5px";

        const booksToShow = isAbortedMonth(month)
          ? months[month]
          : months[month].filter(book => !isAbortedBook(book, year, month, abortedKeys));

        booksToShow.forEach(book => {
          const coverDiv = document.createElement("div");
          coverDiv.classList.add("cover-container");
          coverDiv.style.display = "flex";
          coverDiv.style.flexDirection = "column";
          coverDiv.style.alignItems = "center";
          coverDiv.style.gap = "2px";

          const img = document.createElement("img");
          img.src = book.Cover;
          img.alt = book.Buch;
          img.style.width = "77px";
          img.style.height = "125px";
          img.style.objectFit = "cover";
          img.style.borderRadius = "6px";
          coverDiv.appendChild(img);

          const sterne = parseFloat(book.Sterne?.replace(",", ".")) || 0;
          const starsContainer = createStarsDOM(sterne, 70);
          coverDiv.appendChild(starsContainer);

          collapseDiv.appendChild(coverDiv);
        });

        monthBtn.addEventListener("click", () => {
          monthCollapses.forEach(div => {
            if (div !== collapseDiv) {
              div.style.display = "none";
              const btn = div.previousElementSibling;
              if (btn) btn.classList.remove("active");
            }
          });

          if (collapseDiv.style.display === "flex") {
            collapseDiv.style.display = "none";
            monthBtn.classList.remove("active");
          } else {
            collapseDiv.style.display = "flex";
            monthBtn.classList.add("active");
          }
        });

        monthCollapses.push(collapseDiv);
        yearDiv.appendChild(monthBtn);
        yearDiv.appendChild(collapseDiv);
      }

      container.appendChild(yearDiv);
    });
  }

  async function init() {
    const [archiveData, responsesData] = await Promise.all([
      loadCSV(csvUrl),
      loadCSV(abortedCsvUrl)
    ]);
    const abortedKeys = buildAbortedSet(responsesData);
    const groupedData = groupByYearMonth(archiveData);
    renderYears(groupedData, abortedKeys);
  }

  init();
});
