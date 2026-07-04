const form = document.getElementById("preferencesForm");
const shortlistNode = document.getElementById("shortlist");
const alternativesNode = document.getElementById("alternatives");
const narrativeNode = document.getElementById("narrative");
const statusPill = document.getElementById("statusPill");
const matchCountNode = document.getElementById("matchCount");
const savedShortlistNode = document.getElementById("savedShortlist");
const comparisonTableNode = document.getElementById("comparisonTable");
const compareButton = document.getElementById("compareButton");
const budgetRange = document.getElementById("budgetLakh");
const budgetValue = document.getElementById("budgetValue");
const cardTemplate = document.getElementById("recommendationCardTemplate");

let currentCars = [];
let persistedShortlist = { shortlist: [], notes: [] };

budgetRange.addEventListener("input", () => {
  budgetValue.textContent = `Rs ${Number(budgetRange.value).toFixed(1)} lakh`;
});

function noteForCar(carId) {
  return persistedShortlist.notes.find((entry) => entry.carId === carId)?.note || "";
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  return response.json();
}

function createListBlock(title, items, kind) {
  if (!items.length) {
    return "";
  }

  return `
    <div class="${kind}">
      <h4>${title}</h4>
      <ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>
    </div>
  `;
}

function renderRecommendations(result) {
  currentCars = [...result.shortlist, ...result.alternatives];
  shortlistNode.innerHTML = "";
  alternativesNode.innerHTML = "";
  narrativeNode.textContent = result.narrative;
  statusPill.textContent = result.shortlist.length ? "Shortlist ready" : "No shortlist";
  matchCountNode.textContent = `${result.totalMatches} matches`;

  for (const car of result.shortlist) {
    const fragment = cardTemplate.content.cloneNode(true);
    const card = fragment.querySelector(".car-card");
    fragment.querySelector(".score-badge").textContent = `${car.fitScore} fit`;
    fragment.querySelector("h3").textContent = car.name;
    fragment.querySelector(".subhead").textContent = `${car.brand} • ${car.bodyStyle.toUpperCase()} • Rs ${car.priceLakh} lakh`;
    fragment.querySelector(".stats").innerHTML = `
      <span>${car.mileageKmpl} km/l</span>
      <span>${car.safetyRating}/5 safety</span>
      <span>${car.seating}-seater</span>
      <span>${car.transmission.join(" / ")}</span>
    `;
    fragment.querySelector(".review-summary").textContent = car.reviewSummary;
    fragment.querySelector(".reason-block").innerHTML = createListBlock("Why it fits", car.reasons, "reason-list");
    fragment.querySelector(".concern-block").innerHTML = createListBlock("Watchouts", car.concerns, "concern-list");
    const noteInput = fragment.querySelector(".note-input");
    noteInput.value = noteForCar(car.id);
    fragment.querySelector(".save-button").addEventListener("click", async () => {
      await api("/api/shortlist", {
        method: "POST",
        body: JSON.stringify({ carId: car.id, note: noteInput.value })
      });
      await loadShortlist();
    });
    shortlistNode.appendChild(fragment);
    card.dataset.id = car.id;
  }

  if (!result.alternatives.length) {
    alternativesNode.innerHTML = "";
    return;
  }

  alternativesNode.innerHTML = `
    <h3 class="alt-title">Also worth a look</h3>
    <div class="alt-list">
      ${result.alternatives
        .map(
          (car) => `
            <div class="alt-item">
              <strong>${car.name}</strong>
              <span>${car.fitScore} fit</span>
              <p>${car.reviewSummary}</p>
            </div>
          `
        )
        .join("")}
    </div>
  `;
}

async function loadShortlist() {
  persistedShortlist = await api("/api/shortlist");
  savedShortlistNode.innerHTML = "";

  if (!persistedShortlist.shortlist.length) {
    savedShortlistNode.innerHTML = `<p class="empty-state">No cars saved yet. Save 2-3 recommendations to compare them.</p>`;
    comparisonTableNode.innerHTML = "";
    return;
  }

  for (const carId of persistedShortlist.shortlist) {
    const car = currentCars.find((entry) => entry.id === carId);
    const item = document.createElement("div");
    item.className = "saved-item";
    item.innerHTML = `
      <div>
        <strong>${car ? car.name : carId}</strong>
        <p>${noteForCar(carId) || "No note added yet."}</p>
      </div>
      <button type="button" class="ghost-button">Remove</button>
    `;
    item.querySelector("button").addEventListener("click", async () => {
      await fetch(`/api/shortlist/${carId}`, { method: "DELETE" });
      await loadShortlist();
    });
    savedShortlistNode.appendChild(item);
  }
}

compareButton.addEventListener("click", async () => {
  if (!persistedShortlist.shortlist.length) {
    comparisonTableNode.innerHTML = `<p class="empty-state">Save cars first to unlock comparison.</p>`;
    return;
  }

  const result = await api("/api/compare", {
    method: "POST",
    body: JSON.stringify({ ids: persistedShortlist.shortlist.slice(0, 3) })
  });

  const rows = [
    ["Price (Rs lakh)", "priceLakh"],
    ["Mileage", "mileageKmpl"],
    ["Safety", "safetyRating"],
    ["Seats", "seating"],
    ["Boot (L)", "bootLitres"],
    ["Tech", "tech"],
    ["City comfort", "cityComfort"],
    ["Highway comfort", "highwayComfort"],
    ["Value", "value"],
    ["Reliability", "reliability"]
  ];

  comparisonTableNode.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Metric</th>
          ${result.cars.map((car) => `<th>${car.name}</th>`).join("")}
        </tr>
      </thead>
      <tbody>
        ${rows
          .map(
            ([label, key]) => `
              <tr>
                <td>${label}</td>
                ${result.cars.map((car) => `<td>${Array.isArray(car[key]) ? car[key].join(", ") : car[key]}</td>`).join("")}
              </tr>
            `
          )
          .join("")}
      </tbody>
    </table>
  `;
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  statusPill.textContent = "Scoring cars...";

  const formData = new FormData(form);
  const payload = Object.fromEntries(formData.entries());
  payload.mustHaveSafety = formData.get("mustHaveSafety") === "on";

  const result = await api("/api/recommend", {
    method: "POST",
    body: JSON.stringify(payload)
  });

  renderRecommendations(result);
  await loadShortlist();
});

loadShortlist();
