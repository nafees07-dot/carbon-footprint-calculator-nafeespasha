const EMISSION_FACTORS = {
  fuel: 2.31,
  distance: 0.12,
  electricity: 0.82,
};

const inputElements = {
  fuel: document.getElementById("fuelInput"),
  distance: document.getElementById("distanceInput"),
  electricity: document.getElementById("electricityInput"),
};

const liveFootprint = document.getElementById("liveFootprint");
const liveDominant = document.getElementById("liveDominant");
const liveBreakdown = document.getElementById("liveBreakdown");
const calculateBtn = document.getElementById("calculateBtn");

const chartContext = document.getElementById("consumptionChart");
const storedUser = JSON.parse(sessionStorage.getItem("carbonUser") || "{}");
const storedSummary = JSON.parse(sessionStorage.getItem("carbonSummary") || "null");

function formatNumber(value, maximumFractionDigits = 0) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits }).format(value);
}

function setProfile() {
  const displayName = storedUser.userId || "Carbon User";
  document.getElementById("profileName").textContent = displayName;
  document.getElementById("profileEmail").textContent = storedUser.email || "you@example.com";
  document.getElementById("profileId").textContent = storedUser.userId || "GreenCitizen-024";
  document.getElementById("profileYear").textContent = storedUser.memberSince || new Date().getFullYear();
  document.getElementById("profileStatus").textContent = storedUser.mode === "signup" ? "New account" : "Monitoring";
  document.getElementById("userAvatar").textContent = storedUser.initials || "CF";
}

function applyStoredInputs() {
  if (!storedSummary?.inputs) {
    return;
  }

  inputElements.fuel.value = storedSummary.inputs.fuel;
  inputElements.distance.value = storedSummary.inputs.distance;
  inputElements.electricity.value = storedSummary.inputs.electricity;
}

function getInputs() {
  return {
    fuel: Number(inputElements.fuel.value) || 0,
    distance: Number(inputElements.distance.value) || 0,
    electricity: Number(inputElements.electricity.value) || 0,
  };
}

function calculateSummary(inputs) {
  const emissions = {
    fuel: inputs.fuel * EMISSION_FACTORS.fuel,
    distance: inputs.distance * EMISSION_FACTORS.distance,
    electricity: inputs.electricity * EMISSION_FACTORS.electricity,
  };

  const totalFootprint = emissions.fuel + emissions.distance + emissions.electricity;
  const rawTotal = inputs.fuel + inputs.distance + inputs.electricity;

  const breakdown = {
    fuel: rawTotal ? (inputs.fuel / rawTotal) * 100 : 0,
    distance: rawTotal ? (inputs.distance / rawTotal) * 100 : 0,
    electricity: rawTotal ? (inputs.electricity / rawTotal) * 100 : 0,
  };

  const emissionEntries = Object.entries(emissions);
  const [highestSource, highestValue] = emissionEntries.reduce((max, current) => (current[1] > max[1] ? current : max), [
    "fuel",
    0,
  ]);

  const currentYear = new Date().getFullYear();
  const baseHistory = [
    { year: currentYear - 3, total: totalFootprint * 1.18 },
    { year: currentYear - 2, total: totalFootprint * 1.08 },
    { year: currentYear - 1, total: totalFootprint * 0.96 },
    { year: currentYear, total: totalFootprint },
  ];

  return {
    inputs,
    emissions,
    totalFootprint,
    highestSource,
    highestValue,
    breakdown,
    history: baseHistory.map((item) => ({
      year: item.year,
      total: Number(item.total.toFixed(2)),
    })),
  };
}

function labelForSource(sourceKey) {
  return {
    fuel: "Fuel Consumption",
    distance: "Distance Traveled",
    electricity: "Electricity Usage",
  }[sourceKey];
}

const chart = new Chart(chartContext, {
  type: "pie",
  data: {
    labels: ["Fuel", "Travel", "Electricity"],
    datasets: [
      {
        data: [33, 34, 33],
        backgroundColor: ["#62d2a2", "#f8fafc", "#334155"],
        borderColor: ["rgba(255,255,255,0.2)", "rgba(255,255,255,0.2)", "rgba(255,255,255,0.2)"],
        borderWidth: 2,
        hoverOffset: 12,
      },
    ],
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
        labels: {
          color: "#f8fafc",
          padding: 20,
          font: {
            family: "Outfit",
            size: 13,
          },
        },
      },
      tooltip: {
        callbacks: {
          label(context) {
            return `${context.label}: ${context.formattedValue}%`;
          },
        },
      },
    },
  },
});

function refreshDashboard() {
  const inputs = getInputs();
  const summary = calculateSummary(inputs);

  chart.data.datasets[0].data = [
    Number(summary.breakdown.fuel.toFixed(1)),
    Number(summary.breakdown.distance.toFixed(1)),
    Number(summary.breakdown.electricity.toFixed(1)),
  ];
  chart.update();

  liveFootprint.textContent = `${formatNumber(summary.totalFootprint)} kg CO2e`;
  liveDominant.textContent =
    summary.totalFootprint > 0 ? `${labelForSource(summary.highestSource)} (${formatNumber(summary.highestValue)} kg)` : "Awaiting inputs";
  liveBreakdown.textContent = `Fuel ${summary.breakdown.fuel.toFixed(0)}% · Travel ${summary.breakdown.distance.toFixed(0)}% · Power ${summary.breakdown.electricity.toFixed(0)}%`;

  sessionStorage.setItem("carbonSummary", JSON.stringify(summary));
  return summary;
}

Object.values(inputElements).forEach((input) => {
  input.addEventListener("input", refreshDashboard);
});

calculateBtn.addEventListener("click", () => {
  refreshDashboard();
  window.location.href = "results.html";
});

setProfile();
applyStoredInputs();
refreshDashboard();
