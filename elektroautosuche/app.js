const searchInput = document.getElementById("search");
const brandSelect = document.getElementById("brand");
const bodyTypeSelect = document.getElementById("bodyType");
const maxPriceInput = document.getElementById("maxPrice");
const minRangeInput = document.getElementById("minRange");
const maxPriceOut = document.getElementById("maxPriceOut");
const minRangeOut = document.getElementById("minRangeOut");
const sortSelect = document.getElementById("sort");
const onlyFundedInput = document.getElementById("onlyFunded");
const resetBtn = document.getElementById("reset");
const carGrid = document.getElementById("carGrid");
const resultCount = document.getElementById("resultCount");
const noResults = document.getElementById("noResults");
const standEl = document.getElementById("stand");
const refreshBtn = document.getElementById("refresh");

let activeCars = CARS;

function formatPrice(value) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0
  }).format(value);
}

function fillSelect(select, values) {
  for (const value of values) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.appendChild(option);
  }
}

function initFilters() {
  const brands = [...new Set(activeCars.map((car) => car.brand))].sort();
  const bodyTypes = [...new Set(activeCars.map((car) => car.bodyType))].sort();
  fillSelect(brandSelect, brands);
  fillSelect(bodyTypeSelect, bodyTypes);
  updateOutputs();
}

function updateOutputs() {
  maxPriceOut.textContent = formatPrice(Number(maxPriceInput.value));
  minRangeOut.textContent = `${minRangeInput.value} km`;
}

function getFilteredCars() {
  const query = searchInput.value.trim().toLowerCase();
  const brand = brandSelect.value;
  const bodyType = bodyTypeSelect.value;
  const maxPrice = Number(maxPriceInput.value);
  const minRange = Number(minRangeInput.value);
  const sort = sortSelect.value;
  const onlyFunded = onlyFundedInput.checked;

  const filtered = activeCars.filter((car) => {
    const matchesQuery =
      !query ||
      `${car.brand} ${car.model}`.toLowerCase().includes(query);
    const matchesBrand = !brand || car.brand === brand;
    const matchesBodyType = !bodyType || car.bodyType === bodyType;
    const matchesPrice = car.price <= maxPrice;
    const matchesRange = car.range >= minRange;
    const matchesFunded = !onlyFunded || car.foerderung;
    return matchesQuery && matchesBrand && matchesBodyType && matchesPrice && matchesRange && matchesFunded;
  });

  const sorters = {
    "name-asc": (a, b) => `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`, "de"),
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
    "range-desc": (a, b) => b.range - a.range
  };

  return filtered.sort(sorters[sort]);
}

function commonsMediaSearch(term) {
  return `https://commons.wikimedia.org/w/index.php?search=${encodeURIComponent(term)}&title=Special:MediaSearch&type=image`;
}

function commonsCategory(brand, model) {
  const name = encodeURIComponent(`${brand} ${model}`).replace(/%20/g, "_");
  return `https://commons.wikimedia.org/wiki/Category:${name}`;
}

function badgesHtml(car) {
  let html = `<span class="badge badge-bev">100 % elektrisch (BEV)</span>`;
  if (car.foerderung) {
    html += `<span class="badge badge-foerderung">Förderfähig</span>`;
  }
  if (car.aktion) {
    html += `<span class="badge badge-aktion">${car.aktion}</span>`;
  }
  return html;
}

function render() {
  const cars = getFilteredCars();
  carGrid.innerHTML = "";

  for (const car of cars) {
    const fullName = `${car.brand} ${car.model}`;
    const card = document.createElement("article");
    card.className = "car-card";
    card.innerHTML = `
      <span class="brand">${car.brand}</span>
      <h2><a href="${commonsCategory(car.brand, car.model)}" target="_blank" rel="noopener noreferrer" title="Fotos auf Wikimedia Commons">${car.model}</a></h2>
      <div class="badges">${badgesHtml(car)}</div>
      <span class="body-type">${car.bodyType}</span>
      <span class="price">${formatPrice(car.price)}</span>
      <p class="photos">
        <a href="${commonsMediaSearch(`${fullName} exterior`)}" target="_blank" rel="noopener noreferrer">Außenansichten</a>
        <a href="${commonsMediaSearch(`${fullName} interior`)}" target="_blank" rel="noopener noreferrer">Innenansichten</a>
      </p>
      <ul>
        <li><strong>${car.range} km</strong>Reichweite (WLTP)</li>
        <li><strong>${car.power} kW</strong>Leistung</li>
        <li><strong>${car.battery} kWh</strong>Batterie</li>
      </ul>
    `;
    carGrid.appendChild(card);
  }

  resultCount.textContent = `${cars.length} Fahrzeug${cars.length === 1 ? "" : "e"} gefunden`;
  noResults.hidden = cars.length > 0;
}

function resetFilters() {
  searchInput.value = "";
  brandSelect.value = "";
  bodyTypeSelect.value = "";
  maxPriceInput.value = maxPriceInput.max;
  minRangeInput.value = minRangeInput.min;
  sortSelect.value = "name-asc";
  onlyFundedInput.checked = false;
  updateOutputs();
  render();
}

searchInput.addEventListener("input", render);
brandSelect.addEventListener("change", render);
bodyTypeSelect.addEventListener("change", render);
maxPriceInput.addEventListener("input", () => { updateOutputs(); render(); });
minRangeInput.addEventListener("input", () => { updateOutputs(); render(); });
sortSelect.addEventListener("change", render);
onlyFundedInput.addEventListener("change", render);
resetBtn.addEventListener("click", resetFilters);

function setStand(text) {
  standEl.textContent = text;
}

function isValidFeed(data) {
  return data && Array.isArray(data.cars) && data.cars.length > 0 &&
    data.cars.every((c) => c && typeof c.brand === "string" && typeof c.model === "string" && Number.isFinite(c.price) && Number.isFinite(c.range));
}

async function loadCars() {
  setStand("Aktualisiere Daten …");
  try {
    const res = await fetch(`data.json?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const feed = await res.json();
    if (!isValidFeed(feed)) throw new Error("Feed ungueltig");
    activeCars = feed.cars;
    const when = feed.updatedAt ? new Date(feed.updatedAt).toLocaleString("de-DE") : "unbekannt";
    setStand(`Stand: ${when} · ${feed.cars.length} Fahrzeuge · ${feed.source || "Quelle unbekannt"}`);
  } catch {
    activeCars = CARS;
    setStand(`Offline-Modus: gebundelte Daten (${CARS.length} Fahrzeuge) – naechster Start aktualisiert erneut`);
  }
  initFilters();
  render();
}

refreshBtn.addEventListener("click", loadCars);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") loadCars();
});

loadCars();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}
