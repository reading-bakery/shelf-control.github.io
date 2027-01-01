/**
 * @name challenge-seiten.js
 * @description Lese-Challenge Seiten - Rendert Kreis und Graph in die entsprechenden Container.
 * Struktur und Logik angelehnt an challenge-books.js, mit beibehaltenen Grün-Farben.
 */
(function() {
  'use strict';

  const CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTXx02YVtknMhVpTr2xZL6jVSdCZs4WN4xN98xmeG19i47mqGn3Qlt8vmqsJ_KG76_TNsO0yX0FBEck/pub?gid=62129941&single=true&output=csv";
  const GOAL = 22000;
  const TARGET_GRAPH_ID = 'pages-graph';
  const TARGET_CIRCLE_ID = 'pages-circle';

  async function loadDataAndRender() {
    try {
      if (typeof Papa === 'undefined') {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.3.0/papaparse.min.js';
        document.head.appendChild(script);
        await new Promise(resolve => script.onload = resolve);
      }

      const response = await fetch(CSV_URL);
      if (!response.ok) throw new Error("CSV konnte nicht geladen werden");
      const csvText = await response.text();

      const results = Papa.parse(csvText, { header: true, skipEmptyLines: true, dynamicTyping: true });
      if (!results.data || results.data.length === 0) throw new Error("Keine Daten in CSV");

      const current = results.data.reduce((sum, row) => {
        const keys = Object.keys(row);
        return sum + (parseInt(row[keys[1]], 10) || 0);
      }, 0);

      const today = new Date();
      const startOfYear = new Date(today.getFullYear(), 0, 1);
      const dayOfYear = Math.floor((today - startOfYear) / (1000 * 60 * 60 * 24)) + 1;

      const avgPerDay = current / dayOfYear;
      const predictedDay = Math.ceil(GOAL / avgPerDay);
      const finalProjection = Math.round(avgPerDay * 365);

      renderProgressCircle(current, GOAL, dayOfYear);
      renderLinearGraph(dayOfYear, current, GOAL, avgPerDay, predictedDay, finalProjection);

    } catch (error) {
      console.error("Fehler in challenge-seiten.js:", error);
    }
  }

  function renderProgressCircle(current, goal, dayOfYear) {
    const container = document.getElementById(TARGET_CIRCLE_ID);
    if (!container) return;
    container.innerHTML = "";

    const percent = ((current / goal) * 100).toFixed(1);
    const targetAtThisTime = Math.round(goal * (dayOfYear / 365));
    const delta = current - targetAtThisTime;

    const deltaText = delta === 0 ? "Genau im Plan!" : delta > 0 ? `+${delta} Vorsprung` : `-${Math.abs(delta)} Rückstand`;
    const deltaColor = delta === 0 ? "white" : delta > 0 ? "#13c913" : "#FF4500";

    const size = 220, strokeWidth = 30, radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - Math.min(percent, 100) / 100);
    const svgns = "http://www.w3.org/2000/svg";

    const svg = document.createElementNS(svgns, "svg");
    svg.setAttribute("width", size); svg.setAttribute("height", size);
    svg.style.transform = "rotate(-90deg)";

    const defs = document.createElementNS(svgns, "defs");
    const gradient = document.createElementNS(svgns, "linearGradient");
    gradient.setAttribute("id", "greenGradient");
    const stop1 = document.createElementNS(svgns, "stop"); stop1.setAttribute("offset", "0%"); stop1.setAttribute("stop-color", "#025a2aff");
    const stop2 = document.createElementNS(svgns, "stop"); stop2.setAttribute("offset", "100%"); stop2.setAttribute("stop-color", "#4bd886");
    gradient.append(stop1, stop2); defs.appendChild(gradient); svg.appendChild(defs);

    const bgCircle = document.createElementNS(svgns, "circle");
    bgCircle.setAttribute("cx", size / 2); bgCircle.setAttribute("cy", size / 2); bgCircle.setAttribute("r", radius);
    bgCircle.setAttribute("stroke", "#353434"); bgCircle.setAttribute("stroke-width", strokeWidth); bgCircle.setAttribute("fill", "none");
    svg.appendChild(bgCircle);

    const progressCircle = document.createElementNS(svgns, "circle");
    progressCircle.setAttribute("cx", size / 2); progressCircle.setAttribute("cy", size / 2); progressCircle.setAttribute("r", radius);
    progressCircle.setAttribute("stroke", "url(#greenGradient)"); progressCircle.setAttribute("stroke-width", strokeWidth);
    progressCircle.setAttribute("fill", "none"); progressCircle.setAttribute("stroke-dasharray", circumference);
    progressCircle.setAttribute("stroke-dashoffset", offset); progressCircle.setAttribute("stroke-linecap", "round");
    svg.appendChild(progressCircle);

    const textGroup = document.createElementNS(svgns, "g");
    textGroup.setAttribute("transform", `translate(${size / 2}, ${size / 2}) rotate(90)`);

    // --- TEXT-BLOCK MIT KOMPAKTEN ABSTÄNDEN ---

    // Obere Zeile: Stand
    const t1 = document.createElementNS(svgns, "text");
    t1.setAttribute("text-anchor", "middle"); t1.setAttribute("y", "-18");
    t1.setAttribute("font-size", "18"); t1.setAttribute("fill", "white"); t1.setAttribute("font-family", "Dosis, sans-serif");
    t1.textContent = `${current.toLocaleString('de-DE')} von ${goal.toLocaleString('de-DE')}`;

    // Mittlere Zeile: Label
    const tLabel = document.createElementNS(svgns, "text");
    tLabel.setAttribute("text-anchor", "middle"); tLabel.setAttribute("y", "2");
    tLabel.setAttribute("font-size", "12"); tLabel.setAttribute("fill", "white"); tLabel.setAttribute("font-family", "Dosis, sans-serif");
    tLabel.textContent = "Seiten gelesen.";

    // Untere Zeile 1: Prozent
    const tPercent = document.createElementNS(svgns, "text");
    tPercent.setAttribute("text-anchor", "middle"); tPercent.setAttribute("y", "25");
    tPercent.setAttribute("font-size", "22"); tPercent.setAttribute("fill", "white"); tPercent.setAttribute("font-family", "Dosis, sans-serif");
    tPercent.textContent = `${percent}%`;

    // Untere Zeile 2: Delta
    const tDelta = document.createElementNS(svgns, "text");
    tDelta.setAttribute("text-anchor", "middle"); tDelta.setAttribute("y", "42");
    tDelta.setAttribute("font-size", "14"); tDelta.setAttribute("fill", deltaColor); tDelta.setAttribute("font-family", "Dosis, sans-serif");
    tDelta.textContent = deltaText;

    textGroup.append(t1, tLabel, tPercent, tDelta); svg.appendChild(textGroup);
    container.appendChild(svg);
  }

  function renderLinearGraph(dayOfYear, current, goal, avgPerDay, predictedDay, finalProjection) {
    const container = document.getElementById(TARGET_GRAPH_ID);
    if (!container) return;
    container.innerHTML = "";

    const width = 350, height = 220, padding = 30, axisYOffset = 50, svgns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgns, "svg");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

    const maxY = Math.max(goal, finalProjection, 1);
    const xScale = (width - 2 * padding) / 365;
    const yScale = (height - padding - axisYOffset) / maxY;

    const lastX = padding + dayOfYear * xScale;
    const lastY = height - axisYOffset - current * yScale;

    const xAxisLabel = document.createElementNS(svgns, "text");
    xAxisLabel.setAttribute("x", width - padding); xAxisLabel.setAttribute("y", height - axisYOffset + 20);
    xAxisLabel.setAttribute("fill", "white"); xAxisLabel.setAttribute("font-size", "18"); xAxisLabel.setAttribute("font-family", "Dosis");
    xAxisLabel.setAttribute("text-anchor", "end"); xAxisLabel.textContent = "Seiten";
    svg.appendChild(xAxisLabel);

    const lineGen = (x1, y1, x2, y2) => {
      const el = document.createElementNS(svgns, "line");
      el.setAttribute("x1", x1); el.setAttribute("y1", y1); el.setAttribute("x2", x2); el.setAttribute("y2", y2);
      el.setAttribute("stroke", "white"); return el;
    };
    svg.append(lineGen(padding, height - axisYOffset, width - padding, height - axisYOffset), lineGen(padding, padding, padding, height - axisYOffset));

    const fillPoints = [`${padding},${height - axisYOffset}`];
    for (let i = 0; i <= dayOfYear; i++) fillPoints.push(`${padding + i * xScale},${height - axisYOffset - avgPerDay * i * yScale}`);
    fillPoints.push(`${lastX},${height - axisYOffset}`);
    const fillPoly = document.createElementNS(svgns, "polygon");
    fillPoly.setAttribute("points", fillPoints.join(" ")); fillPoly.setAttribute("fill", "rgba(2,90,42,0.2)");
    svg.appendChild(fillPoly);

    const goalDayX = padding + Math.min(predictedDay, 365) * xScale, goalY = height - axisYOffset - goal * yScale;
    const predFill = document.createElementNS(svgns, "polygon");
    predFill.setAttribute("points", [`${lastX},${height - axisYOffset}`, `${lastX},${lastY}`, `${goalDayX},${goalY}`, `${goalDayX},${height - axisYOffset}`].join(" "));
    predFill.setAttribute("fill", "rgba(75,216,134,0.2)");
    svg.appendChild(predFill);

    if (finalProjection > goal) {
      const endYearX = padding + 365 * xScale, endYearY = height - axisYOffset - finalProjection * yScale;
      const surplusFill = document.createElementNS(svgns, "polygon");
      surplusFill.setAttribute("points", [`${goalDayX},${height - axisYOffset}`, `${goalDayX},${goalY}`, `${endYearX},${endYearY}`, `${endYearX},${height - axisYOffset}`].join(" "));
      surplusFill.setAttribute("fill", "rgba(255, 215, 0, 0.25)");
      svg.appendChild(surplusFill);

      const pValueText = document.createElementNS(svgns, "text");
      pValueText.setAttribute("x", endYearX); pValueText.setAttribute("y", endYearY - 10);
      pValueText.setAttribute("fill", "#FFD700"); pValueText.setAttribute("font-size", "20");
      pValueText.setAttribute("font-weight", "bold"); pValueText.setAttribute("font-family", "Dosis");
      pValueText.setAttribute("text-anchor", "end"); pValueText.textContent = finalProjection.toLocaleString('de-DE');
      svg.appendChild(pValueText);

      const dotLine = document.createElementNS(svgns, "line");
      dotLine.setAttribute("x1", goalDayX); dotLine.setAttribute("y1", goalY);
      dotLine.setAttribute("x2", endYearX); dotLine.setAttribute("y2", endYearY);
      dotLine.setAttribute("stroke", "#FFD700"); dotLine.setAttribute("stroke-width", "2");
      dotLine.setAttribute("stroke-dasharray", "2,4"); svg.appendChild(dotLine);
    }

    const currentValText = document.createElementNS(svgns, "text");
    currentValText.setAttribute("x", lastX); currentValText.setAttribute("y", lastY - 10);
    currentValText.setAttribute("fill", "#4bd886"); currentValText.setAttribute("font-size", "20");
    currentValText.setAttribute("font-weight", "bold"); currentValText.setAttribute("font-family", "Dosis");
    currentValText.setAttribute("text-anchor", "middle"); currentValText.textContent = current.toLocaleString('de-DE');
    svg.appendChild(currentValText);

    const linePoints = [];
    for (let i = 0; i <= dayOfYear; i++) linePoints.push(`${padding + i * xScale},${height - axisYOffset - avgPerDay * i * yScale}`);
    const poly = document.createElementNS(svgns, "polyline");
    poly.setAttribute("points", linePoints.join(" ")); poly.setAttribute("fill", "none");
    poly.setAttribute("stroke", "#025a2aff"); poly.setAttribute("stroke-width", "3");
    svg.appendChild(poly);

    const pLine = document.createElementNS(svgns, "line");
    pLine.setAttribute("x1", lastX); pLine.setAttribute("y1", lastY);
    pLine.setAttribute("x2", goalDayX); pLine.setAttribute("y2", goalY);
    pLine.setAttribute("stroke", "#4bd886"); pLine.setAttribute("stroke-width", "2"); pLine.setAttribute("stroke-dasharray", "5,5");
    svg.appendChild(pLine);

    if (predictedDay <= 365) {
      const trophy = document.createElementNS(svgns, "text");
      trophy.setAttribute("x", goalDayX); trophy.setAttribute("y", goalY + 7);
      trophy.setAttribute("font-size", "20"); trophy.setAttribute("text-anchor", "middle");
      trophy.textContent = "🏆"; svg.appendChild(trophy);

      const monthNames = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
      const label = document.createElementNS(svgns, "text");
      label.setAttribute("x", goalDayX + 3); label.setAttribute("y", goalY + 25);
      label.setAttribute("fill", "orange"); label.setAttribute("font-size", "15");
      label.setAttribute("font-weight", "bold"); label.setAttribute("font-family", "Dosis");
      label.textContent = monthNames[Math.min(11, Math.floor(predictedDay / 30.5))];
      svg.appendChild(label);
    }

    container.appendChild(svg);
  }

  loadDataAndRender();
})();
