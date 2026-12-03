import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const feedPath = join(root, "elektroautosuche", "data.json");
const sources = JSON.parse(readFileSync(join(root, "scripts", "sources.json"), "utf8")).sources;

function loadBaseline() {
  const src = readFileSync(join(root, "elektroautosuche", "data.js"), "utf8").replace("const CARS", "globalThis.CARS");
  eval(src);
  return globalThis.CARS;
}

function extractJsonLdVehicles(html) {
  const vehicles = [];
  const blocks = html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const block of blocks) {
    const json = block.replace(/<\/?script[^>]*>/gi, "");
    try {
      const data = JSON.parse(json);
      const items = Array.isArray(data) ? data : [data];
      for (const item of items) {
        const t = item["@type"];
        if (t === "Vehicle" || (Array.isArray(t) && t.includes("Vehicle")) || item.brand || item.name) {
          vehicles.push(item);
        }
      }
    } catch {
      // Block nicht parsebar, ueberspringen
    }
  }
  return vehicles;
}

function toCar(v) {
  const name = typeof v.name === "string" ? v.name : "";
  const brand = typeof v.brand === "object" ? v.brand.name : v.brand;
  if (!brand || !name) return null;
  const model = name.replace(new RegExp(`^${brand}\\s*`, "i"), "").trim() || name;
  return {
    brand: String(brand),
    model: String(model),
    bodyType: typeof v.bodyType === "string" ? v.bodyType : "SUV",
    price: Number(v.price) || null,
    range: Number(v.vehicleRange) || null,
    power: Number(v.power) || null,
    battery: Number(v.batteryCapacity) || null,
    bev: true,
    foerderung: false,
    aktion: null
  };
}

async function fetchSource(source) {
  const res = await fetch(source.url, { headers: { "user-agent": "Elektroautosuche-Database-Updater/1.0" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return extractJsonLdVehicles(await res.text());
}

const baseline = loadBaseline();
const merged = new Map(baseline.map((c) => [`${c.brand} ${c.model}`.toLowerCase(), c]));
let found = 0;

for (const source of sources) {
  try {
    const vehicles = await fetchSource(source);
    for (const v of vehicles) {
      const car = toCar(v);
      if (!car || !car.price || !car.range) continue;
      const key = `${car.brand} ${car.model}`.toLowerCase();
      const existing = merged.get(key);
      merged.set(key, { ...(existing || car), ...car, foerderung: existing?.foerderung ?? false, aktion: existing?.aktion ?? null, bev: true });
      found++;
    }
    console.log(`${source.name}: ${vehicles.length} strukturierte Eintraege gefunden`);
  } catch (err) {
    console.log(`${source.name}: uebersprungen (${err.message})`);
  }
}

const feed = {
  updatedAt: new Date().toISOString(),
  source: `automatisches Update ueber ${sources.length} evidenzbasierte Quellen (${found} aktualisierte Eintraege)`,
  cars: [...merged.values()].sort((a, b) => `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`, "de"))
};

writeFileSync(feedPath, JSON.stringify(feed, null, 2));
console.log(`data.json aktualisiert: ${feed.cars.length} Fahrzeuge, Stand ${feed.updatedAt}`);
