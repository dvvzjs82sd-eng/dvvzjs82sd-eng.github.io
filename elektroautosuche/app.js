const searchInput = document.getElementById("search");
const brandSelect = document.getElementById("brand");
const bodyTypeSelect = document.getElementById("bodyType");
const maxPriceInput = document.getElementById("maxPrice");
const minRangeInput = document.getElementById("minRange");
const maxPriceOut = document.getElementById("maxPriceOut");
const minRangeOut = document.getElementById("minRangeOut");
const sortSelect = document.getElementById("sort");
const resetBtn = document.getElementById("reset");
const carGrid = document.getElementById("carGrid");
const resultCount = document.getElementById("resultCount");
const noResults = document.getElementById("noResults");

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
  const brands = [...new Set(CARS.map((car) => car.brand))].sort();
  const bodyTypes = [...new Set(CARS.map((car) => car.bodyType))].sort();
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

  const filtered = CARS.filter((car) => {
    const matchesQuery =
      !query ||
      `${car.brand} ${car.model}`.toLowerCase().includes(query);
    const matchesBrand = !brand || car.brand === brand;
    const matchesBodyType = !bodyType || car.bodyType === bodyType;
    const matchesPrice = car.price <= maxPrice;
    const matchesRange = car.range >= minRange;
    return matchesQuery && matchesBrand && matchesBodyType && matchesPrice && matchesRange;
  });

  const sorters = {
    "name-asc": (a, b) => `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`, "de"),
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
    "range-desc": (a, b) => b.range - a.range
  };

  return filtered.sort(sorters[sort]);
}

function render() {
  const cars = getFilteredCars();
  carGrid.innerHTML = "";

  for (const car of cars) {
    const card = document.createElement("article");
    card.className = "car-card";
    card.innerHTML = `
      <span class="brand">${car.brand}</span>
      <h2>${car.model}</h2>
      <span class="body-type">${car.bodyType}</span>
      <span class="price">${formatPrice(car.price)}</span>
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
  updateOutputs();
  render();
}

searchInput.addEventListener("input", render);
brandSelect.addEventListener("change", render);
bodyTypeSelect.addEventListener("change", render);
maxPriceInput.addEventListener("input", () => { updateOutputs(); render(); });
minRangeInput.addEventListener("input", () => { updateOutputs(); render(); });
sortSelect.addEventListener("change", render);
resetBtn.addEventListener("click", resetFilters);

initFilters();
render();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}
