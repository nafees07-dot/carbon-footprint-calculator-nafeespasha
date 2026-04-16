const defaultSummary = {
  inputs: {
    fuel: 320,
    distance: 14000,
    electricity: 6200,
  },
  emissions: {
    fuel: 739.2,
    distance: 1680,
    electricity: 5084,
  },
  totalFootprint: 7503.2,
  highestSource: "electricity",
  highestValue: 5084,
  breakdown: {
    fuel: 1.56,
    distance: 68.29,
    electricity: 30.15,
  },
  history: [
    { year: new Date().getFullYear() - 3, total: 8853.78 },
    { year: new Date().getFullYear() - 2, total: 8103.46 },
    { year: new Date().getFullYear() - 1, total: 7203.07 },
    { year: new Date().getFullYear(), total: 7503.2 },
  ],
};

const summary = JSON.parse(sessionStorage.getItem("carbonSummary") || "null") || defaultSummary;

const sourceLabels = {
  fuel: "Fuel Consumption",
  distance: "Distance Traveled",
  electricity: "Electricity Usage",
};

const sourceAdvice = {
  fuel: {
    title: "Fuel consumption is the first place to tighten up.",
    intro:
      "Your fuel usage is creating the largest share of direct emissions. Improving how often and how efficiently you drive will create the strongest impact first.",
    steps: [
      "Cluster errands and commute trips into fewer, more efficient travel windows.",
      "Prioritize vehicle servicing, tire pressure checks, and smoother driving habits.",
      "Plan a shift toward lower-emission or shared mobility for high-frequency routes.",
    ],
  },
  distance: {
    title: "Travel distance is your biggest reduction opportunity.",
    intro:
      "The total distance you travel is the dominant emissions source. Reducing unnecessary kilometers creates the fastest cut in your annual footprint.",
    steps: [
      "Bundle meetings and errands so each trip covers more than one purpose.",
      "Swap a portion of solo journeys for public transport, rail, or carpooling.",
      "Use remote alternatives for lower-value trips when practical.",
    ],
  },
  electricity: {
    title: "Electricity usage needs the strongest efficiency move.",
    intro:
      "Power consumption is driving the highest emissions in your estimate. The best next step is reducing continuous appliance and cooling loads across the year.",
    steps: [
      "Audit air conditioning, water heating, and always-on devices for heavy draw.",
      "Shift to efficient lighting, timers, and high-star appliances where possible.",
      "Explore rooftop solar or a greener electricity mix for long-term footprint cuts.",
    ],
  },
};

function formatNumber(value, maximumFractionDigits = 0) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits }).format(value);
}

function buildBreakdown() {
  const emissionBreakdown = document.getElementById("emissionBreakdown");
  emissionBreakdown.innerHTML = "";

  Object.entries(summary.emissions).forEach(([key, value]) => {
    const chip = document.createElement("article");
    chip.className = "chip";
    chip.innerHTML = `
      <span>${sourceLabels[key]}</span>
      <strong>${formatNumber(value)} kg CO2e</strong>
      <span>${summary.breakdown[key].toFixed(1)}% of input mix</span>
    `;
    emissionBreakdown.appendChild(chip);
  });
}

function buildBarGraph() {
  const barGraph = document.getElementById("barGraph");
  barGraph.innerHTML = "";

  const highestTotal = Math.max(...summary.history.map((item) => item.total), 1);

  summary.history.forEach((item, index) => {
    const barCard = document.createElement("article");
    barCard.className = `bar-card ${item.year === new Date().getFullYear() ? "current" : ""}`;
    const height = `${Math.max(14, (item.total / highestTotal) * 100)}%`;

    barCard.innerHTML = `
      <div class="bar-value">${formatNumber(item.total)} kg</div>
      <div class="bar-track">
        <div class="bar-fill" style="--bar-height:${height}; --bar-delay:${index * 120}ms;"></div>
      </div>
      <div class="bar-year">${item.year}</div>
    `;
    barGraph.appendChild(barCard);
  });
}

function buildSuggestions() {
  const primarySuggestion = document.getElementById("primarySuggestion");
  const secondarySuggestions = document.getElementById("secondarySuggestions");
  const strongestSource = summary.highestSource;
  const strongestAdvice = sourceAdvice[strongestSource];
  const potentialReduction = summary.highestValue * 0.15;

  primarySuggestion.innerHTML = `
    <span class="page-tag">AI Suggestions</span>
    <h3>${strongestAdvice.title}</h3>
    <p style="margin-top: 16px;">${strongestAdvice.intro}</p>
    <div class="suggestion-badge" style="margin-top: 18px;">
      Highest source: <strong>${sourceLabels[strongestSource]}</strong>
    </div>
    <div class="suggestion-badge" style="margin-top: 12px;">
      Estimated 15% savings: <strong>${formatNumber(potentialReduction)} kg CO2e</strong>
    </div>
    <ul>
      ${strongestAdvice.steps.map((step) => `<li>${step}</li>`).join("")}
    </ul>
  `;

  secondarySuggestions.innerHTML = "";

  Object.entries(sourceLabels).forEach(([key, label]) => {
    const card = document.createElement("article");
    card.className = "suggestion-card glass-card";
    const isPrimary = key === strongestSource;
    const advisoryText = isPrimary
      ? "This is currently your largest emissions source and should be reduced first."
      : `This source contributes ${formatNumber(summary.emissions[key])} kg CO2e and remains a good secondary optimization target.`;

    card.innerHTML = `
      <span class="page-tag">${isPrimary ? "Priority action" : "Secondary action"}</span>
      <h4 style="margin-top: 16px;">${label}</h4>
      <p style="margin-top: 12px;">${advisoryText}</p>
      <div class="suggestion-badge" style="margin-top: 16px;">
        Annual estimate: <strong>${formatNumber(summary.emissions[key])} kg CO2e</strong>
      </div>
    `;
    secondarySuggestions.appendChild(card);
  });
}

function fillHeadline() {
  const opportunityValue = summary.highestValue * 0.15;
  document.getElementById("totalFootprintValue").textContent = `${formatNumber(summary.totalFootprint)} kg CO2e`;
  document.getElementById("topDriverValue").textContent = sourceLabels[summary.highestSource];
  document.getElementById("reductionOpportunity").textContent = `${formatNumber(opportunityValue)} kg CO2e`;
  document.getElementById("currentYearValue").textContent = new Date().getFullYear();

  document.getElementById("impactTotal").textContent = formatNumber(summary.totalFootprint);
  document.getElementById("impactSummary").textContent = `${sourceLabels[summary.highestSource]} is currently your biggest emissions driver, contributing ${formatNumber(summary.highestValue)} kg CO2e of the annual total.`;
}

function wireModal() {
  const impactOverlay = document.getElementById("impactOverlay");
  const closeModalBtn = document.getElementById("closeModalBtn");

  closeModalBtn.addEventListener("click", () => {
    impactOverlay.classList.remove("visible");
  });

  impactOverlay.addEventListener("click", (event) => {
    if (event.target === impactOverlay) {
      impactOverlay.classList.remove("visible");
    }
  });
}

fillHeadline();
buildBreakdown();
buildBarGraph();
buildSuggestions();
wireModal();
