import React, { useState, useEffect, useMemo } from "react";

/* ------------------------------------------------------------------ */
/*  TURFWISE — a lawn application record                               */
/*  Products library, per-zone tracking, season nitrogen accounting.   */
/* ------------------------------------------------------------------ */

const C = {
  bg: "#F5F3EF",
  card: "#FFFFFF",
  ink: "#222222",
  inkSoft: "#5E645C",
  inkFaint: "#9DA298",
  pine: "#103B2F", // Deep Green — brand/primary
  pineDk: "#0B2C23",
  line: "#E6E2D9",
  lineSoft: "#EFECE4",
};

const CATEGORIES = [
  { key: "fertilizer", label: "Fertilizer", color: "#3E8E4F" },
  { key: "preemergent", label: "Pre-emergent", color: "#C79338" },
  { key: "postemergent", label: "Post-emergent", color: "#D8633C" },
  { key: "fungicide", label: "Fungicide", color: "#5E94B4" },
  { key: "insecticide", label: "Insecticide", color: "#8C6BB1" },
  { key: "soil", label: "Soil / Bio", color: "#9A6F47" },
  { key: "other", label: "Other", color: "#7C857E" },
];
const catOf = (k) => CATEGORIES.find((c) => c.key === k) || CATEGORIES[6];
const catLabel = (k) => catOf(k).label;

const ACTIVITIES = [
  { key: "mow", label: "Mowing", color: "#6E8B73" },
  { key: "dethatch", label: "Dethatching", color: "#C28A5A" },
  { key: "aerate", label: "Aeration", color: "#8A6D5A" },
  { key: "overseed", label: "Overseeding", color: "#5AA17A" },
  { key: "topdress", label: "Top dressing", color: "#A98A5C" },
  { key: "lime", label: "Lime / amendment", color: "#9AA39A" },
  { key: "water", label: "Watering", color: "#6FA8C0" },
  { key: "soiltest", label: "Soil test", color: "#8C7BB0" },
  { key: "roll", label: "Rolling", color: "#8896A0" },
  { key: "edge", label: "Edging", color: "#7C857E" },
  { key: "other", label: "Other activity", color: "#7C857E" },
];
const activityOf = (k) => ACTIVITIES.find((x) => x.key === k) || ACTIVITIES[ACTIVITIES.length - 1];
const isActivity = (a) => a.kind === "activity";
const entryColor = (a) => (isActivity(a) ? activityOf(a.activity).color : catOf(a.category).color);
const entryTitle = (a) => (isActivity(a) ? activityOf(a.activity).label : a.product);

/* categories that carry nitrogen vs. chemical actives */
const N_CATS = ["fertilizer", "soil"];
const CHEM_CATS = ["preemergent", "postemergent", "fungicide", "insecticide"];
const isN = (k) => N_CATS.includes(k);
const isChem = (k) => CHEM_CATS.includes(k);

const STORE_KEY = "turflog:data:v2";
const OLD_KEY = "turflog:applications:v1";
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const todayISO = () => new Date().toISOString().slice(0, 10);

const fmtDate = (iso) => {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "2-digit" }).toUpperCase();
};
const yearOf = (iso) => (iso ? iso.slice(0, 4) : "—");
const daysBetween = (a, b) => Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000);
const money = (n) => "$" + Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = (v) => (v === "" || v == null || isNaN(Number(v)) ? 0 : Number(v));
const lb = (n) => Number(n || 0).toFixed(2);
const pctN = (npk) => {
  const m = String(npk || "").match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : 0;
};

const DEFAULT_ZONES = [
  { id: "z_front", name: "Front yard", area: "" },
  { id: "z_back", name: "Back yard", area: "" },
];

const GRASSES = [
  { name: "Tall fescue", season: "cool" },
  { name: "Kentucky bluegrass", season: "cool" },
  { name: "Perennial ryegrass", season: "cool" },
  { name: "Fine fescue", season: "cool" },
  { name: "Bentgrass", season: "cool" },
  { name: "Bermuda", season: "warm" },
  { name: "Zoysia", season: "warm" },
  { name: "St. Augustine", season: "warm" },
  { name: "Centipede", season: "warm" },
  { name: "Bahia", season: "warm" },
  { name: "Buffalo", season: "warm" },
];
const seasonOf = (g) => GRASSES.find((x) => x.name === g)?.season || "";
const SUNS = ["Full sun", "Partial sun", "Shade"];

const UNITS = ["lb", "oz", "g", "fl oz", "gal", "qt", "mL", "L", "kg", "bag", "ea"];

const PSEED = 16; // bump to merge new defaults / backfill fields into saved list
const DEFAULT_PRODUCTS = [
  { id: "p1", name: "Azoxystrobin", category: "fungicide", npk: "", ai: "Azoxystrobin", unit: "fl oz", rLow: 0.38, rHigh: 0.77, rate: "Every 14–28 days; rotate with a DMI to slow resistance", purpose: "Systemic Group 11 (QoI / strobilurin) fungicide that moves into the plant to protect new growth. Used preventatively and at first symptoms for broad-spectrum turf disease control — brown patch, large patch, leaf spot, gray leaf spot, anthracnose, and pythium. Apply before disease appears for best results, and rotate with a DMI like propiconazole to slow resistance. Weak on dollar spot.", buy: "https://www.amazon.com/Azoxy-2SC-Select-Azoxystrobin-Heritage/dp/B07D6ZDTLW" },
  { id: "p2", name: "Propiconazole", category: "fungicide", npk: "", ai: "Propiconazole", unit: "fl oz", rLow: 1, rHigh: 2, rate: "≈1× preventative, 2× curative; rotate with azoxystrobin", purpose: "Systemic Group 3 (DMI) fungicide for dollar spot, brown patch, large patch, anthracnose, and rust. Has a mild plant-growth-regulator effect, so avoid excessive rates that can stunt turf. Commonly rotated with azoxystrobin to broaden disease coverage and manage resistance.", buy: "https://www.amazon.com/Quali-Pro-Propiconazole-Ornamental-Fungicide-Broad-Spectrum/dp/B084VVWFQ8" },
  { id: "p3", name: "Neighbor's Envy liquid fertilizer", category: "fertilizer", npk: "", ai: "", unit: "fl oz", rLow: 8, rHigh: 18, rate: "First app at the high end, then the low end; every 2–4 weeks", purpose: "Liquid foliar fertilizer blend for quick green-up and steady feeding through the growing season. Because it is taken up through the leaves, it acts fast in lighter doses than granular feeds — reapply every few weeks for consistent color.", buy: "https://www.amazon.com/PetraMax-Neighbors-Grass-Fertilizer-Garden/dp/B0GYJLDD5J" },
  { id: "p4", name: "Speed Zone", category: "postemergent", npk: "", ai: "Carfentrazone, 2,4-D, MCPP, dicamba", unit: "fl oz", rLow: 1.0, rHigh: 1.5, rate: "Max 2 applications per year", purpose: "Fast-acting selective post-emergent herbicide for broadleaf weeds — controls 90+ species including clover, dandelion, plantain, ground ivy, oxalis, spurge, and chickweed. The carfentrazone produces visible injury within hours, with full control in 7–14 days. Performs well in cool weather and is safe on most established cool- and warm-season turf; limited to about 2 applications per year.", buy: "https://www.amazon.com/PBI-Gordon-652400-Killer-20-Ounce/dp/B001PCRKDC" },
  { id: "p5", name: "Tenacity", category: "postemergent", npk: "", ai: "Mesotrione", unit: "fl oz", rLow: 0.1, rHigh: 0.18, rate: "Add a non-ionic surfactant for post-emergent use", purpose: "Selective systemic herbicide (mesotrione, an HPPD inhibitor) with both pre- and post-emergent activity on 40+ weeds — crabgrass, goosegrass, yellow nutsedge, clover, dandelion, nimblewill, and creeping bentgrass. Safe to apply at seeding. Add a non-ionic surfactant for post-emergent control; treated weeds turn white before dying. Its pre-emergent residual is short (~3 weeks), so it is not a replacement for prodiamine. Mainly for cool-season turf.", buy: "https://www.amazon.com/Syngenta-Tenacity-Herbicide-8oz/dp/B006B9K45A" },
  { id: "p6", name: "Bifenthrin", category: "insecticide", npk: "", ai: "Bifenthrin", unit: "fl oz", rLow: 0.25, rHigh: 1.0, rate: "Do not exceed the high rate per application", purpose: "Broad-spectrum synthetic pyrethroid (Group 3A) contact insecticide with fast knockdown and long residual (up to ~90 days). Controls surface-feeding turf and perimeter pests — chinch bugs, sod webworms, armyworms, cutworms, billbugs, ants, fleas, ticks, and mosquitoes. Not effective on soil grubs; use imidacloprid (preventative) or chlorantraniliprole for those.", buy: "https://www.amazon.com/Bifenthrin-7-9-generic-Talstar-Gallon/dp/B00DGUY2LO" },
  { id: "p7", name: "Humichar", category: "other", npk: "", ai: "", unit: "lb", rLow: 2, rHigh: 4, rate: "Anytime in season; reapply every 3–4 weeks", purpose: "Organic carbon soil amendment — a humic acid and biochar blend (not a fertilizer) in dispersible-granule form. Improves soil structure, microbial activity, and water and nutrient holding so roots take up more of what you feed, and can reduce fertilizer needs over time. Builds soil cumulatively; reapply every 3–4 weeks and apply any time in the season.", buy: "https://www.amazon.com/Andersons-HumiChar-Organic-Amendment-12/dp/B08ZBGQNJ7" },
  { id: "p8", name: "Humic acid", category: "other", npk: "", ai: "", unit: "fl oz", rLow: 3, rHigh: 6, rate: "Monthly; amount varies by product — check the label", purpose: "Organic soil conditioner that raises cation-exchange capacity and nutrient availability, chelates nutrients into plant-available forms, and supports root development and soil microbes. Pairs well with fertilizer applications to boost uptake; can be applied throughout the growing season.", buy: "https://www.amazon.com/Simple-Lawn-Solutions-Root-Hume/dp/B07R54KNM7" },
  { id: "p9", name: "Prodiamine 65 WDG", category: "preemergent", npk: "", ai: "Prodiamine (65% WDG)", unit: "g", rLow: 5.1, rHigh: 23.5, rate: "By weight — use a scale; per-year total, split spring/fall", purpose: "Dinitroaniline pre-emergent herbicide that inhibits root and shoot cell division in germinating seeds, stopping crabgrass, goosegrass, Poa annua, and many annual weeds before they establish. This is the 65% water-dispersible-granule (WDG) formulation — a dry granule measured by weight (use a scale) that you mix with water and spray, not a ready-to-use liquid. Apply before soil temperatures reach ~55°F in early spring, and again in fall; it has a long residual (3–6+ months) and is often split between the two seasons. Water in within 14 days. No post-emergent activity — it won't kill weeds that are already up, and don't use it when seeding.", buy: "https://www.amazon.com/Quali-Pro-Prodiamine-Pre-Emergent-Herbicide-Granules/dp/B004GTQBEK" },
  { id: "p10", name: "Subdue MAXX", category: "fungicide", npk: "", ai: "Mefenoxam", unit: "fl oz", rLow: 0.5, rHigh: 1.0, rate: "Preventative; foliar — retreat every 10–21 days (shorter interval and higher rate under heavy disease pressure). Water in ~1/2 in within 24h for root uptake. Rotate modes of action — Pythium develops resistance to mefenoxam.", purpose: "Systemic and contact fungicide (mefenoxam — FRAC Group 4 phenylamide) that specifically targets oomycetes: Pythium blight, Pythium damping-off, and yellow tuft (downy mildew). Pythium is a water mold, not a true fungus, so most standard turf fungicides (DMIs like propiconazole, multi-site contacts) won't control it — this is the targeted chemistry. Absorbed through leaves, stems, and roots with up to ~21 days residual, it works best preventatively under the hot, humid, wet conditions that drive Pythium; curative control needs higher rates and shorter intervals. Mefenoxam resistance is well documented, so rotate with a different mode of action (cyazofamid, propamocarb, or a phosphonate) rather than relying on it alone, and pair it with cultural fixes — improve drainage and airflow, water early in the day, and avoid evening watering.", buy: "https://www.domyown.com/subdue-maxx-fungicide-p-2321.html" },
  { id: "p11", name: "Dimension 2EW", category: "preemergent", npk: "", ai: "Dithiopyr", unit: "fl oz", rLow: 0.5, rHigh: 0.73, rate: "Per application; do not exceed ~2.2 fl oz / 1,000 sqft per year. Apply before soil temps hold at 55°F; ~3–4 months residual.", purpose: "Pre-emergent herbicide (dithiopyr) that stops germinating annual weeds — crabgrass, goosegrass, foxtail, spurge, and Poa annua — by halting cell division in emerging seedlings. Its edge over prodiamine: it also has early post-emergent activity, killing young crabgrass up to the 3–5 leaf stage, so it covers a slightly later window if you miss the pre-emergent timing. Apply before soil temperatures consistently reach ~55°F in spring; it also works in fall and is a common choice once you've hit prodiamine's annual limit. Roughly 3–4 months of residual. Water in after applying, and don't use it when seeding — it stops desirable grass seed from germinating too. (Rates shown are for the Dimension 2EW liquid, 2 lb/gal; granular 0-0-7 versions apply by weight instead.)", buy: "https://www.domyown.com/dimension-2ew-herbicide-p-1494.html" },
  { id: "p12", name: "Triad TZ Select", category: "postemergent", npk: "", ai: "2,4-D, Triclopyr, Dicamba, Sulfentrazone", unit: "fl oz", rLow: 1.2, rHigh: 1.5, rate: "Cool-season turf: 1.2–1.5 fl oz / 1,000 sqft. Fully dormant warm-season: 0.75–0.83. Rainfast in ~3h. Do not add surfactants or adjuvants — they can burn the turf.", purpose: "A four-way selective broadleaf herbicide (2,4-D + triclopyr + dicamba + sulfentrazone) with two modes of action: three synthetic auxins (Group 4) plus the PPO-inhibitor sulfentrazone (Group 14). The triclopyr is what gives it teeth on the tough, waxy and woody weeds a basic three-way misses — wild violet, ground ivy (creeping charlie), oxalis, clover, plantain, and Virginia buttonweed — while sulfentrazone speeds up visible burn-down and adds yellow-nutsedge suppression. It is a compare-to-T-Zone product and overlaps heavily with your Speed Zone (also a fast four-way), but swaps carfentrazone for sulfentrazone and adds triclopyr, making it stronger on violets, ivy, and nutsedge. Work it on young, actively growing weeds in spring or fall; weed death follows in 1–4 weeks. Built for cool-season turf (Kentucky bluegrass, perennial ryegrass, tall and fine fescues, bentgrass) and can also go on fully dormant bermuda, zoysia, or bahia — actively growing warm-season turf may yellow temporarily. Do not tank-mix surfactants or adjuvants; they can injure turf. Group 4 + 14 chemistry helps with resistance rotation.", buy: "https://www.amazon.com/Select-Source-Combination-Dependable-Post-Emergent/dp/B08BJBHWSW" },
];

/* ---------------- storage (degrade gracefully) -------------------- */
async function loadData() {
  const fresh = { apps: [], zones: DEFAULT_ZONES, nTarget: 4, products: DEFAULT_PRODUCTS, place: { zip: "", zone: "" }, pseed: PSEED, theme: null };
  try {
    if (!window.storage) return fresh;
    const res = await window.storage.get(STORE_KEY);
    if (res && res.value) {
      const d = JSON.parse(res.value);
      let products = d.products ?? DEFAULT_PRODUCTS;
      if (d.pseed !== PSEED) {
        // backfill new fields onto existing products, user values win
        const RENAMES = { "prodiamine": "Prodiamine 65 WDG", "turflon ester ultra": "Triad TZ Select" }; // legacy name -> current default name
        const byName = {};
        DEFAULT_PRODUCTS.forEach((p) => (byName[p.name.trim().toLowerCase()] = p));
        products = products.map((p) => {
          const key = (p.name || "").trim().toLowerCase();
          if (RENAMES[key]) p = { ...p, name: RENAMES[key] };
          const def = byName[(p.name || "").trim().toLowerCase()];
          const merged = def
            ? { unit: def.unit, purpose: def.purpose, rate: def.rate, ...p }
            : { unit: "", purpose: "", rate: "", ...p };
          // fill researched defaults only where the user hasn't entered their own
          if (def) {
            // built-in products are a read-only reference — keep these canonical
            merged.purpose = def.purpose;
            merged.ai = def.ai;
            merged.npk = def.npk;
            merged.unit = def.unit;
            merged.rate = def.rate;
            merged.rLow = def.rLow;
            merged.rHigh = def.rHigh;
            merged.buy = def.buy;
          }
          return merged;
        });
        // add any new default products not present
        const have = new Set(products.map((p) => p.name.trim().toLowerCase()));
        products = [...products, ...DEFAULT_PRODUCTS.filter((p) => !have.has(p.name.trim().toLowerCase()))];
      }
      return {
        apps: d.apps || [],
        zones: d.zones && d.zones.length ? d.zones : DEFAULT_ZONES,
        nTarget: d.nTarget ?? 4,
        products,
        place: d.place || { zip: "", zone: "" },
        pseed: PSEED,
        theme: d.theme ?? null,
      };
    }
    const old = await window.storage.get(OLD_KEY).catch(() => null);
    if (old && old.value) return { ...fresh, apps: JSON.parse(old.value) };
    return fresh;
  } catch {
    return fresh;
  }
}
async function saveData(data) {
  try {
    if (window.storage) await window.storage.set(STORE_KEY, JSON.stringify(data));
  } catch {
    /* keep working in memory */
  }
}

const EMPTY = {
  date: todayISO(),
  kind: "application",
  activity: "mow",
  productId: "",
  product: "",
  category: "fertilizer",
  zoneId: "",
  npk: "",
  ai: "",
  lbRate: "",
  rateMode: "low",
  nRate: "",
  rate: "",
  area: "",
  amountUsed: "",
  unit: "",
  target: "",
  weather: "",
  next: "",
  notes: "",
};

/* Brand assets, embedded from your uploaded PNG (mark + wordmark, white keyed to
   transparent; the header's brightness(0) invert(1) filter renders them white on pine).
   TODO before launch: serve these as cached files referenced by URL
   (e.g. /turfwise-mark.svg + /turfwise-wordmark.svg in public/) rather than
   embedded base64 — smaller bundle, browser/CDN-cacheable, and SVG can theme-tint
   via currentColor so the filter hack can be dropped. */
const LOGO_SRC = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAPsAAAFQCAYAAAB53gg/AADVPElEQVR4nOx9d5gkVfX2e1OFzpM2wpIEAyo/E4iCihnBrJjzZ0CSGBGVqKiYFUVFAUFAQREEFUUFSaIiSdISlrB5cqdKN31/VFdPz+wk2F12l+33eeqpmQ7Vt8K559wT3kPQRRddzAtWGzLr+9ZSACCAtQAhhJjO9wmjdnOOby7QLfnjXXSxLcGSdMv+7txP+tw0gr41gG/pAXTRxbYCSlPNbIwhlFLbuQcAC1gAIITYLarCu+iii8cP0qYTQLbfGrDVDKSLLrZ2PBrBtQAh6a4tZJyQ7pq9iy62BQgyfwcbAbGZLt1aTPrumr2LLuYJYwyh8xR4Zadz3XXRRRfbBIwxJNuy/6fbb63Y5INTSnFrLRFCSGDCcxmHUU4IEVPONNCKWVpLCGcbhChmimfOFaecKw66sd/vYsti6v2ber82RRzbKk2RaWVKDWHUWm2ItZYaWEIp1cYYRggxjDFjjCFWG8YEV53H0VpTAMg+o7XmmUxsKWzSh1sZTTllRhlNtdacMaaSJPEAIOf5QefNyW5MdiGttWTqBcuQfW9jb+bGTgZdbN3Y2Mm685nsfBayZzRTVJ2IwyhnjKF+PtfIPqu15tZayhhTncrtCfV8Sa2YspZIa0isFVfWks5tuu/EMnGme10ZTadum3f0XWzL2FzPR+fzV282StnrYRz58/lNqw2xieJWKrY5xvdosMk0u7SGEBA0wmYp7+drBiDSSN4yeazWmvuOHxgYYmEJQ2q+a2gqpXQppdphTjLT8S0sST2cjx0Gs8/8FE+gmXc7gJ2Sv2Y30u89n/tPAauM4oQQywnTSisOY6jnuLFSisNYQgixlBBjtOYwllLHiQkjdktr900i7Fn8MUriHHeciILa2CQiThK/4BXq2edWD6/d6X//+9+L/vvf/75y7dq1u8Vx7GcmPCHESindqce2m9CraaZNbpw/tmyUtItpU1M7ng8yRxybETrvFNbsuJRSLYSIOedy3333vXTfvff5w+677H5r61OgIJbAQirpuNyJp4ulW9WyAAhpjzbLxns8scmE3QLEgkBCMWstkUo5jTAoXfm3v77nvPPOO258fDxXbTZQa9TRrDcgtYLVBkomgFTpSIST7i0m9lkSIgFg7IbvP5o9IbO/r83M73fisf5+d79xe0x3XzqeD8pmvX+EpZY0senEMXVvld7we4yCUwZKKZIkwU47LkNPuYxSqSRf8Px9f/+G177utKfvuef1AlxrLTmMpTCGEgvSmiTafqip3vrHW+A3i7Dffc89+3zzO9/++WV/uHwPSwiEEPDzOYw1anDzORT8HAhngDZQ1sBhHMwR0ImEIQAxFoYA1GLSfqbX5/u+lHLam5ztBeMzvt+JmY7f3W/ePTD9fYNJDXqj9Kz3j7WEfabjC8pgCMBA2q9rWEAbGGMgOEcQBDBSQTCOJIoh4xi77rwL9t17n/984dhj3z7Q17/KpUISAEomDrEgnPMk88pPlZ3HU+A3WtiltUTDUgvglrtu3/+ooz9x1R133QXHc9EImujv74fwXFRrNYicB6U1lFLpxRMCQghYayGlBOdpjo+doYxgptfn+z4hZPaHSZsZ3+9iy6Pz/mnYDe4TJ3TW+5cJ+0wwZsLKJyQVDaUU4jiGkhI5z4cQAoQQCJoeK2g20RyvpVZBo4HXv/0dqz/+0Y8d/fx99rk8x9woEzBOiJ0pDv94CfwGP54NqHMAiZKCEaqhNKdcyKBRr3iFfNVSaocb4/03337bAd/5wfd/fOWf/tCDnA+/VITre2CMwVgL29r0VpA4OJtmn23/RMB8JsONwUzfz36XENL+e66xzITO+0JBZr1vmcbP7t/Gnl+nSGZim71GADBCMT48Aqs0XrLfi5qfOPyIQ1/14pefV2tUe3sK5ZG42SwVCoUqAEgphRBCNoJm0XGcyOGbPwa/wdkHQVDI5dKYYbVe6ykXS2PZ4Ig2lHtubJRm0mo2Uh1f8N0fnfbDU7/zrdfBSFR2WgbC0/WNIYAyuj1bdt7oLrYMngjCPp/fm/q78/38nL/XOlzmZJsq8BQEDmXwuYP1q9eAGuDQD3/kije9/g3f3+vpz7jGI0xabRgAeJ4XDo+OLOrv7VsHpGFrwfgGcfxNiUlnr6XiTHDVKfDNZrOYz+frU7943kW//uw3vvvtr99+z12gjsCy3XZBkMQwJDWHpEnNdWstGEsnAGU267l0MQe6wr55hB1oLS2kQn9PL4xUUFEMGUQYW7kKxb5+nPDFL512+EcPPYqBWpnEnu96YaeAh2GY932/uVEDnGv8nf+oRArupOaEUoorpYTneSEA1Br1ihAiJoSYb373Oz8/8csnv8twiifv+TREKsH6kWEQh4NQCkvJpBtLCOkK+1aArrBvPmEHAE84GBscRk+lgoLrQ4YRHC4wPjqG2rr1+Nhhh9/w2U99+v1LFy19oFYb7+8pVYY4ITZJEsdxZs4x2VTY4Owzga/X65VisTgOACNjowvLlZ5BC+CDH/1/d5175s+f4vRUsHDpEkQqQWJ0euKUAIQAjLZvbOcF79YBbVl0hX3zCrtOJBwuwECgpETRy0ErBZ1I9JQreOShh/Hyl750+Ksnffk1e+y2+y0CVEdRmC/6qRW9ubHB2VttSBhH+cyMT4xmAFALm6V3v/c9D1//rxuLpUoZhVIJ440aNCxireDlfEiloGEnCTkhpL1pu9XRcm1X6Ar75hV2QVkaMVAaSRihXCqB0zTEHEURXMdBUG9gp6U74le/PG/PnZbscK8Lpo2UQlCm0FE+S9imdwtPyu1ViRRKKScT9JVr1+yqjGYgxB5+5BH/ueKKPxYNp3ByPkZr4wiSGMx1wARHo9mE1hpap045gw2FvYsungiYSQwTrVCv18EER6FcglQK4/UaLKfQFAhUgvKCftx+y014xYGvvvP2O/73omqj1us4TmKN2ey58xtIYBzHnuu60XijXsnnC9XYSPHZYz73tx9977v7LXnqk0FdgZHRUfT39yNWEoOD69G3YAESncbOCSFAa81Okc7kxph0lqVdgd+S6Gr2TaPZgem1e+aMFpQhCAK4rguVSOTzecRxDK01OKHIuR4aI2Ogicby/9252AXVvZWeIas7Un+naHZlLdlYWqtJml3Gieu6bhTKxAUlVgPk69/8xjk/+u539istXQLNCEIt4RXzqIVNhEmMfE8FsZKpJqdp3DMz4zMhzxx0XXTxRECn76kz9k4IgTEGsZJgjoCyBpQzhHEEAwvicGgKxDKB8D3Umg2cfMpXLuSOExtjCGHEEkYsWtV0Mk7atSIbW+QDTBF2bQ0FAMqZ9Px8/fI//+HDJ594/Nt23PNpWLh0MRSxULAw1kKTySmMXXTRxYYwHRaAVCrNtRcCkUyw6+5Pwo9+9MP9v3Pa909vBM1y9h0iuDZKM+E6cfbao+G/mwkbiOnK9Wt3GViw6OHhxtjAi1/20nWDw0PIV0oIZQLCGRSxgLHtNTkwvXlEpilINVtBBt32jK4Zv3m10lzUGVIpuI4Dqi0cUKgoBmKFqFrH+Wefc/jrDzr4dC2VwzlPtNbccZxkUybbTNLsoUzcBQsWPWwBcvgnjrrxgeV3wynkEKgExUoZirQ87WSy463rgOuii7lrKGirKCyKIkit4OdyGFi4AMJz8dVvnnra4OjIEuY4MWPMZHF3pZQDpGQZGz2+KaMxI7XRBTfe9p9XXHXtP3au7LAUCQw0IxhuVGEIYClpb3MJe9Yup7NtThddPNHQKvkEsanAz7R5wkEchMjlcm1fVrVeQ7Gngv/ediu++6PTfjjWrPVKa0msFU+UFL6bJrUJxjc6d36SsHPKleO64cc+/vE/VcfHIHIeYqNAHQHGN2Sd7mr0LrqYjNn85VprCMZBjIXjOFi7fh2YI9CIAixcugTf+u53XnfdP294g4aljaBZpiythZdSis66+MeKtrAra4kByA9/+MMfjIyNYtGOO2K8UUeuWECiJKIk3pDDoaOizVrbnt266OKJCEPmXpcDkzV95ybjBKV8Ac1mE0mSoK+/H2Pj41i0dAm8nA9LgIsu/u0nm3GQz+fz1ex4mSm/sZik2ROdOP+86d+vGV6/DsJzwR0BYy2k0XB8b8P01w5B76wF7qKLLjZEpVjC2rVrUSoWwTmH7/vw8jmMjY8DgmHRsh1w/s9/9rS777v3eSDUSiWdJEmcTVUgQ61ULOO4/vVFF372ir/8pe9JT98TkUzAGEOSJOCEghibMv/YlBGGmGk8nXQioaaLrQ/TOVUfzbaxv9upKDZ2LPMZz6Z2IGdr76lo+6QomXULkxi5YgFKaxhr0QiaIIxCEYvxoAHrcKBSxFnnnXtCaKXgXCTWWmqVoVZbYvVEg4pHg6yxRZvIPk5i/1///vdBlDMEYZimvsJCaw3XdWFUt2Ktiy42B2xr8/M5wHNx5tln7Vet1/oUDGWMKRhDYTeeVYoSkcbwbr/jf/tffe01e/v5HMIknlTQIoSA1l1h76KLjcHUiFQm5Bnq9ToWLlwIOz6O22677QAKajnnCoxpG8cbMC8/WrTX7Hffffe+Dz30EIrFIhhjk9JcVSK76a5ddLEJMFsIWikFxhiKO+yAb33rW2cCQCNoFgGAsA270TxaUK01DZLYu2/FA/9nkIYEOOcwxoBaQAiBMAzbZJBddNHFZgIhaARNuDkf1/ztb8ICEEKkKbNiE8TZGWNm7dq1u/3hT398vev7UDZtpaC1Th0bAKwxYLTbL6WLLjYFZnKx1et1FAqFNLLlOLjp1ptewbiQMJpC640ugaUAsGbd2l1v/89/2qG2tqATAiklHMeBkRsd0++iiy5a6BT4LH7PGAPnPC2YURLf+va3fw4AWmsORjfejB8eH1sgjebw3DRsxhm0MSAtaikpJXKuhyTZ7BRZXXSx3aFT6EulEgYHB+F5Hojn4dZbb11qARhgk/SI48Vyafg//73pVSCA43sI4wiaTNTm5lwPcRjBFU63aq2LLjYhJhFfECBMYrieBw0L1/cQxFH6JiUGwKSW4tP1d5h07I73s8/QRCtn9Zo1T4IQXVHuoostgMxD35n84zgOjDGohY0y2QQmPADQJEm8u+9dvrfje2lVW+vHN66tfRdddPGoQdP2VgYW3HUQywRr1qx5kmBcP5bMuQ0Onyjp3nv/fcVcIT+tkHeW7XWLXLroYvMhqzExxoBzjiRJsHrtmt2kNWRTtC6nxhi6dv16CC9N0Olq9S662DLItHraWpxAGYPR0dHFwKbhg6DaGJ6EYdrJpeONrhLvoovHF1mWKmMMWuu0EE1KFwA4ZRtdVkqVNRSMzpr7TrAJejt30UUXM6JN3tpKU89amBNCrLV2k+SqU2jDCGNQanLSzGzC3W6BO2XfRRebAp3PU5Zw0rm0fKI+f9maPRN2QggoIcYYs0mEnVNKNacMRmtwItre+EkkFa09tYCZZT+X9n+C3JMtho1lZN3SPANZP3Vgww6oAGC1SRNKjE0rLylAKYNhJOVUkBpWG5BW3/X0eAQUgJ7HtZlr3fu4sePaDf8lraW6YBwySeB7HoLmOBqNRg+l1Ezt8jpTfH2297m1tl3PRiwA0mo/mw2ETB5cuxf1NPsuqWQXc4FM85yY1jPHGENQb8AYA+G5yLkupDUI4xCRVPCYgENYmw9Raw2rNAwhYJRCPwHVibWWkNS03+g1O28dcKMOks3SM8l6++Y+8e5FFxuB7HHIHo+MKIUxBiklmvUGuO+iki/CGAMVpBllnRRohKRMx2aKUpr0O9uQEpqG9o0CANnI1k/AVCrpLrrYTMjyNTK0l4utRC5DAMpZqp2theA87YqqDOJmgNroGFw3DQ8nSdKu1eCcg1L6hORAbK3hqbWWUroJCmE6D/xoMRfbZpcvvoupmJHDrfV3HMeI4xiMUHjCAZEawhIMVHrblZeMMTDGYAjSkuyWB3va427Dz59NK1C5tZZsMmHfFK14uujisaBTWSRaIZ/PgzGGqBmAgaCnWIJLOZIwQhgEAJCysnpe22udlWQ/kZA5A02rlTNjmyDO/li+1NXoXTwWzJSvYVrPCycULhcwSsNojYLnp+2Px2sYHxwCYyl/gzS6rdEppRsI+rb8/E23Zt8UqbIA0D5QV7t3sSVBLCClhJISnnBQyhdQG6/igbuXo6+nF5/6xCcvLuYLAIAgCBC0tLzjOKlJ/wRcswOpN35THYs+Gi/fTBp9rp5u8+2k0cUTG8ZaKK3hcAFYC5VIOIyDIaU/8xwXhVwecRShWW9gbGQUO+ywA67++993fNrTnnbD+lWrUGs24DgO8vk8OOdQSkEZDVDyhHj+MkvFGAMhBJRSjue48dTPZVzwMx1nuve73vguHjdwztuNRyilcF0XcRghDkJwQqHjBOMjo1jcvwDVoWEM9PXhiiuuePq99977vA+9613fFIU8PM9r55B3rdFHh42ijJ3LwNhWZtMuHh9k2ioOAxhl4fgefM8DJxRUW8TaYvGiBbj7v7dg5yc9CX//6992NrDkm9/85llQMiVjbHUcMsZAt8hRyQwZHt3nbzK6mr2LxwWWAEEcIdEK3BHwfR/QBiqMYROF+ngVOy5eguV33o2nPG1PXHLx756by+Vqv//97w+/+ppryqiUIYQApbTbW/Ax4jEJ+1zezm1pjdTF44dCqYhEpfTnnHPIOIFOJBxQ9OQKuOv2O7Drsp1w3jnnvmD3nXe7bXR0dPEnP/WpT8mgicVLl0IqBa01lNFtPsTME99p0nefv+nR7fzQxeOGrMOQtRaNWh0O48jlPAS1OmQjxI6Ll+Dii37z3D122f0WDUMPPfTQW2Etdtxjd2hOoYKoHaZ7osXVHw88as3e1ehdPFaM1aoASx1z1loU8nnIKEZ93SB22WknXHPV1bsuWbz4AW0VO/eX5xz/75v+I5jrwMvnMF6rbiDonS3ECSHd528O8CxTcbaCufYFnMP5SW33YncxM8qFYhoqSySosSDKYHx4BLvtvgcuu/iSPRb3L3yEgNhIRv7Xvv71L0ZRhL7FC7Fq9Wo4eR8ma3+MCUHPUmUJIaDWdp+/WcCNMSxzdlBKQSmgKUCyQnpjJwn5TFH5TOPPNml0AyVbN+YKZU0VpOxeZ88EbaV4ZlVrnuchDEP4vp8mzCSpRz2qNeAShjX3P4hSoYibrvtnqeDmGtkTcuyxx17x0EMPYeGyHSCJhV/Io1qvwS8WAD2hyQlSrjagVRNOCKb2SHo04bm5Pju1v/xUzLW0mHr8dm18x/fTCWzivZly4h9LPXtaPjcfrT4HnihsIV08dmTxb601pJSI4xhSSiRJAqUUqAUcymClQnVoBLvuvAtuuvFfT3Upl4IQKwi1K1Y8sNd11123X7m3B34+106cyRcKs/529/mbG93QWxebDHEct9sOe54Hz/OQz+fhOA58xwUlBGGtgbDRRCFfwGWXXLrXTkuW3cuFSKQ1JFJSnP+rC4698+67UCyX0smDEBjYdl58F48dXW98F5sMQog2h5q1FkmStPccBAIU4yPDoCC44IJfvnvhggWPAAABsc1mo/y/O+/Y/6xzfvHWYqkEyjlimUDDQjgOIpl0BX4j0dXsXcwbWbOQbMuQ5V0IIQBMmPEyiuEwDodxFPMFqCBCMjKGU44/8Xt7P/s5fy56hZq1mmqrmet7zZ+ffdZXHln5CPoXL4SCgbRplhwVvJtEswnQFfYuNhkyM57SlHiCcw7XcaCVgpEKYbWOQ972jocP+/ChnyznS2MUsFprTgk1V13zj7f96sJfP2NgyWIESQxpNAwBpFJIlATlXa2+segKexebDFkIjBMKRimUlIjDCPWRUYwODuFFL3hhdP7Z5+7CACujyA/DoOhwJ777vuXP+8a3vnlW1Kij1NuDZhiAcQ6pFTTsE5KcYkugu2bvYpOAWIALDiMVjE4pn7klKBeKYBboL1ZwxSWX5zghVmtNfdcNEqWcRCXumnVrd73qz1fwRXvsjlDG4J4LkfNQHwvBBAdzBKSUKV95F48ZXc3exUYjC3t5wkEhn4fnuKAWWDAwgJUPPgQZRPjnNde5cRTmrVSMMWaUUsIRThzI2H/3+993PjwXwndhGQUYRb3RABWpLpJSbsGze/wwNY7fac1MrU3v1rN3scVALTAyPAxiARUnKPo5jKwbhEsYzj/n3LdQa5H3cw2jtJBx4nqOG4dJlLv+hhveMDI0iMqSRZDWQMJAw040Oew4fhcbh66wd7HJkPdzabMHCwytXY9gvIbPffLTZ794nxdeShItmtVaD6VUC9eJAUDC0Pd88P1nlhYtgKEEsuWBV8TCZALfaiDRXbNvPLrC3sVGIeODJwAcxmGlgooSNNetx0c/9P+uPvqwIz6uo9greH4zXy6NgXMVNoOCspac/YtfnFwfGkKxUoZbyLVDbcqadneXqSm5XTx2dB10XTxmdAogsWluvOc4eOihlfjARz5669EfP+LjBccLs8/UR8YWGCXH/Xyu0Ugi//Sf/uSo8o5LESmJehyCec6E4d7BBU8sYLuVFRuNrmbvYqOQaXUA6OnpwYP33odn7vl0nHzcCW9YsmjRCgCwUjNVDwqFSmUoShIfAL5/+g9/cN/dd8HL51Du7ZlYq7c2EJIee5okni4eG7rC3sW8MV375AzUAo1qDUgSfP6YY45cOLDgEc9xY6vTfquMcWWSxDWwJNaK//2qq94JIVAslfDwqpXoHxhI69Up2WB9nvHNdwV+4zCnsG9LF7i7rtt0yAS6c2+xYZkyAcBM6pR75P4VOPSwI657/WsO/rEg1Oo4caAUh9YMnClLYIvF4vhPf3bGN/565ZX+kp2WYXBwEEIIjI+NgYFM3x4KE/3gunjsmFbYM9Os88JvDUJPLABjAWNBQcAIBQUBBZlwFE3Zss/DbAUnsJWiU2NnWyZcnftYJvByPgilSJIEOcdF3vHApMH4uiG8/Q1vXnHKcSe+3mdCAoBSShBXSOLxRGkpwJkOZeL+7veXHpEvFNL7Rwj6imW4loKbCZOdZL/bOaaOzXSY/NnWSWjRyWLzRASl1M5W0z7d+/Ny0G0Ngg4AwnUQxzGMSuv5rbWQUrZLKnUi2yQGlrSEnZIJ6qItN/RtCnaavSVAoVzC+Pp1IMLFwt5+VIdG4FgC3Yyww6LF+PynP/venmJp1CjNKGfazeeaAKCl4oTRKFLS/es/rnrHf2+5mbk5H1prGGMQNQMIziGtAcVkDW5Id625qbBNXcdmswkwCi/ngwkO4ToolIpwPBdhHE2a/Tu1gqVpD+8uHjuIBYJ6A4W+fvSWKzBSgRiLvJ9DY3AQPzn9x2/b82l73qCMpkmSeI1avWK1IWEzKCRJ4lFKrdRK/OSMn36rOjqKck8F2hpwIVKBnqZ8teuY27TYpkJv3HUAAGGSVldxQttllYSk/GSZ+QdMmJ+Zw8fAdh+ejQCxALRBrdEANRY9xSLW3HMfPn/CiRfvv9/+vzXWUCuV8HJ+M2g0S8YY5udzDRknLgDcec/d+/7h8st6Fuy0I5ycj7qKIVwX2hokRm+zzRi3FWxTmr1QKMC0uPF8329zm0VRtEEuMdDlvJsvpmpQMsOWdz1E9SZKuTwcwjC4ei2e8ezn4PDDDjvcas2ItXBdNwIA13WDrI+gtoY2ojD/05//7FQoiVJvDxpx2GahyfjggemdcG3/SxcbhW1K2BuNBigh4JxDJym3mSsc+K7XdtQxQie8uhmh3xPYUfN4gVpAJRK77bQzbKJAjUXB8/GZT37qs/3lvvUOE1IwrgEgCsI8E1xprXmSJI4xhq0fGlx29i/P2WvgqXtgrFnHeKMO4nBIpRDEEZjgXW/7ZsY2Jeyq1UHEKg2jNFQYIw5CMAuUcnkIQsFB0lBQa6PGgrUEv2vCz46ZmGgyLFmwEPfecRdyjovqukEc8pa33njIG9/6rSgK8lpJ0T5OixFVuE4MSizlTJ77q/O/iChArlSEIjZNiSWASlPvQLrkFJsd25Swp00BIwz09eOVL3v5Pfvvt98aQRnGB4fBDMBtKujCknZBBjMA1RasWwu9USAWWL9qDXbdcScMrV2Pp+35dBz58cOOsEYxh4vEFU5ilG5LrJSp8FPG1Xit1n/CF77wTn+HpRgcGUahUoalBFESp9TTjoBSasud3HYCaozZZqZUVzgo5QsYXrcevuMGp33ne/sed+wXTn3O/z0Lq269Hc2xKlzC0JMvouzlkBcukChwA+QcFxSkHe5ps6q02gh3H7a0/5oxpk0tRYyFjGIwpOwzAz29COupc+7E444/dOniJfcLypUv0io2ypnWUnFLUu2eGM2U1ezr3/7m2XAFvGIe3HdRrdfgeC7AKEyrw0snx1w71r6drdU7fU5T8wSmxsyf8PXs1dExcMZAQXDh2b949u8v/t1R737bO0750fdPe8G3f/yTb+WFi1UPPIigVocOY/QVyljU2w9ugKBaRxJGECLtIEoIQZIkiKIIWms4jrOlT2+LI0kSAIDneUiSBEII5HI5aK1hjYGME4TNAM979nNw0KsP/FnJL1Qz871er1dUIoWBJa7rRowxI7USYRL7v7/8spfzXA4WmKhV767PH3dsU8K+YMEC1Go1LFiwAOWBAXzh88d+8sTjT7h05x12vPt973z3iTded/1uJx1/wrmr77kXYa2BqNFEbXQMglD0V3pQqVTAOUcYhkiSBI7jQAjRdeC1kGUiOlxASwUYC9PyjxALDA8OgRqL88/95Y7V0bGFSsn2DFksFscpZ0oIIRMlxUh1fIBxIc//9a+OfWDFA+jt74Nu1a6101/t7LVsc3UL7uLRYZsS9jCJoZIE64cG0dvXB0uAM84448WnnnrqucYYtmRg8UOHfvRjR1/yhz9+eKC/HyvuvQ8qjEG1xcjQMMZGRxGGISil8H0fQqRrxSwLb3sH5xzW2jSHoWXSJ0kCz/NgrUXYbOID73v/Fb3lymBvpWe9L5zYFU4i48TVUvFsSUgZV24hVwWI/c3vLj5a5Hw4eX+7SWXdWrFNCbthBD2LFyKXz2Pd0CAWLlmMUqmE733vewd/5StfuVBZxSil+sBXHnjmNVf/Y+D4Lx13PmcMq1aswEBfP0qlEorFIlzXRZIkbcF3HGe74Dmby3zO/BZJkoBzDk4ofMdF3vNRHR7B7rs9Caec9OWDBBOSUaZHx8cGjDFEuE5srSWEENMMg4IFwKlQ1/zz2jctv+9eF5ylWnzKb3dWs80WBehq+E2DbUbYDQFq9TrG6jUkVoM5AmPj43A8Fz19vbjwwgtfcdkfLv9YwS/UjFGsXCiPfuITn/jInXfe2fPmd7xj5Yr778f4+DiCIGg1sKRtDeZ53nYh7HMh811kCS4A4DhOmqZsLc4759z9pZKOMZqNj40u7K30DAFAs94oc0dIxphxPK8ZJVHOwNCLLv7tJ9esXIn+BQOo1+tdrb6Fsc0IOwDkiwWUeyqoNepgnoNCTxnNJEKxXEYjDHDKKad8/54Hlj9HGs1rzVqPJ7zQ9/zGL8/+5S5/vvLKN/i+j2a9jjiOUSqV4LouwjCElBKcb1OZw5sF2VImS0qilEJrjUajgde/6U33PvnJT/63y53YZVz19/atAwCjNM8XC9UwDPNSSkFA4Dhe+MBDK55x2/9u35flfFQqFTSjNmFNWpDUFfjHHVtE2LNwytT9XIiiCM1mE+WenjRNNo7huC7AKQYWL8LyBx/Ahz76kX+vHVy/czFfGgtV5EVhWKCA3ef/nv2Xi3914av23+cF4/U16zC2fggu5cg7Xkp7pLfvQLwhAOUMsUxgWq2cXMcBtEGOO/jMEZ/4iEuEUjJxGkGzGCWxq5TiUisHAIQQsRBCxlGYp4C97rrr3vzvq67Ckp12xJqRIfQO9Ld55brYMqDWWpKZVsaYSZvtSDedj+k1tZZ8po3OsJ/rOw7j4JQhieO2KQ7BUI0CjMsQuf4e/G/FvTjxa6f8uqkj32rDyn6hKqy1ecKTFzzt//5+/uk/e+rp3zntBBpK2GYEJAoqiABtIBiHlDI9X0qQaAVlTdqGqGXmz+f8pmJrDTVlY80KhgKVQOR9wOGIZAJIjdGVa/HRt7/nD/s85ZnXuIQYz3HjQi5f9xw3BmPa9/0mAHDOFQAIxhMC4PbbbnuJv2gh6mEAt1xANQlBKG3nN8zGFjvf67qto/NatPn2pvw/Ux7MY6lnf1w1e6cDZqb9XMgcOtnNz8gVDAEqA32IwwDn//r8Z1x17TVv9d1cUyspiLGEG4DE0llY7Bl851sOOfXvf7jiJVQZjK8fQhKEGOjtg4piOFyAMQadSLg8jclDG7iuuykvxeOObLKZ7TILz0W9UQchBI7jYGT9IJ6665PwgXe8+yQdRrnpvqPshOtMxonLKdNX/uXP77/88stf6OV8WEpgKIHephaMT0xsFbdgLs23gRd3ilbQsNCwePDBB/HkvZ4J5nl4yxvfcNad9961D+VCNsKgRATXOc8PKIjNMTfa62nPvPamf/9np7e/7e13EmOx8qGHQSxQKRQRNwJwypDzfMRBCE4Z4jhuj2XqNhe2mbpsbeAIB7AWJpGIG0285sAD/7Tnk5/yb855MtfXhevElDP90COPPG3l/ffD930UCgWMjo6mVhi6BCJbEluFsD9adJp0uoOOqNTbgxUPPoglO+4At1TEc/Z53g2rhtbu4hcK1Sx10GjFCYAobBYX9vSv+d63vr3fmT/92RE2TkC0wfDa9XC5QNHPoVmrI6w1QIxFpVSecTzbcliok/edgkBQBpdy6CjBwgUL8eY3vum7jUbqbZ/rWFJKMTg8tPTGf//rYHhuWuyiNYQQ4GSbfNSeUNiid2A+Gn02QZpEXwQLqRW8fA6j1XGUensAa/C2d73zAQ2QehiUjDEEyrCo2SwV/HxNRpFfdgu1l+33ogt//pMzjvGpgIpi9BRLiOpNUAvsuGQpwkYTMowmjXkDzrZHoem3NmQC7wsHcSOASxiCWh0HvvyVt/3fns+4RjAurZrZEFfWEmUtASWm1mj0/OqiC5+Sr5QhhMDo6CgqlUrbMpoPttXruLVjm5puZ3ISdpINSq3g+B5ClSA30If/3X0XvnjScZfmcvmatZYwQkyhUKhyQmzeyzUoLHoLleHXvvo1Pz3j9B+/Z+//ezYeue0OeJRjoFRBdWQUBc9Ho1af1Um0NTrgZsJ0Y2UGiOpNeFwgqNXBQfHhD37ocznHjVzfC2QUT7tm70SkpHftjTe8IW7U4efzEI4DKjjGx8YgGO+a8FsYW0TYN1ajb/D51iTAHAEwimrQAPdcuPkceN7D9378o4P/8NcrPpAkic9cJ8m40aJms+QQaqxWrMcvjr/qRS87/8rLrxCve8tb165bfi+a1TrKXh55x0Ox1cdstrX3TOe1tXuT240etEHZzyMcr+Ntb3jTnXs/67l/0VpTmyguHCea+j1OJs7KAli1ds1u3/jWN0/mPWUQwRDEEXK5HOIgSB2d2DBbbrbr+Wh9I13Mjm1Ks3cic9Jlgq5hobQG4xxcCIAShEmMcl8vSr0VfPSwj/98vFbtDxrNEmHUWmtp3s/VAIBow2A0lXHkE1hcdM4FOxz35VMuGFk/iGa9jrzrIed6bc20TTjbpmDqmE2HABGkk9GC3j7oKAGzwOc/+7l3a5k4jDETR1EejOkNDtqCBWAAUigVR++69RZU+vvg5XOIkhhhGKJ3YACNen2bvG5PJNCMVeTxSGGcSfPNNYNn35ta7wukr1FKwRhLX6METPBUqxQLYIKDOgLD42P4wvHHXZYr5GtJFHu+79eTJPFlnLiu60YUxLpCRNwSywD7hc98/t0nfPFLZyfNECPrBkG0hcMFPMcFsYCgDNAGVmlYa9ve5my8GbYmjU4phSNEu/AnqyE3xqSCKDXqY+N49jP3wu4773abYFwCacKM1aqdYqiU4mEY5oG0B1uiEtcC+Oo3Tj0Xvod8pYTB0RFok4YsO2vVu9g0eMLXs2fonBCyvy3SdE+tNZRSMNYiSmLUGw1YStC/aAHOPvecZ1z4m4s+5XhuVAsaFeE6oXCduF6t9TLGjGBcE20oJ8TKOPKPOOzww4/70pd+PLx2LerVKoixaIxXoeIEKozhOS4cx4EnnA0cUFvjGl5GMbTWcF13Ul2AtRaUEERBiOZ4Db/+5fm7CkKs1ppHQZgnjGrqCJkkiRPLxOGcqyyZRkrpaq25hGIXX/K7l8AVIJSib6AfzBGIZYIkjJBzvS19+ts9tqiwz8fb3ik0nUpyuu8RQtpFHIwxJFqhHjShrUGppwI4HB876ohvPrRm1e7CdUOplQCAYrk0KuPEtdoQ2tLFnuOEeeEFR3388MO+94PTvssIRbNaQ3+5Bz2lMgr5PKANkig1VfOeP+M5bi3I2Gccx4FqMbomSQKjNDihWLtiBV5z4IHjixcsemh8fLzfcZzEy/lN2gq7OY6TUEq11qlnPooi3+E8cV0/WLly5VPWPfwQ+pcsRjVoIDET98EYA9a6svPJiJsp4tHFxmGb0+xZxlyGdn49UtOeEALGWBrbbdVnS6UQJwl22m1XjNar+PzxX7o8NkqAMxXLxEmSxBGuE2spHSa4ioIwzykz1mjKQO3HP/yxT37p2C98R8cS9bFxOJRBgGJ8ZBSlfAGe40JrvUH643TpkFsSnuPCagMjU62elfl6npfGw3N5fPPUbxwQhUGhUqkMA6nJrpTiyqQCLhjXjKWMftZaymn691e+9tULnL5eFCtlNIMAtUYdyqRVdBkdWBdbFltE2B+tRp/3cTt6eltrwRhrp7nWgyZCI7F452W44ILz9vjtZZceoWFprdHocRwnSaLYY5xLqw3xcn7TGEMy3nMDQz72oY9++qsnf/lb9bEqxgaHEUcRdlm2E5SUgDbbxMOcrZ2TJIHDOCilyOfzKBaLGB4cwvOftzfynl/nlCmjNAuCoEAIMWBMg1CbGM0yoVeJFEKIGADqQb18+R//sCdzBMbrNYicB+aINFW29ZvTOee29ijFEw3bjGZ/NM+EMaZd0OI4Tsozbw1q9TrylRL8/l4cdsThX3nwkYefVqn0DCZKCsdzIxBitUyplowxLI7T2DJB2mnmYx/4yOfO/OkZn6utXIWC6yOOIlTHxtMJxWzdVNXEAkYquFy0K/wIIcjn84iaAWy9jpNOOul1CxYseMTzvFBK6TqOEzHGjIElzSgoUEJNVphhjGGUUh1rxW+57daXRkmCfKGAWrMB5ghwIUAZaztQuzXsWx6Pq7BvLo2egRAyYda3NHznGr534QAGR0ewYPEixM0GPvv5Y/7aTMI8ZVwZY4i1lnLPjZv1RtkYQ/N+rmGsoVEctYQe9lUvf8UvfnjmWV956P4HsH7NWlSKJcDadhuqrVrgCZlk/QApO83g4CCese++2Hmnne4UlKs4jHJJknhJkni1oFkyAPG8XNN03D3HcyNKqW02m+XTTz/9e/HoKAqFAlzXRZwk6b1uVQ92RioeC7biS7pNYavS7LMJynRzQOfEkXWAsdaCtXrAEUIgpUzLUwlBMwiQLxURKYm+HXfAn/58xcDPzjrzq2ES5ZphUMwe5nyxUHUcJ1FGUwrYnOs3rdVUydjtK/YMvecd7zz5xONPOJvo1DsvgwiCUDAzkXraeS6PNSnk0db7zwZLADCalq4CYITCIQwmSmDjBO9++ztOWzyw6GELC8qZLBQKY7lcrkEp1QzEGKMYAazDU2ddHMceABSLpdFbb7ttaXmHpRiv1+A4DqwxEEJMsrCoeOzkIFve27FlIe2mcU+2eeMfDwfSfGrAp8uw6uzZTQAQM5Ee25kqSy1ACQGshVYK0AaUM4BRJFYDgmG0Op52fKUEXiGPM39x9uH1oFl2fb/JOVdSSpEkiQMAnDJjrSWJTFwKYnPciVxCjGuIPeaoT37o04cf+bt4aARMWxCp4QkHVmlwytoaNExiMEdAtrzT8635n67ef2NgCBBqCea7IIzCJBL9uSJII8LuO+yM5+z5zH8wwAhCrRBCZpNTwfObghDrMyEFoTZr/mAZ1bG19MLfX/yJVevXgomUs45oA4+JlG++pdEtAZTRACVpC+058ipmuv+TnqU5nKFbi1O0E1mLspnQXuoQAgtApZwSxFq7gVLe6uvZZ8N8Hub5lIpO93BkD1QzCuH6HkAIqOBgguOuW2/B175x6jnaGjoyNrpQCCEzx1wsE0cwrjnn0qFMyzjxAcAVTuISZj515Cc+8qEPf/Tm4TXrsMPCxdBxAt9x4fK0cw3nHOVyGdXxcXje/OPM09X9z/cazQbuuwiiMLV8GMfI+iGMD41gv72ff+dLXrD/bwWZ+LXpHiSjNBMi1ezKaF4NapW/XX3VO5JaDf39/RuMPztCN3T22LEplzBbjbA/HrA27TEWq5Rzrn/hAni9vbjiiitetvz++55TKJVGACB7oDOrx6FMK6OpECJWiRRaaxolsVsulkc+9pGPfvJZz9wLt970X+QdDwwEMkkgKIOUMmVspRTmUTioNpdwWJVaF1prEJNGKxYsWIC3vvWt38A8TEXK05TZZhgUXOFGpVxpfGRkZAnyOQyNjnQFeivHdiPshgC+70NrnTaKiCMEYYhlO++EdUOD+PIpX/k1pUw3ojQNVBlNOeeJ1CqlBTKWUs60MpozxgznXMZxlPu/PZ95zbGfO+bwopfDujVrAaXhUp6uXa1FvdFAvljYJO2lNjZBR8YJysUSPJEyyDZqNey0bBle8bKXn6O1nnNRnfVyy0JuN95042tu/Pe/lpbK5YmQJyYmqq7wb13YboQdmOCRyxXykEphtDoOSwAiOH578cXLLrrkt0c7rhuGMnGTJPEE4xomXS9RSrUxhnieFwLpep4RYgQh9pUHvOyXXznp5O9QqTE+PArBORilcF03bbbwGB10mzJ7LPNnyDBCHEVwHQecMhz8moPOJCBwhTMnE422hmqtqcOFNDDkyr/+9b3rV6xALpdL15ld4d6qsV0Ju9YahKYeaSo4Ci3PfK6Qh5P38bVvnPqtZpzmggvXDZXR7UIhYwxLVDsGT4wxxHe9UEopKGDf+453nfS5T3/mgqhaw+Dqtch5PlQiJ3VZ2dKgFtBSgdg0T37JkiV4+9vffkozaJZimczZ7I4QYqv1Wp+ylmhYunr16j1IqQQ/n2vXBjzWia2LzY/tStgzTRsEAUAJKGNoRiECGSNfLuH2u+/Emb84+yvSaA4QWGsJY8xoram1lniOm3Yr7fB0CiFkzvGCvOs1P3v0pz74+te9fn1UbwBKQ8UJrDFg6bHmPc7peO42hQBxylApFFHM5VEbr2K/fV9we1+lZ71gTHZqdmkNmS7cI6V0GWNKG83uueeefa6//vq9MsdjqacyyZlkyPzr1rt4fLDdCDu1qRmvtW6n0YZJDCo4nJyPYm8Flf4+nPTVrxxRbdR7E6u4nUjM4UIIGSWxq6wlURS1q17iZpBngiurDROMyVNOPPngRQsXYXT9UOqZpxwqkfC3cNUXsUDO9ZBEMaojo/BdD0d/4hMfdhwnynl+kIUbZwPnPCkXS2PWWrL8vnufe99996JUKSOSySRCzu5afevEo65nn0nrzGfb0iCtGDxjDGESg7SSTGIlUW02UOgpozo6guNOPOESRrgmhJqxalr9FUWRn2n2bN0OAI7nB1Zb4nhuJBjXOyxZet/ZP/v524NqDWNDw8g5Lsp+HtTYNH7eymJTSsEYk/ZUa5n6U6/Tpq76CoMADATB2Dh84eBJu+52KydMS60YpXTGovNs2SKEkM04yhFG9bp163YBSbv0xEkCbQ2k0Rv0HbDWdnPgNwM2az37E2G2nomtJROmSEn077wMZ/7i7OetWPngns0kzBdL5ZF6vV5pO+bIzI9tdWx8oJwvVA/Y7yUXff973/+6qTXADTA+OAyBtLwUQJtsIyvJzSrmNjd6i2VwEDAu8OmjP3maS4WMwqAgGNeEkDkZJqRWzHXc8J577tnnvPPPP6pn4UI0ozC9fi1lMZVkpIutB9uNGZ9hOoHXtDWZMQpwBmiJzxx7zJVM8CTRUng5v95sNovTHY+wCeEv91SGAEBryV/98lec/aIXH6BXPfAQ+golmCgBJaSd/ccYA6UUxhhoa9Lsso4xzVTHvzHnLZMEQa0BXavj/e9573FxHOV812sCqfNtrmNkmVz1oFm56brrUC6X0Ww2Ya0Fd51J59A65iYYeRebCtuVsHemoQKpEGWbpmn/91gmKC9ZjL/+/e8L//b3v7+LMaEE4zqfz9dnPG5L4JMozReXceLvsmTZ8q+e/OUDy14OYbUOnwkIxttttoAJk34+S6hNIfC+44JTiv1f+jKUc8Vxh/OEMWaSKPastbOahQDgcCG10Wx4eHgpCCC1avP9ZenBpJXqiY52Rl1sHdhuhH26ApVOWKT938EZgiRGsaeMU7/1zTOrQa0SymRevZ8cz40AIOd5DQLgmU/d84bDD/34b8dXr0Mpl09565BmsmXZbJP6ek2j0TfVUpcAaNTqGBsZxZGHH3F4EDRLDheyUatXHM+NMkKKTkznka/Wa32X/P7SI2ghTRQqFApphKNlzlt0BXxrxXYj7J2YpN07nYgACKPwcj5iJfGf/96ESy655CjORZJl1s2GOI69KIp8wbjmhNii6zePOfpTH9h3n31x/133wBozqb7btP7PNPxc2Fi/ydDQEPKej2c961l/c1030FrTQqk4DgBWT3/0TOCzUCNjTP3hD394ZrmnAkopoigCZQyc8xmLT7Jr3XXSbVlsV8KeVc1Nt243JG0JzTkHZQyMcxDGcMWf//zB8Wat13O9YK7ju64bZY48KaWI49gr5PL1r5305bfvtGQHRFHUbprYZsPFhppwqkbfVJEMThne9c53Xr+gr3+Vx4VUKm23bBIpoiiaezKTibNq1ao9hgYHUSgUQClFGIaw1kJ4bjpugq2y4qyL7UzYM8ykIX0/1eiJVuCuAyfn4eLLLt3hkst+f5h+FGXVQRAUhBDSdd0oiWLvxQe85NfFfAE6iEEt4LY6xQJpN5up5juZuj1GjZj5KJhJNzU2hle94pVn51y/2QyDguu6UbPeKFNHSD+fa0x3DEEmEoiCJM5d969/vh4EMAAUsRA5r93SmpC0hDMbdzaGdgfZLSz/j6bV9tZCeLkpf5YCaId+sp7n2Ta1Z/TGYkvH4adqzEyQMmEwxrQ1bhBHWLBkMRA18bsr/vCxEIpXw2YxSyuVWrEoiV0AyDjUM+RyE4LDHRFrrel//vUvTmIJGkok9SZyvo9YJhC+h1hJUMFhkVodzABCpxszAMtq+QmBpRO12ll9NAVpE22Cpaa1YBzQBh7lcAlDXG8iX+nFTkt2uDcMmsW8n44xXyxUs4QaSqmNktgVhNpsA9KiIGkNkTD05+f+4nO8VEBoFRQFNAEC2UqoMSZdqhibbtOUGW9O6NbEqaxp/20I2tfMEw5kFMPjAv2VHuQ9H0kYob+nF6V8AWhFSjQsTGuvYSHJxN+ZQ/WxbAbpNhPaMmYtCACeyqCdLiy6Tdezb25kD9vUGbrzX0YptNbtOHikJbwdd8Bfrvrb4suv+ONHqOBSGcPrzUZJMK49x42V0TTjUJ8OlFKbcdJ/9uhPndcYGUN/pRfjo2Mol8sI4wiEsza5BTCZqGNqL/rOuzfV4ZiNPUth1UohqDeQdz3EzQDve+e7b3zWM555TTFfqLWr+QBQztqJ+1nikDKaJiolqkgZZAn8XK5+9/LlUFYjVywglAk0RVrh1zGeqZpycwp6Z4Wd6WDIEZQh53owUkEnEp7jYnj9IIquD4cw1EbGUBsbx6te/op7TzzhhA/vtGxZg3VMnFsTEUYnz8DGYLsR9vnAWoskScAYA2MMSiksWrQIamgI55xzzomccZl3vcDz0th0HMdeRqUspRRGaWaUZjOFsD70gQ9+ft/nP9+seuQRCMpALOBwAZUkYB3TTubVzspF5yss1to25x6lFD3lCkrFYkp1XW/gOc95zl+AVJA74+qcMiO1Yp0TgNaaZ9mVAKCtZg8//PCe4cgIiuVy2wIihCBJNiyY25y58JO652JC4PP5PGq1Gkr5AuIwwuj6IfSXe1B0fYwPDmPHBYvgGILa4Ah223EnfOuUr33xzNN+tte6NWt3W7FiRaFz7J0TbSfd2LaM7U7YZ+W5I2SSKZ8kCaIowoKnPAV///vfe6+/4fo31hr1CiHExjJxXNeNRkdHFwIThBezYfHAgpVHHXHkocHgEEySUlAzSkEMNiBlnGmNSKZ8pvNzVPB2ok6SJG1hXLNmDWguh0qlMlhvNkpKKZFNUh3nbgXjGkgdcYQQm31GGU2VUuKsc35xMjwXPT09qFaraaovoYiCIKUDm8c13lTotHKyv8MwhO+40FIh7/koF4pojlWhwxiLK30wQYw1dy/HGw486K5fnPHzPd/6xjd/56pr/vr2b3/jm8c0641JAp5ZKaxj29ax3Qn7dGibzJS289Sz3O5qtYpSqQTVbOD73//+6ZmguMJJGo1Gube3dz2Qhq4IIYYQYmZaS0VJ7L70xS+54KUHviaprlwFYiySZohCPp+WnmJyr/fOdN5snLMhSRIQQtqmbBzHIISgPl7Fa19z0LpnPvOZ/yjmC7XMVE+UFBkPfKfwW2tJRiyZKNk6Xze66KKLDoYjYKxFM5wITgjXnZNBdnM5uDr9PVpr+K6HRrWGvOcj57iwsURfoYzBh1dh9X0r8I1vfPvnXz3x5IOXLlz04P33LH/el086+az1q1djYGBg0nE7HXeZZt/WQ4fblbBP7SQzVSS1TtsgSSlhaRoic30PgyPDGFi2DL//zW/6h4aGdhwdHxuQWrFCoVAFUkGXUrqEUUvYzHrNc9xYMC6P+dzn3p3r7cPI+kF4XKQsr8mGhsG8zfe2X2fCjM8KbCilQBDgOc95zl92XrbznZ3fo5TqTiHPBL9zMojj2AfSRhnjtSqEEIjjGLlcDlqnhS+FQqFNDDJVIDb1en1S0tGUYxf8HOIgbcXVGK8iqQegyuDh5feh6Po4+4yfn/zh933g2B0XLn4QUvOf//SMb9x7z3LsuvvuadnzFAcoIQQMBLS139axXQk7sKGGmSSa2kyKQFhr262RiuUS+ndYiifvscd/S+XKcGbyhmGYJ4zaLHtuLjBCzP4v2O/it7zpzbeZWgM+d9J6d23apuN8Qj7TaZlcLtcWeKs0jFSoj1cBIbBw4cKHgNS6yD4/1ZSfCq015zzt5LpixYq9fN+HX8hDWQPX86CtaXd92ZKdWklrjZ20GG3zrgcTSxQ8HyZKUPEL+NF3v//Z9737PSdUensGoyjyzzvvvON+9tOfPi9XyMMCGKuOT7Kqpk4k276ob4fCPhsyTZg1I2w0m4jjGJXeHoyMjyGREm4hjzvuvvMFHZllbSfWTFloGZIkcVzhJBzUHPiKV55VKFcQNZoo5vIwLQaZuTATrbQhacMHpVS7yIYQAsE4nrfvvjj4oIN+TJBmwHV+TxlNs3BiJvzt/zlPfNcLoyR2/3fXnS9sBAEcx5nkE+Cco9lspjz9M4x/c5nwbVMb6XURlEElEmGjid5SGUNr1+GFez8/uOGaa599yCGHfAM2FeGrr/nH2z7+0Y98OlcuoVguYdXaNegZ6IduhRL1NEuobdyCBwBQxpjCdt4/u61RTdqzLeu37roujLVoNJvgQqB34QAUsfjwxz56HUAQKSlc142sNsRqQ2Yz4YGJyjIC4LUHHXz6619z8D1jQyNIghCecNLYdJY623IWaq3Tlk1Kz+n46mzHbLSG6zgYWbkKy3bY8aGeclqRl1kkGTL/Q+dr2f+CcR0lscsYUxdccMEXgihEnCQQrgON9BrFcQzP8x4XzR4r2SYNNVqDUQorFQQoqLbIez76yhXUx6p48K578PEPf/SKP/7+svzuu+9+i4wTN5bSC8Mwf9hRR55VWbwI+XIJo7Uq3JyPWtiE6eAUMB0Cr0kawyeMbvEwXIbtpj/7loAhQK3RQN/CBVg7uB4rVj/8VFBilbWkETTLcwk6kFoBcRx7nBDrUSHf8853ncQs4BCGRQML2k7B1mfbTq9s8pkOk3rVt/YZE4+RCnAc7LHbk242xjyqex3GKRsP51wKxvW6desWUUph6YbPV9agYzZsCs2Yy+UwunYtisUicq4HFcao5IuwUsFIBdkKt8nxKn70k5989csnnXww0GpC6Tqxl/Obx55w3GUPrVmFfKUEN+/DK+bRTCIQSicJeTZmM4NZvy1iuxb2udImzZQZPlcqgHsu1g4P4tRvf+ssQwjCJMo5nhvMVR4KAIwx47rp2l4msbffvi+45CX77R89cNfdGB4amsiS6xR4C8CkLa3mguM4kFIiidKMNiklFi5ciJe8+MW/duncocFO0knbMnk5ZaZar/VUq1UwwQFKNuDA7yzT3ZxhtyRJ4FcqiIMwjV4Yi0a1hqLro+LnQRKNxqo1+MV553/uzW9803eVUgJIG1oAwPmX/vYTP7vg3AN43gf1HNTiECAkzeufpRDpiUDcAmznwv5oYJGac4oB/UsW4cqr/r53mES+43gh40IGUViY6xidSSvWWuIJNzrui196i+v5KOUL7bV2J3sNaRFezNYCqq2JOgprrDYYGRnBgv4BPOdZz76SYHaWHSBdz2ce+ZznB0DaEOLGG2987fDwMIQQE9ZGKw21Mx10prHZjr83BpRS5FqhNWIs+io9oMYibgSIag2sW34ffnnhRZ8+5E1v+VYpXxgTQsSxTBzP88KajPyTvnbKd6xg6F2yEDEMEq1QazaQy+UmtZae1E1oE419a0BX2DE3+2lm3jXiEAoWhhI88sB9+Nq3vvELCyBMolwhNzO5RQbBuM60Z87zgzBoFp+6x5P/86IX7hesfPAhUBDwVs17FspihALWpts042r/jVTzcc6Rz+dTga9WsWzZsqFirli18zCkp3rngyjMAcDf/va39wyuWgXOOUBIO0ccwKToRYbNJReMMYwMDqK/ty/Ncw8j9OSKIFIjL1xc+JuLP/H2N7zl2wLUMEKN1ppTLqS0lnzu2M//5Z47b0dpYT8iLQFGkSsWoEwatehMqOl0/GWvb+vZc0BX2OcNS1KOOmUNyr09KC1ZjOv/+c83NOJmEYzqxGg21zGUtUQZw7P1cDFfqFVK5aHvffe7+4pWkUaWqgtrgVYf9bk0Z4bO7DmlFEi5jNe85jU/BYBGo9Ezr/Nsme+tjjgy7+caa9eu3RWuA8JZe5mRcc1lOfHA5hcIKSW8fB6jo6NwucBApRcP/+8OeJTjnDPOfNPBrz7wDJ0kLifEEmuhjOaNOCgMVkcWXXXDdfuhVISChYKFpkCiJDzPSyMYIBtkzD1RhDzDdi3sU2/mXK2WvZyPII5Qa9TRDALcevtt5JLLfn+Yw5xkvg4w13FDIM2rV0rxRqPRs+uyXe943vOeZxu1GhgI3FZGWub4mtrVdcbzaX0nSRJIKTHQ14+DDjroJwAwX0LJzpx5hwupjKbDw8M79PT2tstyp04+j5eHOkvmWbRwIaIwxB3/vRn77P8iXHDOL1+33/P3vTTn+QGnTGUEIq5wI8d1w1NO/fp599x6C7xiAYGMwTwHURQhiiI4XIARCm5Ju/pxPiWw2yLmLexbYoabrqZ4S66dms0mCKOQSmHB4kUIxsdw7fXXvdkCAJ37cZBKOkor7rte6LpuxDlXed+vJyp2Tznp5INQb4JpizxzUjZam4Z8LMEGZI7TxYCTOIbHBIquD2EAKI1FlYHVzXqtp5DL1eYan2B8Ukad1IrdctttB9xz771OFMdpOJBM9r535sRP58XelFjSOwChgajWwODqtXjB81+AE7943Hv2ed7z/tjJped5XhgksWcAcv5Fvz7mh6f94IDeZTumrbOlRBAEiOMY+Xy+nYREpsnt31q0+ibrz04IsWgVTGSZUFka5HR4NP3Fp26O47TTOY0xsNrA4WkyhtWmHSfOaocTKcGFgLJmg0qw6YT/0c7Is00m1lrATGzWWgghIISApQSNoAl/oB+/u+z3z/77Df94S6xkOzPNJopbbYlJpFBJWiYqtWK+cGKPT/aKU0o1UYbtufuT//2Mp++FYHAUphaAxgoO43B9DyExCKDbXVbaefOYnDefowJ5KqCqTSRjdbzhFQfeHDfq5aKfq0GZOZcZAKCl4ipJ8+EJZeamm//7ygcfegA9C/onfqvFfcAJnaCcavV60zQltTAd9d/Z2jerFZ/pfiVRjEIujzAM27X5iVZQ1iDn+XCUhRytQY7U8JK99zU/+u7393v1S1/+S8G4lnHiOp4bZeW6VAh5z4p7n/2TM356MggB4QwMBJxQCMra+QhSKxBG289Y9uyZjr1pTbjTWTOPapvyPM5Y+46UmlvPEiHYqHr2x8MMq9Vq8H2/nd3l+z6azSYcxtsZZDJO0rVTa+0aJTGstXDd6TkfZ+M363xvY80wYgHP8+A4DsIwhFQKxUoZgYxx9/J79nGEGzXDIPXIM6ZhDKWOkFnzhc5kls4wHadpR1iPifiUE0/+f2MrV2Og3IOdlu6AZqOB0eo4RM4D8yY3bLGYrN2pBYzWCGp19Fd6ICjDB97z3uM8xw2FEHJq5tx0sNoQlSQud4SM45Qpd+Wa1XtQ30eQxJM09Xwm0Tl/b4r2L5VKGBkZmdC4iUTO9eB5HoJaHWG1jrjaQMnL4dtfPfWl//e0p19vjCFJFHvCdeIoCPPKaC6tIZGK3RNOPunim669Fjs9eXfE05ThTjeWzjFtDbH1TWlc0Mwhs7mF3RLAL+QRK4l6PXVcx3EMBgJGKQr5PCqFIqixsImCCmPkHBcO46AgqI2ObeAdnbqenbpN/ezGIooiSCnBGIPv+6lGkBJnnXXWJ1c8vOLpGfsLAITNZgkAKGdaylS7A9On1PrCiR3HiXbcccd7wDlWr16NerUGznnbgWTk3I0hs2SaIAigtcaznvWsv2YZfvNJ+iGMWsdxotaxVKKlWLl61R59CwZQKpXmeZVmxnT3oTNpRWoFSwDPcQFjwSlD2AzgE46BSi8G162H67o488wz373bbrvdCqQaLAzDIgAI1wlbJN24Z/nyvX936SU7lpYuQZjEcHzvCRE+2xhQay3NzPjNjUa9DkIpCuUScp6POAhRKhYRNgPEjQAj6wZhYomeUhm+cEC1hVUapVwehWJxg4cl0y5TH6BsUuj8m0zzuUcLzjmklBAild3x8XH0L1iAO26/HaNjY4uUtURrTQkjNlvDW21INqFmmPo/ALiMq6c/dc8bvvClL10cNQNEUYSc58MTDoxUM3aBnXROxiKXy7VrzYEJK2KuvP32WNMYPbEEdvny5XvffvvtT9Nag/J5rQIeFSaxzBAgkknKA9hSAg5lcAkDMRajg0MoF4r4wXe/97mXvuSA8/O+X4+iyI+iyC/3VIaq1WpfLBOPMa4iK8XLX/XKqxzPQ99AP3r7+hBE4eyD2Q6QavbHSdj9fB5MpIUTSZKgt6cHnDL0lsrQcYJKrgBqLKB0u12SiSVsokCU2WCNt4HwY3KMd1N7UrOkl4zcgnOeLi+0wu9+f+kRo9WxBWGcsrTmWhTNSZL4U/uoEULsdBl3YRTm99xzz+vDRgOqRW4RBSHy+fy8GkMqpdLKL8aw1157wXPcWGvNCaPW6jSLbDYQRi3lTFtrqWBcP/LII0+74847EcukHfffWGxQAtuxOY6TFvPECWAtqLboKZZQHxxBc6yKE487/jsHverVPxOEWgpipZSu53lhEASFcrk8YgmBAciRRx11Y2N0BPliAcoarF63FpVKZZOMf1vG42bGAwBhFLXBQZRKJVBKsf6RR7D7rruNXfXXvy357je/feyTdt4FHncQjtfBQeAyjpzrQVAGj4t55V93fmRTr7mUUm3tLo1GuVLBWK0KXi7hBz887aCxWnXA8VLKaaM0s9oQ1/cCzrnKkmlmM6d91w2e8bQ9r3/ZK16RJEkC13FALVLLp9UltROTkj8sUMylyTRJGOEtb3nLd4CJqjzqzJ0um4FyppW1pBEGRR00Ue7pARVzzhWzH3PKpNt2uHaY8abVFstzXRBlIAhFY2QcUa2Bzx39qYvf/673nFAplUeNMSQMw0KxWBwPwzCfy+Ua0hriOG74r5v//eor//63Z/XttAxeMQ9CKXKFPIaGhzdq/E8EtM34x+XHKIXTU0G1VkOSJMj39uLqv/6154c/OO1Hb37jG7975eV/EScdd/zxT919DzTGa1i3cjWosWAWCBrNDUzxmbzpndpiUxYxMJKGwxIlEccxwjCE53lYtsvOkFGEG2785+sIoabFGe8bYyalx3Zch0me0kzLc8rMLjvtfMfLX/qyXzbWr0dQb8B1HCgpkc/l5pzscrlcWokWBHjh8/e9NEpi11pLZTy/jjZJFHtap+myBpasWrN6dxDA9T1IpTZ7maeUEg4X4JSBg0AFEYQB3n3I2/93wue/eEje9RoAYLVhnuOGLS4BpawliZKuAchXvv6189YMrodwUxLMofFR1BsN5IqFrcLhtiXxuHnjDUk5wggh8Dwv7bziuFi6bBm+/bWvv+Hwjx928/qhtcve87Z3nnLxRb8Z+NbXTz1ul512RnV4FFEzwEBP78Sgp3nqOjWEphPNGvWUkN3GIMtMKxQKKJZLGKuOo1guoRkEgOA459xzT6hHzZIQQjqeG2QJKkmSOJ7jxjOtmzPBN8YQQoh9ylOe8q8FOy5LmXKEA05oatp2oPNA2XImjiLUqzUI14XneU3PceMoivLCdeIsBDgbhBAxY8w0w6BgQbBq9eo9kM/DwCKSs3uzHw1mWlb5nocwDBEHITgoxodG8MynPE1+9+vfeAkHMYwxI+PEZYIrJrjyfb/pOW7cCJslzp3kFxece9w1111b8XI+NCyaUYh8odBmnt3ekdazPwrNvjG92SlNY5yc83brI845FixZggsuuOApxxxzzJUU1FTy5dG3vunN3778kkuf9vnPfPZcGcZY9fAj8F0PjLGUY02qdh11omRbq0ujoaxJ46qCp8Lf4hDfWGSFIGEYpkkZpSKqtRqUNViybEdcde0/RDMMispawhgzUqdVV5xzGUVpiqzVaZ3xdPXGzXqjJ+96wcGves0Z+zz3eUPrHnoYgjLE4bxIcOA4DqrVKgYGBrCgf2BlMwwKuVyuZrUh8wm9EUZtoqRwPb95x913vOCq6645QOR9DI+PpZ1mNwHanPdZb4I0qJxW9oGglMvD4wKD69bB5QLHHfuFQyql8qiVSqgodoXrxACQddUdb9Qrvp+vr1j54J5f/uopxxfLZfj5HAilcH2vzcv3RNPqW31/dk5Zm3gAxiJKYjSbTYASLFi0EH/88xW7fuyIQ2+2APG4Fy1esPCho4448tDf/OrXbyp4Oax78KE0Bg8CzhiiZgBjTNsHQCgFFwKEpllukUzSJA5KNshAe6yYagFlGW4aFvlSCd//wQ9OV1YzZTR1XTdKksQxxrCsLdRsKJZLo0EQFAYH1+/0jKc//dreBQsRBgF6y5VUIJDeh3bqLCbW6wRItb8xOPDAA28uFoujnPOk1Z2VZe2W53F+xsKiGQal+x54AMwRyJeKoIxt9DPQblXNGYxUSOIYBIAjBHyRZg2OD43AKA0TS1x28SVvff5z9/5TMF7roUwoJpzEtCwU3/fTJhf5QjU2ifjDn6/40NDYKLjnIF8uQRqNRrMJQ5Ca9I/TUnVrxuOWG09tK7VSm/ZN11qjFjShiEWxpwLLKH5z6e/2OuOcn3+lETWKnHGVZ174gr33ufyO/96y9KgjPvHHkYdXYvDhR7B0wSIU/BwKfg5RELb7hAMTNeE2/addirmx6Kzw6qxzN9ZCWoMgCnHery44GIRatIj9KU2rr7KuK7MhCcKcw0W8oL9/5fvf+74vVUqltJeaMSlbzRwdR6SUMM0mXv3qV/+MM64YY4oxZiiler65+8YYpozmcZJ48cgwuBDgrjMtacWjRcbFn+UqZM5XmygkzRAO41jQ24ehFQ/ih6ed9tUD9n/Rb4TrxH4uX4dSHAAIpVolUmhraGI0qwb1yn9uuunAE08+6ahEyXRyZzTNfOtopNnF41wIk9VlC5qa4pQxGFjEWiEyCrlSAdQROPLQj33u93+4/FAGZjQ0tdqwSrE0/LUvnfy6X//qwo8tXbgEd996O6xU6fpdG5RbYTslJYzW4IzBdZyUumiePdDndQ5TSjo1bJpqCYtSpYyhkWH8/Zqr3jY2PrZAasU454pSqh3HmXPRK1w35I6QYRgWFy5c+HCxWEQpX4DVZs44O7GAlgrQBosXLnooTmK/HWlh1M4ndx9Ihd0Yw8bGxhYhnwdzBII4gjJ67i/PdlySRmOkVtBaQwgBhwsYpQFtkHM9MAusuuMuvP1971/+ofd+8Itj1fH+qNEsglIDQqxJEpdwZrQ1TDCuCaGmkCtW/3rV399Zr9dQLJcQxTGq9RoIpfDyORBCoJTqCjwe76o3Y9P2OrZVTCE4hO8BjKIeBaCOwKIdl6J/p2U4+StfPuVf//3Xq5WUrsecGNowLWPnDa846Izr/3b1bod96CPXjKxaCxcU/aUKoDQ8JkC1hZGqnQcNbQBtQDdBlfVUx+Akj7+1qPT1QiqFH/7wh6fli4Uxwbg2ZsOkmhkvT5Lm15cKxfGc8ILXv/Z15w2tH4SgDPlcbsaca9ZqWRRFEdBKK25x2NvMu845n3PNroymhDEVycT757//dXCuXIIQIhXQrCBnIyBNS8gdByqRiJoBoDR8x0XRz+Hhu+9F39Id8LlPffr9UsZuT7kynPoaLECJYf4Eg6+0hozWxwf+fct/XvXVr57yVuZ78Av5tKailRqbEYcapds8AdszHjdhJ621NkNacCOlhIEFdwSIw6FgMdasox4GiI3C0MgIPvOZz1w+Ojq6qFar9hccL/SZiImUfKBUGfz210494PTv/eAEHcZ4aPl9KPl5cELhUAaHsDT7LlGA1KDabhLe704LwU553bS2fKmIO++6q0ewNK6tteaO4yRTmz9OB+o4sY5Tc9/AkE8f/ckPCsYBazHeShee8bsWaDQa2POZz0S5UBx1hBNzykzWlnk+kFK6nHEVhmHhiiuuONBaCyY6+Oc3EtkED6CdN1DI5WGlwuqHHkEhX8BZZ/zsAzssXLzC4SIlvfS90GjFjdFMRbEbBWGec54QEFSKleEzzvz516AUli1bhkRKCNeB23LcxnHc7vCzNZBEbmk8rpqdEgLYtMNnVsQhrYEmAARDvlJCIwzg53Lo6evFzbfdiiOPPPLfWW81CmoFFSrv5xpEav7+d7znpAvPu+BVL95v/2Tlbf9DY7wKAYqCnwNnrM1AyltkEBubLjvTcqBdjEIp+vv7IaXERZf89uhqs1HWrcy12Zo/TrpGLa+5SqQnCNdPfvKTMTIygkqlMmdVFZIEe++993+XLFlyP5B6ZBljSrXWu3P+disBJ4jCwt333J02TGiRTG6KRRBpkWtordM8fiflzIdOKyCP+8IXT3/VS195Tk+pMuRQpjM/h7WW0NT/oLyc32SMGQvgquuufuuvfvWrZ/YuWYKxWhWJVu1utllXHwDtis7tHY9rPXsmKIwxOI7TXk8ppUAoTYtkGnUkWsEr5rF4xx1w+Z/+2HvEJz9xQ8bfZuPYtdoSDmKtlOL5ez3nyrNO/+nTP3PMFy5vDo6AaYuS68OlaQFN1hlFaT2tN/nRtI7uLH/t/BhD6gSsB02MN+sYro7h/F9dcGwul695nhfWxqt987pARlPCmUmSxHEdN4yTyD/m0585zEZyfr3GLLD7rrvdUiqURqWSTqvJgyKEmPkQYrrCSRIthdZaQEp4vt92/E03yRE7/X5q8VHns5Px2vu+D5VI1KpVFP089nnOc3H4oYcdaa2mnBArpRSO4yRBo1ninhsba6ltaedQJm6oYu/Ek076FXcEcqUCSuUyKGdIZJrwZClph0pnK9nenkCNMRQtJ9Z88Fhr2YGJNa6yBrrlXHOEgOA87e2tNHr7+xEriZF6FZIBfbvsgDMvOHevy67+63sJI5Y4PCGM2CRJPCuV4ITYZX0LHzr+M8e886ff++Ep1bWDeHj5/cgLF55wwDlHYjQMIwjjCKAElLM2IUTWz3sqk+x0Qk9IGsIjZDKFUYZCuYRyXy/cShGD46N9481aLwCUKuURq9K1syUTGXRT642JSMtgHcdJlEwch/Hkja9+7Y/teA0IE3A74WwircgGI6k3whgDaI2+vr41UkshWmaw1poyxkyUpG2cZkOipOCMq3tXPPB/UDJlXaWpL4ASMm0EAK1e7DCTWXWIBWhr2Zbt4yhKKa5b97qnVEajWoNRCj/50el7URCbPStCCKm1psJ1QgBggqssjZdyJs//9a+O/ee//olcpQQFi2rQSHnfKZlEhJmFaudi+dnWsE32Z+8cDuccsUzAXQeJ0Uishl8ughRzOOJTR5+5Yu2q3YlIiQq8Qr7u5nNN2QxzjFBTyOXrh7zhTd+57m9Xv3zXZTvhvltvg5Iy9VAjbefb09MDKSWiKAIhBNKkMz5rESlm6BT6TmzQEqhzIiPAeL0G7jrwczn8+z//xoW/uegzo7Vqn1WaYp49trXWtBkGhawvHIW1ez3rOVjz8EoAaSRjakSAkLRMGACUUo5gQsZJ7Lfq2A0wwRY7GxwuZKQS9+abb34FSkVYa6GUalf5TcVU7Z05CzOHISGT+5339vamRVBRDEoI1q9bB6ItTjju+M/tvGynuziIcVnqSFRK8SRJ2hGFWCaOspaMVscWWFB8+aunfNEtFeHlc+mE3bLcprPQuqv1FFtc2DuRdRgBJirMgiDAwMAAVt9zNw567cH3NqIwL1wnzrzMymhOBNMyjPxKpTK81157XX357y976jOe/RwMr1wNTzhQUQxIjdp4FZ7jtvnVsywuo3WqubAhWcCj8UA3wwDrhgYRJjFgDR5YsWKvUrE0CkKs1YpnWn2m72damDEmgYkw2Mc+9rFTjUoZUDnnE6wnLW3b1vTpelUBgJTSAVKh6eSDnwvGGHbllVe+J18sQmvdZqydzcHVnhwzrUo7OOnohDVkpIInHLhcQIAiHBrG6w4++JG3vvHN3+FghndWAxpLOkOWhBBrAZTLPUPv/sB7VqwbXI9SqYRavQ5lNCKZTCLz6BzbE0ihbxS2KmFXSrXX8lprEEpRq9XgOA4WPOXJuPvOO/Dmtx8yGKjEsZTaOI49v1ioAYDUWgApacROS3ZcfsO11zn77be/WX3XPegvVeA7qVlvbdpwwWlVlGU9zGdb0823mCZj0xFCoNjXh79dfdWrb7vj9hcFQVCaT9VZ5jnPuqgCAKNMv+pVrzoLrXWzIyaq/7JxtxOIHIEwiX0JzQr5tMOsMYZObe806zk4bnjzzTe3G1p2Ormm2zq7nnairWE7loejwyNY3L8g7ekehliy0y444bjj3yTj2IPRVGtNjUodmtwRUjAuM+EnhJhQxd7akfU73nL7bTuVKhVESQzhuXBdF+VyeVJ9fDaGDJuDE29bw+Mq7DPRFXX2WnMcp11GGkURHNdFvdmA0hrLnvJkXPn3v+W+96PTfqhgKRFph9Hq2PhArpCvWW1IuVgai+Mo54DrP1zy+/wrDzyotvLOexCMVbGgrx9xEELFCXzXg9Umjcm3vLdZ+unU8c6X8JIQgmKxCEJShtjb/vMf/O+uO1+YLxaqWs7tEeect4UyjCOfUaYtLAqFwphfqUDFyaR4cZs3MPM8W4t//OMfb2s2m+UNrv08HHSxVpyC2qjVqLGzdj/LY59adZjBErT52jL+ts7NWguPC4wPDqPg+Rh/4EF889RTD1+2dIflBTfXcNOMP0OsJW3/hrUkieJckiSOAYjD3fhzx37+Lw/cdy+kVsgVC+COwPrBQTSCNNgxtehpOm2/vWKr0uye56Fer8MYk3prW5peG4MgjmAZQe/ihfjuj077f1dff82bJQytBc1SuacypBIpCKM2iiK/4PlNqxXzKE9+9cvzdnjLWw55eGTlajyw/F6UC0V4rotmrQ7fceFwgaiZdifdWEgpoZRKKY+LBRDfw//uvGM/AEiUdGcz4YG0PVS2PPFdL+SE2CRJ/Lyfq3/kwx/+WxSEadjSpO2dGaFtza5h4RYLuOIvf95hvFbtH6+nEQBKqVFK8c5y2xl/nzI9ODa0hPteO4rBOZ/VeTuJs63lFMuEe6ojj1MGaixW3Xk33vPRj9368hcfcL4v3HADWexIQmKMKc65ZJTpq6//x1tuuPGfe3iVMnoW9COMIiil0DvQnzoTOw+BrpBPxVYl7JRSaCmhtU41vOsgkgmYI1AolwDOAJej2mzg6GM+++uR8bFFrp9rjDfqFd4ykz3PC5vNZtHjQrqEGcdSc95Zv9j144cedi23BMwC3JJ2rr6gDBQEVm2YDjrdGn42ZGa8n89BKQXXdXH++ecfePMdt79ovnH2TiRKCs554jpueMghh3w9ajShlUqdjh3NHrO1+8KFCxGNj+P+++9/thAiBiYy5+aTQWcBXHvttW/JjpdZDgxpC6oNPj/FTJ6pujCbLBzKENQa2H3Pp+PIQw87ouwXqyaRLjGGaKm41YZQQg1AYGUaahWuE1NKba1Zr/zlb39978rl98DAIowilHt7EIQhxqrjM/oUnkiNGTcWW5Wwx3GMUit5pFarwfO8tmYI4gj1OIST81HoreDuu+7AO9777odHG+P9+XyhGsaRnyVh5PP5uowTNwzDfMHzmy5h5msnffk1h7zpzf9b+/AjGFk/iGVLd0h7hIUhFg0sQNBobpJcgixVs1avY4dly7Bu/XoMj40uSoxm8+H/Jqk2z5xrwmVcJTJxkyjOIYrSSUmbdkZipyNMWQNwjn/eeONrHceJst+bb7qutpr988YbXyejCNJoaGvanOqz+TQ6KaanOZ92qNJ3XNTHxvHut73j3Cc/aff/MsDmXS/IinWgNAdjGq3ioSwhqVqv9Tz4yMN7/uLccw5asMfu6Onvg/BcDA4PgTkCxWJxk9FmPZFBsws63zj7Y61nn26bLh5vdVpUIlwHURKDOwIGFpQzSKMRJjGIw9G3w1Jcf/VV5FcXXfhZAxDhuJG2qalqtSGc84SRNCMsiWKv5OUaP/vBT5712oNftwrKYN2q1ci7HiA1omYA3ooHZ047INX8mZd+aufS6dDpWCwWi4hlgkK5hN9c/NtPamuoMYaFcoI1Jstsy2qPrTaEUmozD3TO8wOpFaOAfe6znv3XNxzytlVrV61GPpdaDlkqqDQTTQ4Gli7FGWec8Y5as9EjCLVaayqEkHMRTipriYYl//jHPw4o9PSAEII4juE4TnvNPlfVXafDEAAKfg4qTuAwDt/zsOaRVXjNK181/plPfuqDDMRyQmwURb7VhsCCgHPVrFb7CCOWe26c8fkJ1w0vvez3h40MDyHWCpoA9WYDrue1awKyiMQk5yEmzPknmkn/mOrZCSEWZO4S0C19sQxBmhijEoRRBMf3sGT3J+HoT3/qU3fed/feuiXwANCi2iKOl/5vWq17KWAvPOu8nd//7vfcOHL/CjRqdfSVK2iMV9FTnnCA+Y7bzrxq58LPcn06kzUYY6jVamhGIXKFPKRWuOzyy/dZs37dLpQyLbhIEiVFy0RXSZI4syVICMZ1a92avOiF+/0WcQKHMJQLRYRB0BYwyhgaLW6AtQ89iNHR0UXKaBrHca59Tea6xsawWrORTq6UthNgZsqgm4psAjLGwGEcjVo9ZdqxBEkzBAfBxz7y0U8KMO1wESdJ2mGVMGpBiI0ajXKhtzIMpGHIXCE/Plqr9j3w4Iq9TvriF9+e70258Awssu40oCQtae1myM2JrcqMn4qpvHJSKfiFPCwliGUC6ggAFq9/0xv/2YibBWXT5orWWiKVcqxUzErF3BafOwOsNpJ975vf3v+woz91TX1wCEZplPKF1CtPKXQiIeMkrZTL1sRAml8/C0grmkBImqZJCEGsJBzPw9qHHkQzDErKKJ5WyRGrWg6zzBqZLX9dMK4F5Wqfvff+w6IlS9Go1dulu8TYdhycc45yuQwQgoceeXhPEGpzufTcyRy93iwAqZVoNBptD3zGOTC1PdLUe5SBtiwaBgKjNMqFIkwiISjDyOo1OPzQj19x4MtfdbYxmhFrCaXUWG3a3ne/XBwfGxperLWmURLnCGUmVyyOX3vjDa+H76JvwUBKfGFM29IA0B7vBvcE3YSaTsxbs28pdJaRFlo0UISlrDRhEmPB0iVY+cjDOPGkky62hFhlLSGMasdzI6m1kFK6hBGrotitj48PuJRLF0x//ZSvvuIjH/nYjWtWPAiVSBQLBfSVKqCEQEZx2q6K8XZBxXRVX9M1PUiUhF/IgzsCtVoN5Z4K4Hu49rrr3iyN5olKXEaZzpJfsnBbRvk827XYacdld7/ohfutqI6NIQ5C5Dy/zXibJAkopVBGw+/vw8UXX3x09r04jHKYZd2uWu8NDg4ui2XSbkyhVFp73qaQ6oirg06OsWdLGCNTB6KMUu73nHCx5v4H0DewAF/8whcOAYAoCIpKKcE5V4RRK5PEI4xYKxXrGehfyxgzlHMZGSnG6uP9Hz/ssM/7pRJcz4M2BtoYgNF2HL+dSTiP52l7Bs0qnR4PYZ8rzj7n942BabGRKGvaMdTdn74nfvjj0192yWWXHm6RVm0BgOO5ERNpjjhhTPf09AxSYwknxLqUyy8d+4W3fe6zx1w6/MCKtLbaWniO225RlXmiqcWM5BGdyDRMHMdIpARlDNwRAGM4/fTTj3G5GydJ4gFpmAuYaAvVGWPvON9JV2ugt2/NHrvv/t+sXx4wEWtPtAIVHEHLtL/00kufZ6yhURT5nPOEcDarZjcAufmWW14ex3HK7ddqeEgpTfvbzeP5yPjyPOGglC8gCcLUL1Jv4rOf/NRpOSfXDOMwXy6Wxjo58YTrhiaRIqsNaMZRzhJYA0s+/6Uv/pE4HAOLF6Y0Y62lVRYxMMakpCgdVthUjf5Ea738WLHVavapCRsAUKuOo3fBAoAQBFGYris9D0NDQ6j09uC444//7t33L3+u5+caQRTmlFKcCa60TPdAShBhtSGCULu4b8HKI4844tBPfP7YK1bffQ/WrV4DqzR8z4NVGnGY5tBnTipg9lCc1hq+77fbRLmuiyRJ4OVyWPHwQwDSMlKppGM7jqSU4lkO+wbXIaOZJsQyUOtwkXgtn0Kj0QB3nYlQJeeggoMxhmq1iiAIiowxxQRXZgZ2WWXbtSe47rrr3iylBGG0LTyMMXDKJk12M9kIhBDkcrm0rJhQuFzgwbvuxksOfm3wwfd/4Njx2tiA76YhSMF4uy0WYdRSJy18AQDHcUPKhKKUmbPP+Omzewb6ESYxmmHKOZixxWYa3RiTEpV0MSvaV2hrE/apMARgLeFhjKVhOQBrB9ejUCqi0tuLFQ8/hAt/c9FnDCyhnEttTbvSzGpDrNSMO24UNBoVAAiDZrGnXBn6ygknv/YdH/p/d3DKoJWCjJO29sgkgc2xZgcmmkhQmqbjNqMQiVZYuHgR8vk8fvO73xztOE40lQByptDYdI67Pffc87pyuZySMra88Vl3mmYYgFKKfD5tFvG73/3uE0B67lEUzUqeYQHcf//9z87W6Z0x/PkSP0gpwQlFHEYImk0EjSYgHHzyyKM+mhNeWCgUxgCg3QAz+14Hr72yloQq9ixA3vehD9wL38fSHXcAa2VVEs7aS4ZsadHmmrPT9/zrIgUlhBjM82ZuLkxn3k+9SdSmoZzGWMrYkmmvnr5ejNdrsIxgwZLF+PIJx7/18r/86UOaAowL2TJjVcrDRg2MoflyaQwAivlCLQmjPAXsj77zvefvsetuyAkXKorhcoGin2tr+IzpJhsmsRuOmzGGOI7TdNmcj/FaFSAE3HcxNDSIM878+dcJZcZx3ElMsxnBxFwprZwQe+ArX3XmQE8vtFQo+DlA6XbNuVQKllEUeiuIogBnnH3m8UIIKaV0s3ZU0x0zM3uDIMj7vt82la21bYLQTPizaWm6+1XI5SGlhOd5KObyGFm7Dv/vgx/85yte9LILojjMCSpUI2iUXW9yghHnPGnRXRsLC5e7sYam//rPv3cGLFatXZN63O2EMzIT9pmcc11siMe1ZTNp1T5nD1JnLnXn1o7bGttmtiHGIoli+IW0Gku1PPNKa/Cch7GgAXgCKObwi19f8MU169ftEsRhnhBiTZQ4NtE84zKzOo1pG2NIJVeochCT5274jyv/5u2wYBHG1w1BNUMwbdMe5MZCgIKZDdsYdeYNtD3ElKAZBsiXS4itxki9iv6dd8RN/7uNaVhiAEJIR/83Y2mLmHLWpzZJEifHnWS3ZTsPNUbGwA2gwhiecKCtAc25GA3qGG7WkF+yELffezdia2mn3RCpVr94KYVRmjWbzWKjXuuxVtMwDOE4DoIggGwRTGbsrFqqac33zgFrrZHEcTvsViyX8b53vvvEOAn9gptvWFji5/L1bAnDKVOd8X8ZJ64g1MZxmDvyqCNvXLV8OXoG+pFrNaognLU7vTLB24U6Gdfc9oRtsp59LnSaYqTjtQxZWM4QINISC3ZehkvP/+WyS/94+aG+6zc55wmxIGg1V5z6wBpjCLMAAawANV8+4cQ35z0f1fVD4ISm6bWUwWbVX1MEfTa0u9O09rFM8LvLLz0skGFOt8KExhhCOZuUq6usJWoa0560CHJ22nHZ3WEQwKEMlBBEYZg60QBYRmEZBXMdxFLi5v/dcgDlaclsq3mFAlLfAeVM+64XVErl0UajUanX6yCMQXhuu8R4umhEp1bvHKSKE1RKZeR8H/VqDa9/7ev+94ynP/3avOM3jVETrbCmOs5b5yVcJ06UFEmSeDfccMOznb4+FMppz/Yuh9zGY6sX9vkgM6fDKALnHP7SJTj2i1/8xJ333r0PY8wQ34lN1lixQ1g7/xaEWkG52nef51/2ja99/RTX91EbryLv+XAYb9fZT0eOMF1VXJu4ofP3GMXvL7/s40I4sW21hppvKiuQmrtSK/byl7/8nJ6enuy1tj9BKZUWothWZl2S4NJLLz2C0NT5Z6yhpEPOrDYki7/fcccd+4+OjqYtp1w3ddIxlrIKdazhgenXxcS2chG0wfjIKPK+j3cc8ravO9xJmmGzFATBBg3e22feorhbu3btLpRx9fOzzzrlnttvw4JFCzE6NoZSTwVhNL+uOF3MjG1G2Kdq9+ngeR6q9RqW7rADkmYDx5904u8aSdrDG3z69keZMGbrZSOV88H3fOBLJxx3/I+b9Qaa9QYYpXDF9FVxk6IGs1WHWYt8Po+HHnpoDyAlz2y9njZSVLqt+ThJU0k3GCujNo7j3Mte9rJf7rjjjgjDsO2szJhUs/UsKIHwXFx/ww2vB1Ka6Cw1WpmUJMNaS7MWVddff/0bG40GmOAgrezBdrONObIHs9JXz3EhkwTNegMve9nLVrxo//0vYqDGFU5ULpRGKWBpa67c4PoQYPHixQ9Ko/gf/3zFh5DPgTAK7qaOzjCJu8UsG4ltRtinYrr+7BoWjutiaHQEC3fbBZdd8cdFv/39JUcy1400sWRGbrnWMTgh1nPcQFvFjjr0iMM//KEPXTuychUgU27zqSukSYLeebwOkzPzEgNpL7bB4WHccustLwVSszrTrFNN+ekgpRSMMSW4SHK5HBqNRsrtFsdpxlvGpNv63VKljDXr1yFWicspM+1Enpam7/zNex+4/9nSpKyvUspJKbJkhtBsJ8EkAQBtkIQRPMfF61/7uh9ywjSBBQUsrCFkGkHv8HfYIIm9iy65+Oh/XPlnWh7oQz0M0iiM50Dk5u5P38Xs2OaEfTbiQGMMpNFgjkAzjlDoreCr3/rG12pxs2gomdWh0SY6JNRCG0YBnPjF4970hkMOeWR0cAg6Tma0KqY76HQhK2UN1qxZg0svv+zjkUwbPTLGzHw6rAKpye+7XqiNZn19fWNWG3CeJtL4vp99pr3O9jwPjUYDd9111wsSoxltOQWnFN4YZS1pNBoVJjhA0zRfbUy7Ln06B9hUQWcGyLsedCyxz3OeO/7aA1/zUw5qKIhNufSIFS0ePtHBx5c5kqQ1JNLSverqq98O38fCJYvh5H2EKgERHFKpLV6fsa1jmxL2TlGdTmz9fA5BK7btF/LwCnncc89dOPaE4y4HYaZd8jnDQ5PFe13uxEYr1pMvj37jlK+94v/2fAbCenMDttypMC16qNlqupOgiXvuXb63fQxU7KRl2iulnFe+8pVnZd1wHS7ASOpMy8xvpTUSrTBeq+Lqa695a+Yb0EYzSqk1xjDCqDWwRMOQKIlzWaZcp0Muqzg0HcOdTtAJgOHBIQSNBg4+8DU/zQk/IADSBg+GZRPtVEEH0u4uGqBXXPmX95919pnPWrBsB6wdGkwn7HIJtUYducKcPTa6mAPblLADE+b7VFgCVBt1FMolUFegEQYYGh/Fwl12xm8vvWT/+1aueHqnF3g6gc/aAXNCrMOEtFbT3nJl8Lgvfel9SRRt4JCazY8wncAzzsF8H0KI2OFunBXuUErNfGirrLVkdHxswHXc8HUHv/ZHWXlnPp9HEKQJNRYAcyb40uMwxB133flC2krPpS1DJCOzsNaSMAyLQRgWSKtTqyUA4SzNf+8ob5167UjrfmQCX/B8PPOpe+Ij7/9/nyewkEnsURBLQaxKpJguj0Ba054/b/jXja9FEoO0qL6F62B8fBy5YgGNRmOuy9PFHEj7s3ekHm7NmKpRp45YCIFGswnX8yC1woKFC2EIMLxuDT7/pS/+SdpUqymjeRiGBcKoTQtlqCWM2qz1kpRScEKsjBOv6OdrL37Bfhd/+qijLxx98CH0liuwSoNZwBUOdCLBOYdWatZrSAiBlBKFUhG33n77Tvc+cO+zGWFaa02VUoIJrrLY/0zHcBwn6a30DFlYLF64+KHFixeDWEBGMfLeRDKM1jrtZkoIvFIRzSAoKRgqlXQ6M/eMMcQVTjI4Mrx0/fr1ws/n0Gg228KttQYVPOUQ4Kwdbchy87PagbznA8ZieHAILz3ggD9kTjiHi5jzlO+98zyyhh/KWiK1EgYE/7r1plee9p1vv6yy2y4pjbjRkEYjVywgiiJwd+Npw55I2Kz92bdmZBrWGAMhRLsjSKIVhOvAqVRw8623LLn6mn8coqwlzTAsur7XVErxrOY9ajSLzG3RFtuWd94YKpPEy7l+86gjj/zYAa9+TfOhW2+DJxwwQjE+PIJCLg/olChz6pWfaj14+RyYI/DgvctxzfXXvTmIggJjzDieG2UTTes8Zp15BaFWW02XLFyERqPRZsfhfMI4MK3KMOE6WLlm9U4rV618suAicbiQne2jIyXFbbfddsDDq1Je+ixvYTqiRqU1QEgq+K01vO/7CIIARiks7B/A5z93zLuM0UwliccYM0GjWQJStlhKqW00GmVrLVXWkiAO84wJtX50cIdLL/v9YcjnQFlqUVBK2zXr3Qy5TYNtVtink4YsfTJqdR5RRkNpjVJPBWtWrcQPTjvtRyPjowsLheJYLKUnpWznZHuFfF1FsdtxLFvMF2pWa5bEkV/y89XPf+az74HjobdURn1sHKVCES4XaNYbk6qupoNFyiuPFr/7unXrdvE9vxnLxDFKs2yimQuZViSE2Be96EUXZrzu2fl37oUQcF0Xdy+/B7f97/YXm1atgG7RbrecY+aee+7Zp9moz5ohZ4E2BzylFNqadhMJlUgMrVmLI4844odFL1+jgBUsZf7NFfI1KxWzOuWZKxQKVYcL2Wg2yr7rNy0AS4n9yRlnHFQsl0AFhwVAOZu0fNgWLM+tHduksJMZ/s7ypK21aWIIIQiCAExw5HoquPLvfytdfe01hwyNjyx2HDf0fb8ZhmE+iWKv9f12LD4K0q6rhVy+TiyI1Ya9cO/nX3bGj378peU334pyroByvoDa2DgKfi4tkZ0GnRqSc56GkvI53HbbbQdIq5krnCSLfwNztyjKWGIFmD744INP11Iin89Poo2ilKaNGRiF8FzU1q7FnXfd9cJscnNdN+jkY6/Wa32kNWFk452uuQJpUYOZ1m9QStPiFAtw18WHP/zhz9Sb9UraO32CLMNaS2EM1VrzrNIt47VfN7xu2W9+85tPBWEAv5Bvh/naNerGTgpfdvHYsU0Ke4ap2XBZLj1jaUlmFv6K4xj9/f3QRuPb3/3O97Q1NJBRTllLfN9vEkKsUZoRwbXVhnBHSCFEnE0Cvu83PS6kADXvees7T3ne8/bB8Lr1UHECYtLGDVmvs5lgCNqFHH19ffjTn68YuPHGG18LTDgGJ31+BlOeUqqVSUtBn77n069HELZTeYFWfXtH+I0xBhBg/fr1O2XcBZSmvoqsU4wxhtlW6ehcMK0Mvcya4JxjdHQU73rXu27xmBuX8mnBTUaHlUSxRx0hieDa8dwoCIJSVspaCxvlhf2LVn7vB98/qlgqpcw41kyUr2ZMNF1aik2CbVLYJyWwdLjYMwFnrbZR1lr4vo8kSZBIiaXLluFf11yDm/7731dxIWKDNAdduE6cOZFknDZAZIIrSqmWceImSeKEceRTEBs06+Uffv8HBxALjA+PolgoIGwG8Ly5kz6SJIHUCr29vTCNBh544IH/y8zy+cAYQwTjmlNmtNWMghpaKGBsbKxd000pTRlmYJFImRYK9fZieGx0cRzHfiZoxhiWWjIEiZQusqo2TJ/iZglAOhhrNCyiOE7r3K3Bxz/+8SOVnTiXrM02IcR2RhrK5fIIY8xEcZQTQsTLH1j+7JUPPpjy13W0WW6NMWXRJRRWb1+FLpsD25Swz5YuSW3aNRRA25TtrIqKogi9vb3IDfTjLW95y88GhwaXERDbaDbKUkqRJbZwzqUMU8ZT7ggpXCd2HCfxXS+USeyV8sXxpz/1aTcc8+nP/C6JIiRhlBJHkA07pkxFLpeD1hrVahUkn8fg4OBOgnGtpeJRo1l8tNcjkpH/ghe8QMXN5gYMr1lzhyCOkC8WsGLFit1Wr169B2PMxHHsOY4TcspMlES5tWvX7sZbhTTTXfPs9awZJuGs7ZEfHh7Ga9/whpVPffJT/8UJ10EYFI1JWXJVIoVwnThraxU3g3wm+J7rBS5348MOO+zfIAQ9fb3taEI7xp/VqbfuZRcbBzrXGrEzgWLqa1P3jyfaGqjjYRRCADo1Awt+DtZa1IMmHNcFFRyjtXH0L1oIbQ1OPfXUcwCgUiiOU0o1pdQEjWaJOkIK32vXm2chjCRJHIeLmBNiYSx99zvfdfKivgEEtQY4CHLuzJo9i803oxDlSgUKFjYIcPU1/zhk5do1u6Yx5Yka96n5+u3jpMkwBAAYYZoSYl52wAHnoUWdZZQGQUqB7bopm00YhrCU4L4HV2D12jW7ASnfHWPMBEnsDY4ML73/wRU76iltq4EJuu9sTNYYIAghQEG1TUNuI2P41BFHfVSGYd4oKUq5fI1Sao3SjDtCGqWZ63uBVZq6+Vwzi/Mrq1lsEnHrnf9DecFAylOf3UlGJ9buE/ch3U8ZYxfzB7XWUhDSXnPOppk6k0mm28+nR/tsmKl5YJsH3E7uI6ZaW/Z/omRqxoMgSZKUcdURiJWEsgajzToiq9C3YACn/+hHLxxav24nGSculOZWa+b7fj0TJtWyebIsL865tCQNVTnCiffYZbdbv/jZY75mwximGSFqNOHQ1EGYZdJppC2POEsZcPx8DsPVMUAwLHjK7vjrn//krRsbXhop6RJGdRbvJ2z6/u2d4yHWEJ870Vtf/8bvYbwGri0cysAtASc09Sdwht6BfmgC1EaGUAub5XoYFHK5XCPWijPhJP+99ZaX33HP3ciVi21vO1qEkm2WHptuDmGAAWSticXlXjTWDuHpez0bC/Llob5ccdwXE74HQlLegGwPQqyVqV/EGEMMAb72zW+ck5iUj6AaNqGsSe9pi+gys1K01mCCT3IcZpmKnUKf8dxn6b1aa0gp289H6/q16bGFEBBCoNnKLdiW8Njr2adp7TMV2TXt7Mc93f7xwExNJ2b7vCFpbjp1BIjg8HI5fPnLX74obS/ENJ2o87ZZVtcGHVwItYwxJZPYE4Tag1716p/t/aznQAYR4kbQfkCzHmmU0nSd3nqwwjAEcwSMtUiMBjwXq9at3U3TlMZ5Pufe5qSjzLQ46WJwAZVIUG0n1Q5ordvEnOAMg4ODy3zPbyqbFgVppJVwOkmQmfFTNWbnv1GjiVK+iILjIWmRe7zjTW8978m77HZrs1rrmXPwlBoZRj6l1BIQ+7tLLzlEEQvLKfKFwrTdVx/NY1UqldCMwlR4BUc+n4fje+2QbAbXddsMutn3tofQHs1ypjfmZOcyq7aGXluWALliAdoaxDKB8Fycfc45z12+fPlziWC63mj0zDXGlMKJtJlgFy1esuJDH/rQl+I4huu67XVz1uCREJJONNaCcY5Et2ifdVp3Ds7x17/+9b1xHPuZp/xRnRMsCCG2d+FCjI2NpcfsaGoxifPdcXDTTTe9OiufzSwyrTVHkkBwni4B5pCuTGuOjYwibDTw1Kc+9Z+EEJsrFMbnHLBSPKtrP+e8c4+/+5570NfXB0IIms3ZW+Fl4+VmwtJod/9tPX+JVqCMwcvnoLTGyPgYGo0GZMtSAFInaZKkHINJkrS1esZX8EQGbXVP2S5mtjCOIJVCua8XvQsGEERNnPzVU35Va9QrpUp5pFOrT/f9pEXpJBjXsUwcC4sDDz7ox/vvv3/YbDbhcNGmXVZKAS1mWjAKaXQ7XKVU2iaacIbf/va3ByRJ4mUEE48GglDrO27wtCc/BSaK24LeybqadYsRrotrrv7HswaHh5YmSgpKqWaEaZlRW89AqNkp+wMDA3C5gGhZLi99xSvki170oosoZ3ouznsAAGeq3Ne7XllL/vSnP32YtEzqIAgmZf9tMIbW3WBmYpu6LLQA4iRBFEUw1sJxHBRLJfT29bV7BmYWV7Ys9H2//fd8CEW3dWyUZt8WNHonCoUCYiUxXq8hMQpLdtsVf/r7lbtdd+M/X6+sJbMJOgAYYygnxGYtkAkIioXi2Kc//en3R80mpJRghCLn+xMtoBkFYRSxTCaRI2a93NetWIHOTL65kDHmZiiVSiP77LPPn3ir71nnBkxEJlzXxf3334/R4ZElVhsmSEpNNzw8vBStXuxzYf3adQiDAFLK/9/ee4dZdpRn4m+lE27o3D1RAWmUEEigZAUwSRJgJGQM2NhrTDDGXoPNGmvxYsySMTisvT8bgxeEscEmSyBsQAiQUEAgCaE0iqMwM5rYPR1uOqHS7486dfp2T6eZaQlJc9/nuc+d6ZvqhK/qqy+8L6Z378Zpp5129UD/wLhSivuyWI+FtleEOe25W2679cItDz20NqrEzuthrGzRXQplExIWbnWu1+tubw+LTOZIkgQzMzNoFqnJmelpAI5XwK/kfg9/OJTkOmM/TFb2ZqftauXjCERwpEZh3949+PyX/uM9ic5DPS8V2d2OCQBREGaZzANCiPH66QzEnnvuud94xUUX75reN4nm9AyoBcIggFIKuac/5gy6uKl8Wqy/vx+IQjz40JbTpFm+6w2YbXMtxyhE9syTTrrJR6sXYpZhjBWZCo2ZmZlRXymYyzx88MEHT2crEIHwqrFRECLkAoNr1uC8c879plQy4JyrSq3aWG7seZpFjDFzw00//tW7f3YrhkaGS9rt+SIcC+3f58PHYvzIp2amHXNPEMIojWqlgg1r1qKvrx/VIAIXAnmeu/6JNC1rMXwg7+kO6rugDsTYn2orOuDGG0YRLCVodtpo5ymCaozho4/E96+79rj//M6332rhlFGW+h5iHeEEAEzNTI8QEGutpZdeeukb+ypV5J3EiRgSCvj+curkqoDZwh/AnfO4XseXv/KVP3MBxJWftUIPLTTGsHXr1j1kOh1XQVgw8c4PulJKQTjHxMTERkqpllqxRqMxvHnz5l/yhTjLob+vD3mSYu/evTj77LMnzj///H+LRZBJKUW72epfdszWsEwr/sjWR58F6lznZqeNLM9h6fKH3h2Nn3//WeKKb2AslJSwUkFoIGu20dg9Dpmk+NVXXnKLF/yIXKvxnMfTHUXZ1NPfhQEwu4+uxrCMoj44AAiG8R2P4ZobrnttmdJZbM+e54GXU260mgP1vv59UkshKFdnPvv0Hx6/6ThUoxhGa7Cims2nC2URnPOkkIRRdLIUaZ7jiiuuOJ0TvmyAThlNfW084GrOOWVqaGhoFyzKEtnFaJWtUhjfN7HBWkuMMayTJvXt27fDYHF5q+4TYa0FZwwqzfCMo46+O2Qil1oxIYSs1l2t+2KwxJUdX/Oja1/31a997XkbTjgBM60mhoeHl+V+9z32ms59dK/qxAKVOAbRBiHl6I+raE/NYM8jW3Hmc07Dt75+xYtf+2uv/j/WWkxNTUEIAV4IT3j+vqc7KOc8ByErmtmBRVhYlkmBPVmKILzhkUIAcefEXljBMHbcsbjiW1c+79qfXP9rAIHUUhAQmysp0jwLKaVWKSW8oQNAX83VgAsmJAU1DLCf/uSnTm+P74PNFVrTM+CEljeUd6+DIADlzl6jKMLA0CAmJ8aRqDTy5bsA0EmTiv8tX8POKTM+ak8IsXEYJVLKMOAiX7NxI7IkxfDAIJJOx8lPF8yzUkoEQYC4r45vf/e7b0nzrMK4kDv37H7Gtkcfxdq1a2djDAvA1y50Wm3oXGLt2nV4w2+//v3d3Lkyy8Msy8rKolzJgFJqu5t8lLXk/oe3PHd85w4YWHAhShUbY0yZ51+I0ssQV7egKKCZa7NV1rU0a60Ba0G1BZEaASg60w0QqfG/3/0Xn//3yz53fE1EnTe98Y1fFEKgv7+//M0gCMoS4KcSHtd+9qfD2u/FDvI8h6EEcbWCsFqBgsVMp4Vrr7vu1zt5pxKwIE+STj3gQnLuWjW7DX0+iHvYtcOjj/3eW3//xmTfJIgyqAYRkmYTtVoNtBA18JH6rKjXD8MQPI6xefPm87TRzAsodHfgde/T+byoPec8Hxoa2vXME06UrUYTWinU63WEYYgkSaC1ywKkWYYwinDn3Xetn5ieWtNK2n0GloA63bx2p7PoNfZRy4F6H7IkRX+9juOPO+5nBI4iC3DNPEKIzN9gtODpF0JIH6l/8OEtz/nSl7/8TsQRRBi4BYAQqIL6ej7svH/nSQeVvjriWhWdyX2oVqtozsygGkYIKYdsJ1g/ugZ7Ht2OvrCCT3/ik+/4k7f90R+uGx7d/rcf/6t/y9MMWeYeUsoyHUcpXTIb8HTBIZUNLbc3f7Ks6EARye2iRiaEwBQrie9I+9rlX39Np9PpU1axSlxpArO87r6BZMHvLk5DX60++Y4/fPvbhQgBpSHTDFEUI2l3ypXDu6zGGOc+wnWRff3yy98JSk2uZKisJaEI8iRzpJS+XTQ3eo5FKKV4xIUcGx557LTTTvu+LQJNURSVGvEASpaZqFrB/VsehIalhhEjlQpgdJkZAJa+Xoy6hpTXvvo1X4xF3AGAOHSlxXmaRd4DUkbTgAvZrTmvraETU5Prbrr+OlT7+spaA+9RSL20Z2kIEA8PYWrPbkzPzGBw40Y0ZxqoVaowmYTNJEb7BvDwvfdjsFrHFy77l9e+7PwLPlcRcefyr37t0q985SvHVyqVWQFM3/izzNbn6YSnVo3goUIbcMacKisBOmmCRqcNUxTcPHzHHfjO9656szdwZTQls2IOS54rClgOYo476tg7X3XRKx9u7J0AlMZgrQ/tdhtWzZVZFkW6yzd7fOd7V72MgFpL5/SBk+7fJoSYhYJ4ggl55JFH3gPf8SZV6boDheAi5wgqMWyeYabVHIqDSmdyZnoMhCCIQkTVyoLVcyXPngVmJqeQpine8qY3v9tA01zOCjL680S7+PkppdoYQ7IkrRBC7K23/exCGI2+gX5keQ5ldLkfX8zYuvfl2hogilCr1TC1cxf6qzUQqYFcITQEj97/IC75lYt23HDtj049+5d+6VsBF/mNP7nxknf+z0s/ZJV0nlwYlsbuy3F7xr4EnkorejeIhZN06oqM50qW5IaIQvzVX/3VBwUVqtlqDnLKDKfMNJNOzRM0Lvi9AAQhNiTMEGvIH77lrZciVyDGQuY5KnFctmh6V14IARGFIJyhWq9jz549MDBUUKGMNVRZS/wWoqyFKMJlWmta1D5rAMjzLK5VqzNIkpJUwuu0W2udO28NCKMAp7j157ddoAHy0NZHnwXOYClBo9Vc9vw1ZxoYHhzE2uE126ENrQRhmmVZZLUhRXcb55QZW9Qs+D07pVRrrfk/fuIT7yAD/QiisHThfTXbSqLheaOJ/nof0lYbcVzFQKWGkDCsGxzB5O69ePel77riS//6haP6avVJTrneNzW59gMf/tDX9k3sxSm/dBaklGUFnb8OAA6fopoDefOT0YBXCm/oRunZvvfARWR97/fIhg3Ycv/9uPb6a389DMOSemahVV2VBujKaAFnhAFl+tknPfPHL3jRi+zU+D4nRlnoqXezyfhGHc/vbozBXffcfR4AqMJdD7iQwP659e6IPABIKYP+/v5xEIKAuZpwALBKz2kRTbIUtF7Hzbf97EIDkIceefhUUEc7rbQuOwi7u92A2dXdWovXvvo11+YmF4K5sXlK6jnjA4gvFBLCtQnftXnz8x66ZzM2bNjgeOnnqbCuZGUljCPvJM5DswQmzRERjvvvuAsfeM97/+097/pf/42B2NGh0Z0U1HzrP//zv99480/o0c8+GZsfuM8RbxQlxPOj/0+1AN3B4IBX9qfiiu7h3VJ/oSmlsHR2Hx/HMUbXrsXf/M3ffE4IURZLR1HU9uqnS0K5yHMogvS/v+Wtl3JKQYyFUdrtd4tqNsZYSRLpMwTKaFx99dVvKMZlrPsbBWaNfj6M0twYQ4QQ+YYNGx7ceMwxSNMUsgj8+ZU9DJ23rayBCANsvveecxNkYu/E+EbEEZQ1S0bjUZw3Sil+53d+533dk00cO/nlLMui7kzB/M9/7nOf+3A8PIwgCpFL5035PftKMkFespsTCqQS/XEVOx/Zhse2PIy/+au//uT/euf/fGMtiBIKYpXKg207tx3//o986F0q7aCVp6gO9oMUvHZ+Auzetx8WFXTLveHJVhxzKDBFYE5Q5hhkpYLOnR0FQYAkz6BgcfUPvh9u3b7tJGUtUUZTCthonsEtpMVGGVNZklZqtdrM85///K+dcNzxsFIhZBzUAtK33RbeRBCFEEUqzhKCm2+++RUGhlBCjdaaG2OYN3hlLfGEkSj29coUk0sQJuvXrnv4pBNObDamZzA5PgHOWElfTRiFJgCPQmQqxz0P3s8mpifXpkqG1YF+SK2Q5NmCE3V3/TDRBiduOu5WTplK87RMDSbtTi0Mw5RSajOZBwFlmnMuUyVFbjRrpUn181/54jkijrB7YhxgFFEUleQiWusFmX7mlNrCqcQmjRaGBwZd8VKjics+/Zn3Xfq2P/5Dnedhu92uc0IspVR/8EMf+vq+xx7DKeedi0xJVKrVclXv3qPPLy9+smE1R+XpSBec2fzFn6NOukSf+mL98E+GOdOXVmoUiifGQliCkDAwOAYWBByiXgGrV/CeD7zvSgvAasOYpVYn2X5343wBRsKZSVUeKmvJyMjYYy9/+cu/3ti9F7aTocoCBIxDaY1MSfA4xEy7BUUsDCWIKjHuuf++MQpqszStMEJMwIXklBnvVRBCjIWFYK4AJ4qihFJqLSzWja7ZesxRR98tW20csW59qRDDRNFlxylIKFAdGUJbZki0DHeO79nAwwCZVmCCg3GOTOazXWDalOw6jckpvOi85yeqndZCymUcRJ1M5oGUUsTVSssLU4YiyJVSnBJqDCM2J5b+9O7bXzzTboDWY/CK8ySkUqCCI89zVKIYeZqVlFpxrYokTcsVnzF3jUwmsenIo9GcmMT4jl341Kf++cNv+M3f/pDVhlBjSbVabWqt6c9//vPzv3DZZc8cOupIzDQaYIKjlXRcgA9Y0LifkJV9Xh2B9zLmP6h/dH10ISKTg9ZnX2xmezK75QcKH1hcbMKSSoGGAlpLXH3tD49t50mVEGJNksY0cMQMy5W0Vmv16VRmkYahF1100SePOf546EyCaFP+jr8Cljjt9rJZJsvw4MMPPlcIkQnGtdSK5UYzzrhaSe18FIYdEAKZ5YCevbEtAG0MJAxYFEDKHFd+61t/ODU97bj1hXD9/kqVWQL/aDeaqEQxjNK48EUv+cJQX/+4UUrAGsIYU0KIMojYaTQHAEAp15tPwUxqpHjvhz5wRTw67CZbuvB2z0fkw0qMib17Eccx6vU6qAXyLINRGrEIsGPrNrQnp/GFf/v8O37rdb/50XarOUAYtSKOEpVLkWVZ5W1ve9u3aa2KgYEBF6jsctmfipjfo3GwOKja+APFk32+8JNAKl2kdu2RRyLJMnz0Y3/5H2BM0yhIMZ/IYgHkeR5wQiynTBHAnv6s51579JFHJe1mc65UVLFHnB8N3rt3L77/wx/8N1+Q0l19thJEUdQGIUiSpEzpdXe/+RQcCMGXv/bVtzebLgLfrfEmGIf1KUruGkcYY9Bpihe+8IVfopRanx3wBT5aKk4p1ZU+V1Xo9+wamlJK9V133cVKXv2u27a76tIQQBqNTqeDweFhBEJgenwCAeMYqvWBSI200UJz+078n7/7u7+95BUXf5ITqvvrfVM7d+48Js/zIJFZ/Il//tTf//y2W3HCSSciV46lJk3Tw2JPvhwOq6635ZArWQoiJjLDVy7/+sUWQK5VQPjy/eY+VcYZVxzUEMCedfoZVzFCQeFKTucbYLfBZ+0W7rjjjhd5tVVCiA28RtsKyC0qlUqDUUeuOf96dhNwRtUqtmzZUk4yPiLOiry/77c3xiCOImSdBGGlirGxsa2A6/7jlBnPjKutoYRRa7UhKpciDMNUGsVzmUdXXHHF//DlwQuhe5X33XlJkkCmGQb7BpA0WsgbbdSCCFmjjY/97f/55G+99jc+JsC0MYa1s7Syfv36hw0ldqrZGPn43//t7/K+Onbu3YOpxgziot34qbyyrxYOydifjN1th4LR0VE0mg0QRjE4MoztOx7DlVf911tZEGReMmmhwJwHpdSmeRZaWGirGQHw2te85q/Xjo4h7SSgRY05A3FR+iJQ5I2eVyqY2Ldvg4WrlguFK9FVWnEvebyUSzcwMLA3jmMXlOvuZy/2h9ZaZFk2p8KuW5TB/5tRCgaCtN1BJYrRbDRw7tlnJ1HkJLP87/movPdEpJQhpdQYY4jWmsci7nzlK1/5s5ndu12bL7rSeF0dbP5BKEUcx0gbTXDqGm4iylHhAaZ27sEfvfUPfvAnf/BHb6+HcctaTUMRpkEQJlPt5oBl1Pzxpe+8YWJyAuuPPhKWu0anvRPjZS7/cMcT4sY/FWCIY38dW78O2hhXbcYoPv0vn/3LzCpOBF+24dlqQ6IgzIi1ROUypIB91gkn/+SE44+fajUarv3Uxwm6jFFbU0TnI+zatWt05/juo42ZJanwRBnL4cgjj7x3cHBw1oXves03s/iuu0qlUhI7KqVcDYIxoL66D8SJVWqDvJ3glRdd/E99tfpUd3GRr9/nnKs8z4MgClPKmdbWUMaYmm7PDD2ydesgwmBRcopuV15rjSzLUKv3IaAMWauDoWodkzv34Hmnn4U//aN3/H5IiDG5DDhh2sKSRGURjYL0yqu+/XvX/fSmdRs3HYvH9uxCK02QZCn6+vsRVSs9Kmp0rewrwUoJHruljbsfT3ZYazExNYnpxgwoZyABxwMPPzQ4MTW5rpG0l+3X9oUknDITCpEao5nWkr/mklf9PQVxJbPareQL0SrxQOD+LQ/i9ttvf7ElLhjYXUnn4Tua5kdoN23adNvIyEjpKcyRWfZ7ciFKI++WWfKpKFrUBkAb9Ndd/zqSFGc897SrBRc54Oi5pFYMhFqfGgRcrX6aprETsuDqM5/5zF9t2bIF6448csE8/kK3hNYa1AIqyXD0+o3oTDcw2jeAf/jbvzv3qHUbHtqx/bHj6tVaw8Iil3koeJgTyvW/fek//mJyagIkFBgaG8Uzjj0GWZ4DReDzcCiHXQ7LRuOf7uietLQxqNXrGF27BhP79uH4E07Aw/ffh3/9jy/872pcaywXiQ+iMJVZHnrlFi1lkCVp7fW/9dsfGurrB9HGtWJ2FfYAAAiBpQSVWhXN8b3Yun3bSZxyZWGhjWaUUGPm0VF5GGOId+3XrVv3cH9/fw6glITqNmafz7bWBa04565MlZJSTINaQGY5rDEYHRqGlgrIcvTV65O6SAEaY6hP/6V5HgMuXsE5V6DEJDIPDUDuvveec027hXpfH6ampsoxLzbxM8ZgpHLBQcqwY+s2JDNN/OunL/vNU086+SYAWL9+wxYAUHkeCRFmqc3FVddc/frv/uDqDZWRYeRWI8kzTLeaYIGjie4uLDqcUeqz92a+IkiWZdCwiGtVTDcbAGe48+67f7mdd6oAkCRJNUmSapqmpV8qM9cQYpRmjpqaWr+3rVer07CGHHP0MzAzOQVIjTAIYKQCIy5o5qvIBgcHAUqxd3z8iERlkYElrAjQdfPULZRfJYCtRdVmf3//eJI4vQlrLWjhujPGwDlHlmUlFZSGLdlnSUGOmSRJ2RnWmp7B9PgEXv+7b7mnv1KbDkWQG+O2KoBjt/VlxUUdPDXGMMFF3mg3Bnft2f2M0WOegcceewxRJS5/q+R9M8bx6lMGGIuBWh0CFJAanDK0d+/FZ//50++84AUv+lLS7tSstk5GO8tDX+E4OTm57uN/+9eX6ZkZRNWKqxmIAmQyB2HU1Q8U2n9PJxy2+uyrBc5dz/nk5CSkVgiiEMMb1uNrX/vqcVd9/+o3WFjEcdyO47jdXU7bVSZqumSkVBAEqW+m+eO3vf2PKKHoq9fRajRnCRMoQSdLAUqQKQkEAXbs3nVswMNSNsnCIgxmFWMWAwGxRqoAxpYBufJ3VrBV63ScZh0xFlmSQuUSkArPPvlZNwz09Y8v9/ksyyp+H/+1y7/+zttuuy0QUYgjn3F0SdlsrYWys7JOsBbWGDALTOwdRyWOETKOnY88ijf+3lvvetmFL/1snudBXK20oDSHMZRSqg1AWlm7dt0N17/61ut+hOoRG1zBVCEI0dN13x8H3LG/0FyymFu20L70Fwk/dj/DzR9fnucucCUloA327t2LmAdAp419U5PrMplHABJglocOAAgrjJ1R64kLtdaUUWa01lQpFdAg+ETA+T9wQtFXrYFFATp5BsJcj3gUhcjyHPXhIWzevPn0ycbk2FC9f8LCreqB2F/pdSForbktXHKrXVTebxuW26gFjINYIE0SVEQIBgpkOTYd9Yw7B2r16e6VYj8BDQCVSqWlrCXNTqt/anp6rLl7N6ojg9i3bx8q1epsmSohrsIPhWRVQWaptYHNFdqNNo7fdDw+/IEPXlyN4yanzOSdpAKCnARC5XkeWMJUbrR4/4c/9Nd0YABRFCE3rpnHFHfa4bkxXRwrZ6p5mp65OeW+ReoJQLkiKqXQt3EjPvOZz/y5X2mb7dYc2uRCcwVaa9pVUUaVUpwxZpIkqREApz/3NGzfvh2UUrRaLczMzJSCEp0kQZ7n6Bvoxz333YubbrrpEkJYWVyzVMqvG2EYduDTed1VdCtY5brTb1EYQkuJvuERHLlx4/1dDDSLfpGnzxJCZLfddtsFfHAQaZZBalU2/pRl14TAagOjXEAuEgH64ipMmiPtdPCFz3/+hfVqbZpTZqw2xBICEnCVJEmVCiEtKL769a/96db778PQ6EgpU22tI9w8XJpbDgSPixu/Um23JxsIIVBSQmU5YCwqUQzOGPrrfbjjxh9j8333nq2sJUyI3EfKc6OZLtKXvjFFKcU558pXmtUq1RmpZPDud/3Z602741xXbVCtVlGv11GpVcECUe6hWxMTGJ+Y2AgAFpZQSs18aeeFzrGGpmNjY9s8iQUwG2VfSQA2TVMIIRCHEVSWY2rfJF70yy+YPO7YTT+H2b/N12cRpTXuobVIZRb9/M47XnTt9dcdVe/vm2XMYXRWuBGFi60NiDZgIAgZB3KFyR078dEPfOgfT33mKddXK9XGzMzMMGHUijBIkiyNeRR1Ep2HzbTV98EPf/jdA+vXlxNmt4GXvPIrkDY7XHDY9LPPFwScD+/qCiEQBMGsoGBRSda3di2+8IUvvK/Zag4GIsiMNVQqGRBCDKNMzymCKWrDtdZcKcV5IGQsguz000//Ho8rmJrYhyAIEAQBWq1WGTGmlKKdJoALoCVJnlQsLEIh0iWPrVh1jTH0hBNOuDksdMz82Ffa1RWGIaSU5bFnzRZOOuHEn1bjSoNyppebwIUQWSjC9I477njRzMxMyciT5TmY4M7/8Y0gxhX7MELBLGBzhfHtj+GCC17aefOb3vTnSeIkrKv12pRSilNKbW401wChjKvP/fvn3z+xcwdYIBzxhLWuWOkputA8ETjwfvbHYxRPEnSTS0CbshDEB5cuv/zyc3bt2f0MaRSXWglLYAHXaAJCrF/t/R6eUqqVUsJqZ4yVOG6+5jWv2ayUwvDwcFnGyTlHpVKBJUC1WgWtVHD33Xc/v9lsDvnSGJ/qWgqcUHPyySffWKvVoLV2DS5dGufLIRSBa/nVrkYe1qJarc4YpYTVy2/klFKBgSF79uw5SjYaiOMYWZZhcHAQrVZrzjahOCZH7GGBTquNjUcehUv/9E/fVA0qbd/hxykznHOlrCVhVGk3Zae6rzU98rd/93fvGNq4AUEQIE3TskW27B7zvQhFzKIHb+zLFMgAs7MlmffaU+lELne35rnrFvP95gYW060mRtatQdRXw55dO9BMO/UkzypgVHu2llzlIQGssYYaa2goglwZTYMgyKMoSpRSgVKKhyzIf/u1v/ExNd1A1mihM91AQBgEcykxpTVGRkchwgDfvfp7L8tkHhEQO5+ZZj78PpoRpo884oj7qnHsRBAL5RlLF17Z5xdHdTodCO6Ybvx+v1arTQWVuGO14t3vFYTagLj6f5/nF0GQ3rn57ud/8Stffm04MgxQ1zrs+eGtJ/eELZVxwiAA0RZZu4PX/Oqrvn/2Wb/0X9ZqWo0qLUGo9ZTaFhbSSl4RleSyyy772O5dO8HDAFmeI47jkoaLFVe525vpbs9+KmKhYOjBgGqtOaIIUqv9Wg/nGzIzcyviDlSH/VD12w8F1MK5jl2KKd2VZtZahFyUjSA8EGhmCcJ6FbsbU0ioAR8ZxB/88duvCaNqmxBqM5lFcKuPIiCghBpKqFHWEk6Z8blOznnOCNURoXqwWp9EKpFMNRAagqoIUQlCV87JKKY7LeQweODRh7FvcnIdAFAQa9VcdttuHXfAGR8BMDw4tCvmAaw2TqOdELCCStpfg+5Os+5r7kUswiDAxMQETjz5ZPzyC1/w5SzLIhoI6X/LGEO8t+INnYDAAKSj8mjLA/dicO0ojGDItUIURW4iEbPnlxb19+1GE0YpnHLys/DxD3/spVURdVSaxdCaSSlFJXIstm5yYYoB5hvf+MYbAFcEpYgF4QzC1w3A7rcIdU9qK7nvDFn4cciYd99190V0P4x/dH10v970g+lnX0mUvfvkPVHG+XhgpWPvvsCaAqp48CjEQ1sfxVRnetDAklCEKQGByvNofrR8odlYS8WP3njEfedf8FJrcomQMDSnptFptV3hh9HoZE6WShmFTpZWtdXMasNW0nUHACEXGSGkDEz5dBdhC7vx3YP2La7EWFSiCOvWrVPHHHPMHWEYplIuT8tlAdyx+e7nQ3C0sxTtpIMgCEoyxyRJEIYhBHMrOqUUnDJMbN2GT33yk2cZJQUnxNYq1SbnXHHKlFGaWW1InucBBbUf/auP/vudd96J0fXrwAIByhxNdrOztOTzoeAXeauv5m/3impWAAI3QcS1Khoz0/j2t7/9VmMN8TJRntd9OTDB1cjIyGMvfvGL/31ychK1Wg3VarUkjCCEIM0zRHEMGIOZmZnRAxmnsYYGQZASQspqNS9cyOnCO4HuGckqXbLFWGsxOjq6vV5xsk7L9dZbWDTajcHLL7/8T8BYSdkcBIET5VAanFA0p2cgKIPKJdJWG+NbHsIf/PE7fnzisSf8jFOqPD+/UZrBGOrloIMgyHOr+PevveZ1hDGA0TKwmWUZqvXagZyqA8JTOC49Bz1jP0BU6nV87nOf+zAl1CZ5UpFGce9qLgctFc/zPDr++ONvMWmKdrtd7quTggbac9SBMTz86CPPZoRp4jq9ll1ZTVFdFkdRyV7LsLLqOQBzgnh5nmPdunUP+5r8IAgWzQgYY4iBJe1Op+/aa6+t0EqMWq2GMHTbk1J/3VisHR6FKZpdZJbjyBNOxP9+z1+81mrFBONaZnlcrOT70YD9x5e++Oeb770Ho+vWgBc1/VRwyEJw4ulaC7JaOKyN/UD78ZVSCCsxbr71Vuwa33NkEASpr11PsjSez0k3H5RSzRhTp5566jUnnnIKpqamSikiAGWdPAAQznHjjTe+KjNSWLIy74FYS6y1dGhoKNVSutRW4UIv1Gk3Hz7lSAhBHMc444wzvutr8pfaHxq4392zZ8/RaDYxODgIbQ2SNEVeKL0IIcAJhcxzUO3q4Bs7duK9f/6e940ODO/yhJ5Wa0YYtYIxCUqNlopbbci+menRa3/0o9fN7JsAGIWoROBRiNxq8DBwHILzz/cyx/t042NYDoe1sR8omOBlHvq//uu//gBwwTNltBPI7MJCJBOEUVuJ4s7GjRsfeP7zn3+L12GjlJYChYyxsjvt+uuvP2bPnj1HAwARy6feCCHWasOOOuqoezz1lY9Kdzc6LWb0XocuaXcwMDCA55173hW+Jn++/NV8rngNSy7/5jf+GGGASrWKLMtKLfQoiqBzCc4Y2tMN9FdreOj+B3Hq6WfiVy9+5Sfa7Vm55+52XqVUYF0q027duvWZt9x+24kDR2yAJsDU9DR4ICCVgtIaQRiW6jL7nZenYHzp8cBhZeyH0o9fghBU6zV885vf/CNfPCOlDLvz4Iut7lJKkSsppJThxo0b7/cMKt4QfXdWKnPUajXsfewxNBqNYV+CuxwIIcZaSzYdc+ztjDLXO29chdpSC5jPrHjxjJkZR+e0fs36R6yr6qOL7dmNMURbS6215N+/+B+XsHqtjBVwzkvqqzzPITspjli3HlYb2HYbH/3IR357oNo3ybsot3jRM+/PLWFUt9vt+leu+Po7H7j95xDVGBoWHZmBBgJMcGhrynLcpfB052NYDoeVsR8qWq0W4jhGGEfYun1bKLirmCOEmKWEHz0IITbgQgZBkAwODu4pg2eco7+/H1EUlW59XKsClALUTRxqBXt2QoglhNi1a9c+4qvnPEOLzzl337Tzb2AvlJElCRhxh5NlWcUYw7yK7WI5X0uAnQ89hMGRYShbtKIwijRN3fZECMBajO/Ziz07duLiX/218ZNPeuZNUuZhrVJtAoBJ8wDFREkY0yIMMsaYuf+hLad96v/98ytHTzwehFIYRlAf6Eej1YRSCv39/Y76Gr1VfClQSqlGlq1Ysnb+7Hggj6c6RsfG0MlSDA0N4eEtW/DBj3zwq7l2KzVjs3l1//75+1y/OnLG1VlnnfVf69atK/vIG40Gmp02LCUYHBxEu+1SSVu3bn3m1Mz0CCixi/Uwl/l8yoxgTD7rWc+63nsJXlpqsZWp++9RFLnfTVMMDQ1pDU1rUdwWQkifVzfGML/qAkCSpVVKmb76+9//HVKrlawwfuvQnRkYGx6BURpZJ8HFF130ycG+/vFKEKZaKp53kgrhXKGg4/JNR600qW6+955zp5sNUOby9soax0IDlFH5MAznHMvT4HZbEofUz75ch9BTuS5+tZDkGXggXP06gIcefvhUQoitV2uNbjKLblBKS34bznkutWLGGnrsscfePjIyUqa5GGOzpA7F/yEE7r3vvrMp53Kl6T1OmanValOc86LN1ZSr9BxjWOBySynde8IQJ5988o2+6NRqQ/wenVGmgyDI8zwPtNbUj+tf//VfPyTCAIRSKKMhCylof1wAMDMzg+ldu3DBS87vvO51r/toNaq0pJSCCa6CStwBIZYEXGVJWqnUqo4ZSDD50b/++Ed9I42vvvPP3ey85bHNO66nw0KzGnCSxIcJJdWBVkYtqHpTrJgja9di8+bNx9xzzz3nAkunpoBCnIIQ64NO9bg+s27duqk0TaGtgTJ6VuQQFpQzhJUYN9100yVxHLe6++cXg99KDPb1TwSMl0w4K6VRJnBGE1WreOELX/hFirJijgFAN9+c1CpgjJkgjJLMSHHt9detjaKopKz22wfKZ409FAFqw8O4+OKL/0lQrpRW3FpLsiSt5J2kknZc80sYR51USdGWaeW2O25/yb333YPqYD+0ncvGO3/sS2Gxa7/S6/902B6UM3Ov93d5ZDJHKnOkBR3zAw88gBtvvPFVUiu2EkEHay0RQmReROGYY465wxuGDzB1s87GcYy77rprjBQ88svBf2+1Wp3xKTdiXDeYr3UHFg82+bRfwAXOPPPM79B5BVycMqO0o9vy2QcLYNtj20/0FFBg1JV6GlOSSPjj2bVrF0455RT85m/+5kcICDjjKgiCnDEmg0rcieu1hpbu+xnjigqef/AvP/JlCI64XoPuMnRvfD646P9WUlX7312tUtenAcqVvWfss1hqJhfCyTxnMofMc2zduvVkwbg2xrDlZn8KYr2KirSSn3feeVdERQEM5xzaGNDCSKWUCKIQu/buATB3VV30+4sYAec8p5Q66mpCFlwJ5x+vN5JOx9UHjQ2N7dDW6bcRQqzXcvNgjCllLdFWs6uuuurNxftmO9vILKOtn9B0nuHss8/+VjWqNgFic5mHnU6nxoOioSjNIia4mmm3+jVAdk3sPfL7P/xBvX/tGKTRC6/oK/RKD+Tufrqs5PPRW9lXCEtcvzdjDCIKEUURqrUabrnllvPvf/CB08IwTLsbU7rhmxIIo9YHTRhh5rzzzrticHAQWZYhjuM51M5KKXDuhA/3jO85cqXjLGWeiwIZSimMJ5XE0u5unufIi2AXAdmvRFZqxTzHnCfmIISY7//gB6+fnpx0mnXEdbZ1t7Mq5Zhqjj7uOLz1rW+9tJk5d51SqiuVSgtwackkS6sAEMZR2wLkk//8z38HCqzZsN55DZidmAgA6vvX8fRJjz2eOOxW9kM5SqUU0jRFkiQAdVH0G2+8ETfccMOrV/odxhhGCTUU1IwOjO4aGBiAUqqsogOc0mz3OO/f8uDpK/luqw0xSnMKYquVSjl5eCKL5aC1BgjB2NgYLCw457kyLghHOdNkgfoBpVSwbdu2IRTkG2V3WVH261OAeZpi06ZN+zaObXzYxzd833+e5wFjTPX39+9rdNp9hDDT0Wn0xS9/6WIAmJqZRhhF+6mdzjl2H6hb6vzg6c3HsBxWHI1/uuBQtm+EEFQqFRhYZEoiqFehGcFUszHiZZWXgtWGUEo1J8QaLbmFJrWokhJl0JlpghXkGaRghzUEACXYsWPHcQYgS5WsAi61Z4xhhBAbhuGssRdBuuWuMKcMIoqwdu3aBgOxPkDnI/FF2y6TWjFv+M1mcyjPcwT1GsCZU4wt2GMF4wgpB9MWSHN86H0fuERB0ogICVjiqa4opcZLZ4Vh2DGw5IYf3/iq3Tt3YOyoI5HlOVrJbPtBqZuH2VW9WyHXH+eCevPLnIMnG1ZzvK4yqis98njiF52HX2ll1GJjy7IM1loEYYgcBrwWo752BDfefutLwbjOraF5YfR56vTcVS6FT8tZayml1OZ5HlR4kIeg6vzn/fKX9fgkIsrBlXVcbECp3kIYw3e/d9WbsYzGHKXU8kBIF/WnZnhkJJtuzJRpPD+ZW6AsK/XR6PLcawM5NYPfePVr/oYWf+YFQy7gFGooZdoWqyonxH77299+63SzgaE1o5BGQ3ECTQAquJOOarahppo4fsPRePZxJ9wcgBoKaxlgQuakpBih2mpDOGWaUabbabv+7ne/+/Nxve5knMMQpqCHLs4jYOb1rXtijKItWdPZY/Rv6Xb3D/T6r8b9udLvKSexrr+tqj57D8uDwm13pNEAZ+jIDM12E9dcf91Rd2+59ywLAkrdjWuKwhMeCBlFUQLMNrPwonlGEGqfc/Kzr+8bGUUlCB27rTaz6TJCoK3B3vHxI3wUfDn4PfXw8PAOxpgzugWCWPNXPQKAUQpQhiM3bLyfAtb/JmPMKKPLO8fr0CVZGt90808v2vPoI0jSFBIGxlpXsy4l8jRDlYfIJ6bw/nf/xZ9xSyy1ALPu2H2hjifiSJKkZgHcfMstL39s507ENdf+q+xsJeCcMc8LpC1GyuGP76m6p181ffbV+JLDBX7/6ffAQgjUBgcxvW8fWq3WIOBWwqL/ek7eXSnFvTvsjV5rTU877bSrq9Uqir/P9p8X+13GGHbv3h1burL4cFB0j23YsOFBv2/urr9fCp7T/dhjj729GN+crYkyivsIPafMiCBMG43GMGLX0uqr9fzveX644XXrcP7553+eEGL8sftAojd4AOCByCws+d73vvemxo4dMMYgyVKkaXpInudTzXV/vNAz9gOAp0X26SRjrctNyxzX33jDryW540sDABoIaZRmvqa9W1/dGMOsNsRaS0dHRh/LsgxJksytAuOOgUWEAaabjTL6vRRKllkYcsQRR9znxRu7c96lUMYC1XQydfXlY6Oj2/2YvVEagLCCdoszrqQ1ZOu2rc98dNvWoyt9fUiSpIy8G6URiQAD9T60Gg382aX/8zNDg0O7KYjtbskx85zaOIySZtLuu/2uO1/Ah4cQxXFJyFmv15e/QD0siZ6xHwDyPHfpLO4i22WEu1LBl7/85bdkWVbJjWZZlkWli1rstbv3T74ijXOurDE05AJZkpb8ZH5CyfMcjDF0Oh3s3r37mOXGR6lTVTXGsI0bNz7gKalKCahl4Gmj/FZAcJF3p9gIIUYbt7InSVK/5kfX/sadd92FuFpxZJJKI44i0ILdde/evcgaDfzGb/zGx5RWnICAdNUaAHP3sK00qV577bWvu+222wLf3JLnOZIkwczMzH7jfbr0XDxR6Bn7AcAbDaUU2hqAUfBAYP0RG3Hv/fdDaiUoocYYw4wxjHKmmXBBKKUUL3PsjCnv0htj2HOe85xp7/5S62IDUkqkaQpLCTppgp/c/NNXrIRl1FpLKKV63bp1DzHGYJUuW00XPKZiCiLWMcds2LBhjoikn6wcoSVBkiQ1AIjjSnPnnt3HKGtQrddKWuwwDIFC+KExOYVTTj8DlUqlmacuh+5HwSkz81N5jDH1k5t/elGr00atrw7OOeI4Rr1ed2qzPRwSesZ+AAjDEEIIF6STEkkh2WSMgZ6exn3333+WBRDHcdvnkIFZ99qv7pSz8jXBRX7JK1/5jz667KPn3vUOwxBSa1x3/fWvWckYjdKCgtqhoaFdgvGSEGMplD6HtTjphBPHrZ6lru5ehQEg4CI3sMQAZHJ6ag3lDK2kg2a75eIZhZpOGAQQjOOP/vBt76vGlUZfrT693+92RYylNeSRrY8+69prr32FEAKtVquUxbIEyLU67PvRDxU9Yz8AtNvtsm86iiJEUYQwimCsBeIIN/7kplfOdJoDQOFS51IUuXXLuVvhfWpOS8WldGyqzzv3vG8YpcqUi+8U45wjjCJQzvDAAw+cudz4rDbEV70VzTNlm6nVZjZ1tYChUAtQQnHUUUdtJoQYAsDOK9GVSgZRGHUIiE1lGm/ftXOTKoJ6AwMDbvuhtCOUTDLk4xM49ZRTfkSsJVpruhRll7WW3vrz286//Y470D84CA2LSr1WBhYPlzqQxxPUWkuxQM1xD/vDB+gIcW52kqWQUiJTErWRYVx22WVv1NYwZS1pJ67m2xJXCgq4CHTAhfQrPadMSa3Y+vXrt6hcluyuWdFoI5VCs9lEEIVoJR1GQJAlzh0GXOWZ1pp2p7A45zkBUK1UGu1m06XAir2/z937WnVqCxVVFHXsnQ7OO/ucK6th3AZmXfhMK66sJXGhJGthye133vHCa3507dF9QwOOhabQW2Mg4Iyh027jha94RXrcsZtui8MoyZK0BgCmSOe1k05JB5tkaUwINeP7JjZKmZdlyWmagvoy2cOkM3NOf4GzS7JQX0RPn/0JQhnhNsaJElAKHgaYmNxXdoMJITKvUVbSSs3LlxpjGCPUcEK1r42nIK64peC6A6MAo8hkDgtbBs98oYtvffUGT6nrkPPjoJSWrat+7B7+pvLvgTGo1WpTgKOG7nbhjTVUGU210UxpxadnZkYnp6dBOEMQR2Ccg4E4Jdq4iua2x3DRS1/+GV507IVh2AFcalAZTatxpSW1YkmWxiII00e2PvKsr371q29nUYhM5jDWIs2zMuV2uBj744mesR8kTNHVZa3rPQ+CAJ1WC9u2bz9Jw5CAizmEE16FVVrn1jPhWFkopRbG0r5qDcSiDKZJKR0RZRggCENkWYbp6ekxxpgyZtZdB9yK7tN5nHNlYRftr59D9mAsOKFOK91agDGsGRvbOl9yilGmtdacU2YoYAljevvOHcchTUAoBeWs1JaLwhCddhvBwCCedfLJN9TDuO272fz3eaabLMsqhDFlAUw1ZkZ/8uMfY3R01FUpFgE/wigyJQFCDvt+9ENFz9gPEJa41dKvOD6KTigFtMaVV175NillmGmnzQ4Uuu0FIWW3EZXRaGPomrExyCx3Nd9dzSu+uGam2cS2bdueSQixXekwC8yu6raQjrbWUk64JoyV0e+yXHYe46z/u5EKoBQjIyM7/DiV0dRPUoIx6X9TaSXuuOOOFyGOXD2Atci1I6sMRYDWTAPPP++81tqxNVsBR3HdfQ6jIMwA531wxpUyij+w5cHTCOeo1GowzoOBKPrr/Takh0NDz9gPAp5uyVICAwtduPRgDN/8z2+9Xogw8+krYwxZjGXGG60QInv2s599b7vddkUpxpRdcNZaKGswPT2NBx544AxrLaEglhFqCHG8dNZaSgkxpNtFB7FhsT+frxDjUU5UxqmqQEqXFgTA5tFgccpMlmWRMYZNTExsuP7GG86J+upleapvx9VaQ2Y5jt903G0nHX/CzVJKwYMwVZ00nt8TD0qN0opPTk6u++xnP/uX9YH+UiwjybP9KLtWfH16K/mC6Bn7AaLbDfYSz1prKGvQNzKMXbt2AXAGDMxdyYHZSjqrTRmbjsMoOffsc67UXsWlSxnGFCtxlmd45JFHTvETBKVUE0IMjKUEsHCtymU5roUlXpHFk096Y19oZddSAZS5zjlrqC+7FYxrCwupFRNCZAEXcnx8/Ij77rsPURxDd9FgG2MgKEPW6WDd2JpHGaj12w0WhqlPOfrgnJQypIxpZQ275oc/5EII5EoirMSzdQZF66xSCj0cGnrGfgDwxlLyoKGrc8xa1Go1WGtx0803XeSVYjxmG0mIj5QyQmfppk466aSbUKxiQgj4JhbPvw5CMD4+fgTrKrulINbHBQijlnBmrDZEEGotDInjGMY4CWoUtFQ+leUDXt2T1vojj0QUhB1aBNX8xOLbZn1OfHJ6ag2yrPRuCKOlBJNSCiOjYzj77LO/lWZpRTAuMc+N9400hBBLQOzPfvazC0EpgsjVMSilwAQvI/E+e3C496MfKlZs7L2ihAJmNhJfMstQ90hUjkanjW9868q35ygpnXynm/FqZD5ARwKutFRcasX6+/snYG25x/YS01prT1aJTprUCGfGFbU4pRTCaLmiA3P27SQIAhBjwSmbbVBBV4AOrtPNu8ibnnEMBup9+3w+vNsr4ZSZtJNU0zSNG43GCAqJZM6580CUhjUGjckpnHPmWbtfcM7zL69FRQqPU9NuNgZ9n0C9WmsAQBRGHQ1L//2L//EXlXoNrNBv2zu5D5QxxNUKwChU0RgEHJ5NLWaVDtv1sx/EfuiJ1ld/MsC7lHP2j4TAUgIFCxaH6KRt/OzuO19gAJJZTRljxve2066zVJbOCq60tXR4eHgn0hTtRhNEGYRcIE0SRyllnfTUVKsxpKwlqZIRY8x4ckYYS60uV2EqrSGccD3Q1w+rDaphhL6q8zpYIGApQZZlGBkcckFBC8hGE2eedvpVgvGyDsDzzFHKdG40CzjPoyhK7rrjzhfU+vtLL4dYgIFgoFKD6qToD+JW3mnX/PF1Op1abaB/El2de6mSQsMQaRX73rU/3Gg4RUfnSIxCra+OXDtlHKW162c3Zk4/OisILHxAcw6DDZ19PJl0C1ZiJ9367NYdjyWEmFXRZz+UwR/u6L5/LAEso0AcoZm0g9woPv/0ckLm3HPeqAghljEmg/4BMEIhitWSc14SXLJAIFUyyqHZfF05ACAF3SUPhDTGMAugr68Pxhik7Y5zucncPLv3TNzfCAYGBvaGjCutNfcxBU6ItbCEAtZaS2ampkd/cvNPL0rzrOSFy7IMWilAaoz0D+IVL/+V/1cJoo5fyT3PnK8izLIs4owrgOLHN910SXNmBrRgubEF2UT3iXoyGOovCqu5hvaMfRWhshzVahV79uzBvffee45324MoLHPe3kUmFvA16IwQEwRBOjY2BinlnAtsrYUqFEqnpqbWTE9Pj/l4QMn3Jpju7gs3sMQCpG+gf1wZjU6WupUOXawthEBZU/K8A8DY2Ng2wI1La8dlZ4whxNf2cy6nmjPDt9x6a8wD4Ugt4cZHGUMmc9QH+vHi81/yecKoNrDEVw9mMg+K7yZhGKbGGqqh6WWXXfYxSImRkZFVvBI9LISesR8gllpltNYY7OvH+J69+MEPfvDbsIb4PLWVilk9W8JIGLU+/8wpM0EQpBs3biwba3zPvA96AcCePXvo7h07N5VjWaDHXVlLDHH7PMKYslKCUIo0y2DpbDTej7fb2AcHB3cDztOgxRitNgzGUgpiCaO2nSR901OTqNfr0AWRh1ehbbfbGBkZQX9//0Qm8ygIgtxH4wkhVuVSlIITSgljDL3mmmuOEX19K5Yf6+Hg0TP2A8CCcsCYJTxkRYunyjL8/Oc/P58Rpq02zORSyCyPgS5iRG1Jsbq71Z/x/Lhjjt3sDbCMlhdEkYxzTO+bxK5du47x3LOeAqt7PMYayggzhfoqh9EIKzHSdG5BnU+9eYloAKjFlSbgil3c2CyBMZTY2Y69bbt2HAfiOOZ8UxAjFEpKZFmGM8444yplzRzVV6kVKyoKra+kE0Jku3btOtYLM46Pjx/ClelhJegZ+0FgsRJNay3a7TYIZdi3d/wIwOmNa625iMKO72H3wbRuUErN0UcffbcvfjGwZY7dp9/a7TYm9o4f4TnJCjHJOXl8l9ZyU0oQBCkKeiittVOG6aoTmLOyE1LWrxNGZ6v07GyBjbKW3HzrLS+Dz9vDSToFjCNPM3DKcMEFF/xrSIX0cQXOuWRe0Ya672knnRoBwZVXXvk2P4alaLMOh+DvE4Gesa8y0jRFtVrFvn378MCWB05XRnMeBCnhC1TREecaA4AlxI6tW/uI7aKS0lpDw5Z76zRJMLVv33q//wVmS1FL4UXGFFwcFwMDA3sBAiNVSf4wL0A4a2gE4OFsPb1SKoC1pNAVcJV6AH503XW/ToQAMRYBF2AWgDYQhKK/3odnnnDiT4FykqOcc0XprDgG4FZ1A0uuuvp7b2w0HANNj3bq8UfP2FcRYRgiCALU+urYMzGO639846vaSVInjFofqAJc5JwwYv1KB7i20b6B/nEQuL01MEdZhTEGnaZoNBrDKpehN57ufbsxhhAQGBhCATs4OLgHxKXZ4igqNdGA2QIhUAJdbAt4IFLPhiO1ErCGgFENQqwymisYetc9mwO/v+aEIktSyDRDwDj6ajWEQZD4znnvdVhtiFJKMMbMTLvVTxlXFgQzjUYVsGCCL7iye+UX4KnNDvtkAWWMKayAebSHhTEnx0spgiBAGEeYaTawbcdjJ1Rq9emZdqvft7n6FRgACHea7tIaQkBtrlQAmUMIF+n2OWMmOJR1tfedTqevWq02AWdELAxywPW2U0ptpvJQW0MNQJRSAkIg69qvM8zqpnPu9t2Mc9RHhhFXKk1l3F5bxFGbCK4Jd2y5hDEljeLNZhP9/f2oV2vIO4lb0as1TO2bxIZ16/Vw//CePM9jTpnx7bjGGMY5l8paElWqTQVLJxqTY9t37kBQrwOUIFPSVeMtoPhyGGfeFsXB9LP3QqCrCK012jJDJQgR12voZGlVQrGwUmnlhQFSwFpYEAtirSXSGihYoghItV6bQhhiz/hexPUawtiJPiqlMBjXkFYqyKSMmkmnpq1JrLW0nXTCOIzalNI8s5oCNDcAaekkbiedOuUcFgBnDFq6NZe6tDoMLEjRaENgkWoZplqG0lplrdHKWmJdao1rEL1jz+5jRBhAKQWtNaIocvt9Y8EIxfEnnnCzBQgY1ZnVVLqyWOWDci2dB9JoEfAo+/qV3/jjfTPTqPTVHCcAY6WgQ0919fFBz9gPAn5tnn9Taq0hAgEQgkariRt+ctPLrvrB93/n6COOvGfv3r1HUVEQSljA14tba6mFUzD59ne/8xYSO6orYFbc0WqX4qoO9GHL9kdP/s4Pr37D2Mjo9nq9Ptlut/uzTlL/zrU/YNfccJ0Kq5VmEIWd7bt2btq5e9exlb46CGdlyo3CGbnvxbfWlJ1reyf3rQ+4yOIg7ORZVrHWklzKUCkViCjsfOZz//LR3GisGRiBtsZ5BYy5/nut0DcwsPf2++86l2pLrTHUKC1uvfP2nFOmpVZiyyMPN3OruQjD5OprfvjbNOCIalUkeQbCXX3+/HPac91XD+SRvTuPecaxxzxUGxtGUK9CUZRSOyUBYuHlLzvj0qXfsBz11XJsJL9o6qz545vPwc4pQ9Jqo69ag6AMnUYTSbuDrNEE0hSoFYxSZt5xWLc5DYcGAMEwPDKCTpYiyVLUajXILIfJJeo8xMz4PgBAZ3ISJIxmjZgzaGuBdgsIBEi9BhFH6BvoRy4lGjMz6OvvB+CEI8siG2sBqWGVRtpqIyAMOsuh8hyEMVitASUBwREM9EMphaOOOgpJkqDT6YBSinqlivHxcaR79kAMDUMI4casFDhlrvQ3TZG3GsBgP+I4dkFHxhDXqpBagXG+JEfectdiMTyR98yyY5p33UuOAV8cVRCKMBAQqdGZnMEH3/PeT1/69nf8/nxVmPkkpvv91AKv91b2A0CZI593Tf3E2Gy3UK/VoIxBluXggcBAZRjB2jWQRiPTrjjGB57KSbSYXNtZChGGaHbasEWPuNYaSikEQsAKjmioH5RSsHoFYRDMaVmljEEajagSo5MkyJREK0+dy93nauMJAFIEAMubk7vVeWz9OlipoLK8TPcZApcC5AxpnoFZi30z0+CcI4pd/r6TZ6j296E6NIAkSRDHMUKpYIuWV04ZaJJgbNNRMNZi165dWLthPTKZI8tzhFEEFggnNNF1buen3A7nstnVQM/YVwmGAF5rvdVsoq9aQ1SpYGZqGkYqVPvq0MyvprP7ZgLAwjVs1Pr7oKxBriRsoeTqiSEppZhqNx0FFmcADaBA3HcVLaqwGp08RWIVcq0QxTEMLKhhblUpmmOpBVxfrIv8EwCEMLQ6bTBCEQQucZBpBW0MCKVgjEBUYzDG0Go0IZSF4RwsCiCLPH0UhzAyg6IAjQMQ7YKKBBScWEw2ZsAEx8i6NVDWQGnt+PWURNJuIo7jX8CVO3zQM/aDALELrzKNdgvVKEatr440zUASgv7BAUgp0Wq3YUMXLGPWreqk+C5C3EqbpAkIo6hUKmglnZJ4gnGOTEnQKIAlQEfmbtWHZwXW0MYV49DIcdaZPENuNWSaIqhUXBesdh1qPrxtjCnTexQAERyUUNCCG99mGsYSEEYgjUKWpOgbGACPQ1ht0EoTt80wCtYayLQDzQg6ymUULAy4sUiNBSWAiEIQziDiCPumJgE4Sm5CiJs0Cnae+Y4ptb2g3WpgRXKBvRO9P4jd/6YMggDNTtvpuNeqyLXCVLOBXEoEceTIGSkF4QyEM1DmnsEoCKWI49gJTxR8bl6QQmO2GcYWrZuUM2hjkEsJY63jaytKYD3FNWMMpEjjpZ1C37xw4WcDdLNkHD7F185StDOnysoEB+GuYq5SqyHPnestohCUMyijnRdRrcBYi0qlAsqZ+xylsNQp0VpOXdSfEOwZ34swDBFW3N692WmXhr4QDuf7bzUPnVNKNQgBBSl7hV2+0+0lKQiwQJR0wYEt16u7OmP+hWG/YI8FumMy1miEXEAaDWk0KHMUzUWh+ewbjYXGAnE6maNSqUDn0kXN7Wz9g6eoosqCEgojFSghCIrKOKP1LGW0BQLGgVwhAIVsJ4jCCNYSlKPw17zr95VShbvhVNmYP2ZtXcyg4JgPhIDK8nIyikQAmWZglELmjjRT57I81pIDj1HkSs6m7Iqa/EgEICD7nd+l9ui/6GDtQaEIino7KQubugN0xMl/UUrBum4uYxwrcflVS/SyL/Y67/7xhWBIr8xuKSzm0gOzK5L3nOef/gMNOC2Xhlru/j+UANdKUmC9NNnqoXsyE2RuufHBomfHTwAOYy+0h4NAN+33aqJn7D308CREl8EvKP90MOhF4w8BT3Te9ym5T+3hoLHa17tn7D308CSDq5lYfbHVnrEfAFa6kvcCVT2sFhaiHjtY9PbsPfTwJMTjsWXjSqlACFHynlFKAOaKOH3BRQ89rAYWizLP16A7nOBz6x7GGHDKIMIQjSSBV8+d/7mlGmEWS9PRQkd8QeG8w/UC9NDDLxLl5McYoihqr9b3ciFEZgqSwxUN4DDGYmUNi+3Re11bPRwIvH1RSqHzHFyIgkdwdUCttYQX0r7dP9r96KGHHp4YeKFNrTWCIMDo6Oh2YHHX/EBAlVLBmjVrkOf7KQr1cJA4XLTvelhddK/sSimEYViq9KwGKKVUn3rqqVPdIgK9lb2HHn5x8Ct7GIYYHR3droymq5GCo3Ect84555xvmjxfMdXP4Yze1NfD44Xuld0YA9G1Z/dS3IcCWg2i9oknnHAzlJ7zwhy1zy5usCeTBO4vAofpYfewCvDbu+6A7oKSYoXwBqcMcbiK0XhqLDl6wxH3I83QX61hX6cJCwvGOfI8B0GhHFJQEu83qC7Yxf7uhQkoedw6ep4IrLQy7qk6ET7ehJ8+ozM/s7PS753DJf8kJJxcCsQ6hiLfEt3NvuOfpZSoRxVUwghyfAIbn/1cBIRpCmKllAEA5b9vOW32Bf+uchkSbShEgMb0THkhpJSgnlmlIB8A5rqxhhzeLCI99HAgWIjdqNt+rDbgjKHZaCAcHsGvv/a1f62UEpRSG8ZR51B/nwohsuHh4Z1nn3suJicnS6mhbpogxtjs6nyov9hDD4cpLJm7ms/3AOM4hrUW+/btg8pzvPzlL/+MV9WZr9Z7MKA8EHJ0zZqtL3/Zy74g221oqWalhwBoYxzvGeuV0ffQw6HAooh3LfAatYCgzLn5SmN4eBjr1qx9hFGmgVndvEMBBZy07+mnn/49GkVoNpsuMBBFYIw5NdEDrI8/nAN4PfSwEPyqrsnsqt4tMkIsoKREwDi0VHjj77zhG5xwzQmxRmnmJbQOBeVyfeyxx95+yrOeDdXuANogEkG5Zz8Yg++hhx7mYqFMlt/DUwvUKlWkSQLTSfD63/pvH6SFE2CcZt4hgwKuZ3b9+vVbXvNrv/ZpIQKnCKINlJSlO++fPQNt92MlB9db6Xs43OED2v7hbYcUBLPVKMb0+D6c8/zn48gjjrjPwhKpFeOBkFqqQ+aeoHmeB1LKMGJh9rILX/rZvlodVmmoNIPspKBd+uA99NDDwaGbabgbPkJPLJC22tCtNt723//wf1AQS0HsahTTeNAgCPIwDDsWljxz04m3vPqSX71h4tGt6K/UEHLh9hBao7uctoceejhwcM5hrYVSCnEQQuUS0AbUAhwEj23bjueceSbOOv2MqwIW5EorHnAhAWBV9uzSFk3wgAUM+bN3XvrGoZExTE/sg5EKKpeghGBgYKBHt9RDDwcJaoEkSRCFIYIgQKfTQSQCQBuMDg6hM9NELYrx+29+y0dGBod2UcByxpXUigHAqrjx/h8EsFRbsn5kbNsH3vPev57ZO4GxoWGEjEOnOTqNpnufXb6ra/7epFd800MPrl5FKQWdSxBlEHKBWhTjsUe2YmxoGGc99/T8kosu/qdaVGlaayisIYJxDQCEUb3c9y8HCjjFCUGojbiQKs3iP3jT7/3ZEes2YN/OPaiIEJxQBFz02jZ76OEQICiDVRpxGDn5HqWh0xzD/QNoTk7j9978u/+rr1qbIoCFMTRN0yoASK3YcnJPK0G5svvm+JCJHEbTr3/xy+c3d+xEa3oGR208Aml7/2q9Xt92Dz2sHJxzwFioNEMlihEwDkYotj/4EF71ykt+9qpXXvIPAWVKEGfYnpIqz/NV0bKedeMtoNIsFEJkgnF91nNO+8EV//Xt35t6+FFsf3Qr6rVab8/eQw+HAmOhshxJu4NaFAPGYvdjO3D6mWfi4x/9ywsiylXAhZRSCi1VwCkzuZKCMKbUavSzd/+HiSCHtkx10hgAfuWCl3/2db/7u/emSYJKdPCTS2+O6KEHoN1ugzOGkcEhtGYamJ6cwsZ16/GDq79f76vWpzudTg0AGKGGEGIAgBBihBDZavz+3ByeUhyMahaGadpJqgywH//QR15+znNOt7se3bakEulSgbjuz3UH+A7mcajf4T/fe+49r9b9tBi638cMEIBiqNaHmAk0p2YApXHZZz7z65Ug6mRpUo2iqN3pdGqUMx1FUZJkaewDdLCr0Ajj9weEUUtCIQGLPM/iqBK3lcyDDcNrtv3LP37q1DOfeQqmH92GWrWKShghSRJXGUcJaCCcdjhjIJTCWuv0uI0FtwQBYeCWgJnZqjsGst9joeq8+Q+ygves5PNPxWcGp6l+sM/LfT8x1umpH8BzeT1Ayr8vNu757z+U8R/o+OYfn9UG0Gb2fUs8aPHgBuWDdX3vrDHxsjtUSwVOKKANBKFArhAroCKB7fdvwbr+IXzy//7Du573S+d8U+Z5FERRm1JqK5VKy8fP4jBKABdAX4g7/oCNvfs/aZrGymgO6lwIqw03Uorjjz7mrr/56MdecfpZ52DHlodBLbDp6Geg02qDWlfAb4xBp9NxxTeEII5jcM6RZRnyJJ1DWOCnqAN9BhYuz+1+32KP+Z/vPfeeu58BOGbXBR6EzE423YtGNwwBGo0GomoFrZkG6vU6OGOghCBLUowMDGLt0Ai2PfgwTt50Aj743ve991cueOlnAyakECIjXXfpakTeF8KSrkGWZZFSSlSr1aayltxy9+0v+r+f+qf/70uf/7eT49FhDK8Zw/i+CcT1GqRWiKoVKK2R5zm0UmCMIRJBSYYB446B2sIjsLM1wit5Xgzd71sOvXz/wWMh1pfu3olyMl+EReYXzRqzEDvOfPabxe6h+UdksX/3GmMMnU4HR6xdj61btyLiApVKBVEQQrcS7Nu+E+ed8Ut417ve9bsvvfCl/2KsoZ1Op16r1mYAgJPlNgaHhjnHoLWmjDl3IcuyiFKqhRAyz/OAMKpzo0U7Tyuf+Kd/+ocPfPD9v9W/ZgyDYyOYmJ4CCwTaaYIwjsACx0Mvi0Yazjk455BpNrtPWuCGWG1apIUmC0vcrNx7PvBnGLvf30FJ+exfpyAr/vwT+Tzf2Ind39i7752lMN/QgaIcVmm0my2sG1sDrVS5jZnaM45nHXMc/v7jf/OKs8486zutdqvfG3mSJtU4ittPqLFLKQUACCGk1ppKKcMocvsGj31Tk2v6Bwb33njLTy568csuvFLnGTYcvwmZVqgN9qPRaSNXEoQzaK2RZRkopYjjGDqXWAiPF5/YfjcbDsyT6D3PfSbG7vd376FZSsrXGciKP/9EPs83drqEsS9mdt0JsPleospyREEIaoFmo4H+Sg0EwORjO/Ci8y9sf/r//uMZw30De+u1+pSFRZ7ncRiECSfEZjIPQhHMEW+YLwxxqO79flaW53kQBO5HlVKcUlemZ5TmjFJNODPGGDK+b2LDnunJdW9485tuvuO+exDXqxheMwYwilwrtBJXhBNEIYgFkiyd0zl3MC7dobqBPRf+0PB0dePL/fs8vcP5Bm+tXbRVm1igEkaIwhBaKuzdtRuxCJC0O/j933vr9z78/g9cHEMoBlipZCC4yAEgzdKK1ZrVq7XGKh3mopgzdK01VUoFxhgWx3FJYWuMIUWSX4FSA6MpEVzvm5kerfX173v/Rz/41U/8v0/9WqPTxtCaUdTqdWRKQkoJHggwQiG1goKd4051i1B41tElUez5D7S8oGfkq4OnurETs7CxezCydDfpQuP3EwUBwClDp9GEynLIJMPZZ5yJT3/qn0/bdPSmOwGLLOnUKIiNoqhNCTXdbns76dSqcaV1KMe3HOZclTRNY++2Z1kWhWGY+tWdUmqt0tQqzQlnSsNSzrlKtBSpzKM7N9/9/H/74r+/9/obbzz7gQcfwMDgIIZGhl00Ps8RxBEyq6HJrJEfqLH7i7US453vvvdw6HiqGzuWMXa+jLHDf2beYVDrDKk100DWTnDhi1/SePWvvurvX/mKiz450j+0RxnF8zSrVCvVhoWFj7xrJYV33XMlhW9nfbxwQKbgGS4tcfsH3x5rAWIAYmDJN771zbddfvnlf3LFFVccZYzB2NgYBgYGwKIA03kCy520TZ7n0FqDcw4hxBxGW2NMqQ3v/22tXZRAY6FbaCVR/NXG462o83jzui/3ef/73e/rNvaFZL+7YQ6R2myl41v082queKn/jP+U7zf346QgcxiaYC3iOAa1QJ7nyLIMrUYTMs0QRxFeesGFj1344pd8/mUXvvRfjli7YYsgxPp9t7WW+OD3YlipeOPB7t0P+u6UXRU9xcSGIi4LZRS/8cYbX3X99de/5oc//OFr77rrLkxPTgD1ClCJMDgwgHpfHwiAJE0BaxGEIYj7LlBCymcUuU4LwGgNWwy6+xnY36iXWtEfr2ivlurxjSZrs+TrjNBD+n7B+IqOb37U3T8bpVc92t/9zCk76O8HZo15oVStN3rKGHixqCilkGUZsk4CKSXWjoxhYmICzZkZqDSFiGOc/tzT8IqXvfxzzzn11GvOOuPM79biSiNkPLfaMApiPemE1YYQtrSRPqmMXS5TspfneUwp1YwQQwgxjFCzdevWkx988MHT77h383m3br7zBT++9ebjt9+92f1yXAENA1ewwBkCLva76Aa2vGiL3UzA/sa90rz8aj4Lyh7XaPJy32+VPrRo9TKf54Qu+HcffQ+5WLpOQpslX18siu+fjVQHnC3oNurSs+i6v4Auj6VrMtVawygFdHsj7QSiXsdLXvzi5oUXXvgvJ5xwws0nHHf8z45cv/EBmedRNXRCDlYbYoxhTHBldXmHYjFjX8zI9wsQFu96wox9dhWf6z0LQm2SpXEcRokxhvgB5WkWBVGY5kqK8dbMSKZVQC3Q7LT7H7j3vrN//NOfXPzIloeek8o8ajeaQ8VNQTUsoA2UNa680Vq027OyV/PddB/4m+8nLXRRKQCzwDMpPr/Y64yQJV9/vJ+t1ku+Lhg7pO9f7viXOy8w5pC+f7nzyyk96O/vvv7ELrxnr8UV5FrBKg0hBEZHRxubNm267aQTT/zphg0bHnjuqc+5Jm136tVqdWZgYGAvBbGBCDJOiE3TNLbWUkaoZowpSqm2WnMYS4gQkrDlc+jzjf4Xbuz+376m3qPbwFutVn8URW3OZ3mz2kmnFkRxW8NSazSllGsKWA1LKWCtU5WDAQgF7PxnAKBdjlf364B7g4Xd74x2f97vzogLtZD5z4BdcJvgnynIgp/zzxaGLPX5Q31moGap3zfQZKnXi/Evd3yLvm6g6VLnhYPppX7/UJ+XO7/F9Vvw8wDA4PbMi930eZ7GLBCZAJvDCuPfn2ZpJQpnZZg4IVZKKYwxLAzDkqRxvsu+EhcemDX25XL8T+iefTG3ww/CG36upKCUal/En2RpzDnPy06eAspoaoxhy0Uj/e/OP9juQCHgDHzB8c3zRlYbZNHLtDrQVi9J8csIOyTqosWzyIuj+5iXG9+h4lCPz00Ks5do/oLVDWU0tdowQoj12SipFROM61xJobXmgnFpjKHEgogwyLRU3BjDKKW6myDSGEO01lyIld3fTwpjX05vShnNCSEWlBgQarXRjFGmcy1FwISk1pYDtdoQay0lhBjCqF1o9iuj/wWdru/x3W9c807C/NiCn92XurirAWX046qRtVzn06H+/nLf78kP54MU+eLV6MxaCqt1fPONaiWrrocxhiwUWe8uRgNcKs0YQymlZv4i1u0Fz/9797jm41CN/ZAZK7vRPXMpa4nWmjPKtNZagAnZPcjCwI21llptzEInvOtvGlh8spl/chYw6tLjWGr8y53EFURLH9fJZAXjX5XUzmLwHln393SfM62XNkayTO23XYaNZTnPaaVGsJz/5e+zhe7JJElq1Wq1Wfy7yhiTQRDklFKjtaaFJ2AppTrgQnqGmScij/60gtWGrIaaZQ+HF4wx5FAnuqcDVnVlf7zRq4broYeDR0+HuYceDhP0jL2HHg4T9Iy9hx4OE/SMvYceDhP0jL2HHg4T9Iy9hx4OEzzlklnLlerOf99ihRa915++r6/0Hjnc0FvZe+jhMEHP2Hvo4TBBz9h76OEwQc/Ye+jhMEHP2Hvo4TBBz9h76OEwQc/Ye+jhMMH/D9qiwN+Uh19tAAAAAElFTkSuQmCC";
const WORDMARK_SRC = "data:image/png;base64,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";
const GRASS_MASK = "data:image/png;base64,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";

export default function App() {
  const [apps, setApps] = useState([]);
  const [zones, setZones] = useState(DEFAULT_ZONES);
  const [products, setProducts] = useState(DEFAULT_PRODUCTS);
  const [nTarget, setNTarget] = useState(4);
  const [loaded, setLoaded] = useState(false);

  const [filterCat, setFilterCat] = useState("all");
  const [filterZone, setFilterZone] = useState("all");
  const [tab, setTab] = useState("home");
  const [cal, setCal] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const [place, setPlace] = useState({ zip: "", zone: "" });
  const [zoneStatus, setZoneStatus] = useState("");
  const [panel, setPanel] = useState(false);
  const [prodMgr, setProdMgr] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [newProd, setNewProd] = useState({ name: "", category: "fertilizer" });
  const [theme, setTheme] = useState("light");

  /* native system fonts (SF on Apple devices) — no external load */

  useEffect(() => {
    loadData().then((d) => {
      setApps(d.apps);
      setZones(d.zones);
      setProducts(d.products);
      setNTarget(d.nTarget);
      setPlace(d.place);
      if (d.theme) {
        setTheme(d.theme);
      } else if (typeof window !== "undefined" && window.matchMedia) {
        setTheme(window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      }
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (loaded) saveData({ apps, zones, nTarget, products, place, theme, pseed: PSEED });
  }, [apps, zones, nTarget, products, place, theme, loaded]);

  const thisYear = String(new Date().getFullYear());
  const zoneName = (id) => zones.find((z) => z.id === id)?.name || "Unassigned";

  const sorted = useMemo(
    () => [...apps].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    [apps]
  );
  const shown = sorted;

  const stats = useMemo(() => {
    const season = apps.filter((a) => yearOf(a.date) === thisYear);
    return { total: apps.length, seasonCount: season.length };
  }, [apps, thisYear]);

  /* ----- dashboard data ----- */
  const lawnSqft = useMemo(() => zones.reduce((s, z) => s + num(z.area), 0), [zones]);
  const byMonth = useMemo(() => {
    const arr = Array(12).fill(0);
    apps.forEach((a) => {
      if (yearOf(a.date) === thisYear) {
        const mi = Number(a.date.slice(5, 7)) - 1;
        if (mi >= 0 && mi < 12) arr[mi]++;
      }
    });
    return arr;
  }, [apps, thisYear]);
  const thisMonthCount = useMemo(() => {
    const p = todayISO().slice(0, 7);
    return apps.filter((a) => (a.date || "").slice(0, 7) === p).length;
  }, [apps]);
  const lastApp = useMemo(() => sorted[0] || null, [sorted]);
  const upcoming = useMemo(() => {
    const t = todayISO();
    return apps.filter((a) => a.next && a.next >= t).sort((a, b) => (a.next < b.next ? -1 : 1)).slice(0, 4);
  }, [apps]);
  const dist = useMemo(() => {
    const m = {};
    let act = 0;
    apps.forEach((a) => {
      if (yearOf(a.date) !== thisYear) return;
      if (isActivity(a)) act += 1;
      else m[a.category] = (m[a.category] || 0) + 1;
    });
    const rows = CATEGORIES.map((c) => ({ label: c.label, color: c.color, n: m[c.key] || 0 })).filter((x) => x.n > 0);
    if (act > 0) rows.push({ label: "Activities", color: "#7C857E", n: act });
    return { rows, total: rows.reduce((s, r) => s + r.n, 0) };
  }, [apps, thisYear]);

  /* season nitrogen per zone — only N-bearing categories count */
  const zoneN = useMemo(() => {
    const map = {};
    zones.forEach((z) => (map[z.id] = 0));
    apps.forEach((a) => {
      if (yearOf(a.date) !== thisYear) return;
      if (!isN(a.category)) return;
      if (!(a.zoneId in map)) return;
      map[a.zoneId] += num(a.nRate);
    });
    return map;
  }, [apps, zones, thisYear]);

  const groups = useMemo(() => {
    const m = {};
    shown.forEach((a) => {
      const y = yearOf(a.date);
      (m[y] = m[y] || []).push(a);
    });
    return Object.keys(m)
      .sort((a, b) => (a < b ? 1 : -1))
      .map((y) => ({ year: y, items: m[y] }));
  }, [shown]);

  /* ---- form helpers ---- */
  const openNew = () => {
    const z0 = zones[0];
    setForm({ ...EMPTY, date: todayISO(), zoneId: z0?.id || "", area: z0 && num(z0.area) > 0 ? String(z0.area) : "" });
    setEditId(null);
    setPanel(true);
  };
  const openEdit = (a) => {
    setForm({ ...EMPTY, ...a });
    setEditId(a.id);
    setPanel(true);
  };
  const openOn = (iso) => {
    const z0 = zones[0];
    setForm({ ...EMPTY, date: iso, zoneId: z0?.id || "", area: z0 && num(z0.area) > 0 ? String(z0.area) : "" });
    setEditId(null);
    setPanel(true);
  };
  const shiftMonth = (delta) =>
    setCal((c) => {
      const d = new Date(c.y, c.m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  /* look up USDA hardiness zone from ZIP (phzmapi.org — free, no key) */
  const lookupZone = async (zip) => {
    const z = (zip || "").trim();
    if (!/^\d{5}$/.test(z)) return;
    setZoneStatus("loading");
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch(`https://phzmapi.org/zipcodes/${z}.json`, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error("not found");
      const data = await res.json();
      if (data && data.zone) {
        setPlace((p) => ({ ...p, zone: String(data.zone) }));
        setZoneStatus("ok");
      } else {
        throw new Error("no zone");
      }
    } catch (e) {
      setZoneStatus("fail");
    }
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // picking a saved product fills name / category / npk / ai
  const pickProduct = (id) => {
    setForm((f) => {
      const p = products.find((x) => x.id === id);
      if (!p) return { ...f, productId: "" };
      const n = isN(p.category);
      const c = isChem(p.category);
      const hasRate = num(p.rLow) > 0;
      const lbRate = hasRate ? String(p.rLow) : f.lbRate;
      const amt = deriveAmount(lbRate, f.area);
      return {
        ...f,
        productId: id,
        product: p.name,
        category: p.category,
        npk: n ? p.npk || "" : "",
        lbRate,
        rateMode: hasRate ? "low" : "custom",
        amountUsed: amt != null ? amt.toFixed(2) : f.amountUsed,
        nRate: n ? f.nRate : "",
        ai: c ? p.ai || "" : "",
      };
    });
  };

  // changing category clears the product link + fields that no longer apply
  const setCategory = (cat) =>
    setForm((f) => {
      const next = { ...f, category: cat, productId: "" };
      if (!isN(cat)) {
        next.npk = "";
        next.lbRate = "";
        next.nRate = "";
      }
      if (!isChem(cat)) next.ai = "";
      return next;
    });

  /* selected product → unit */
  const selProd = useMemo(() => products.find((p) => p.id === form.productId) || null, [products, form.productId]);
  const formUnit = selProd?.unit || form.unit || "";

  /* rate <-> amount, linked through treated area (per 1,000 sqft) */
  const deriveAmount = (rate, area) => (num(rate) > 0 && num(area) > 0 ? (num(rate) * num(area)) / 1000 : null);
  const deriveRate = (amount, area) => (num(amount) > 0 && num(area) > 0 ? num(amount) / (num(area) / 1000) : null);

  const onRate = (e) => {
    const lbRate = e.target.value;
    setForm((f) => {
      const a = deriveAmount(lbRate, f.area);
      return { ...f, lbRate, rateMode: "custom", amountUsed: a != null ? a.toFixed(2) : f.amountUsed };
    });
  };
  const onAmount = (e) => {
    const amountUsed = e.target.value;
    setForm((f) => {
      const r = deriveRate(amountUsed, f.area);
      return { ...f, amountUsed, rateMode: "custom", lbRate: r != null ? r.toFixed(3) : f.lbRate };
    });
  };
  const onArea = (e) => {
    const area = e.target.value;
    setForm((f) => {
      if (num(f.lbRate) > 0) {
        const a = deriveAmount(f.lbRate, area);
        return { ...f, area, amountUsed: a != null ? a.toFixed(2) : f.amountUsed };
      }
      if (num(f.amountUsed) > 0) {
        const r = deriveRate(f.amountUsed, area);
        return { ...f, area, lbRate: r != null ? r.toFixed(3) : f.lbRate };
      }
      return { ...f, area };
    });
  };
  const onZone = (e) => {
    const zoneId = e.target.value;
    setForm((f) => {
      const z = zones.find((x) => x.id === zoneId);
      const area = z && num(z.area) > 0 ? String(z.area) : f.area;
      const a = deriveAmount(f.lbRate, area);
      return { ...f, zoneId, area, amountUsed: a != null ? a.toFixed(2) : f.amountUsed };
    });
  };
  // pick the product's preset low/high rate, or switch to a custom value
  const pickRate = (mode) =>
    setForm((f) => {
      if (mode === "custom") return { ...f, rateMode: "custom" };
      const val = mode === "low" ? selProd?.rLow : selProd?.rHigh;
      const lbRate = val != null ? String(val) : f.lbRate;
      const a = deriveAmount(lbRate, f.area);
      return { ...f, rateMode: mode, lbRate, amountUsed: a != null ? a.toFixed(2) : f.amountUsed };
    });

  /* nitrogen: lb N / M = %N x rate, only when product is measured in lb */
  const nAuto = useMemo(
    () => (formUnit === "lb" && pctN(form.npk) > 0 && num(form.lbRate) > 0 ? (pctN(form.npk) / 100) * num(form.lbRate) : 0),
    [formUnit, form.npk, form.lbRate]
  );
  useEffect(() => {
    if (nAuto > 0) setForm((f) => ({ ...f, nRate: nAuto.toFixed(2) }));
  }, [nAuto]);

  const submit = () => {
    const activity = form.kind === "activity";
    if (!form.date || (!activity && !form.product.trim())) return;
    const rec = editId ? { ...form, id: editId } : { ...form, id: uid() };
    if (activity) {
      // keep activities out of product-category logic (filters, nitrogen)
      rec.category = "";
      rec.product = "";
      rec.npk = "";
      rec.ai = "";
      rec.nRate = "";
    } else {
      rec.unit = formUnit;
    }
    setApps((xs) => (editId ? xs.map((x) => (x.id === editId ? rec : x)) : [...xs, rec]));
    // grow the library only for genuine product applications
    const name = (rec.product || "").trim();
    if (!activity && name) {
      setProducts((ps) =>
        ps.some((p) => p.name.toLowerCase() === name.toLowerCase())
          ? ps
          : [...ps, { id: uid(), name, category: rec.category, npk: rec.npk || "", ai: rec.ai || "", unit: formUnit, rate: "", purpose: "" }]
      );
    }
    setPanel(false);
  };
  const remove = (id) => setApps((xs) => xs.filter((x) => x.id !== id));

  /* ---- zone mgmt ---- */
  const addBlankZone = () => setZones((zs) => [...zs, { id: uid(), name: "", area: "", grass: "", sun: "", mow: "", notes: "" }]);
  const updateZone = (id, patch) => setZones((zs) => zs.map((z) => (z.id === id ? { ...z, ...patch } : z)));
  const deleteZone = (id) => {
    setZones((zs) => zs.filter((z) => z.id !== id));
    setApps((xs) => xs.map((a) => (a.zoneId === id ? { ...a, zoneId: "" } : a)));
    if (filterZone === id) setFilterZone("all");
  };

  /* ---- product mgmt ---- */
  const updateProduct = (id, patch) => setProducts((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const deleteProduct = (id) => setProducts((ps) => ps.filter((p) => p.id !== id));
  const addProduct = () => {
    const n = newProd.name.trim();
    if (!n) return;
    setProducts((ps) => [...ps, { id: uid(), name: n, category: newProd.category, npk: "", ai: "", unit: "", rate: "", purpose: "" }]);
    setNewProd({ name: "", category: "fertilizer" });
  };

  const fIsN = isN(form.category);
  const fIsChem = isChem(form.category);

  return (
    <div className="tl-root" data-theme={theme}>
      <style>{CSS}</style>

      <header className="tl-head">
        <button
          className="tl-theme-btn"
          onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={theme === "dark" ? "Light mode" : "Dark mode"}
        >
          {theme === "dark" ? (
            <svg className="tl-theme-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </svg>
          ) : (
            <svg className="tl-theme-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
        </button>
        <div className="tl-head-inner">
          <div>
            <div className="tl-brand">
              <img className="tl-logo" src={LOGO_SRC} alt="Turfwise" />
              <img className="tl-wordmark" src={WORDMARK_SRC} alt="Turfwise" />
            </div>
            <div className="tl-sub">lawn application record</div>
          </div>
          <div className="tl-stats">
          </div>
        </div>
      </header>

      <div className="tl-tabs tl-tabs-desktop">
        <div className="tl-tabs-inner">
          <div className="tl-seg">
            <button className={tab === "home" ? "tl-tab tl-tab-on" : "tl-tab"} onClick={() => setTab("home")}>
              Home
            </button>
            <button className={tab === "log" ? "tl-tab tl-tab-on" : "tl-tab"} onClick={() => setTab("log")}>
              Log
            </button>
            <button className={tab === "lawn" ? "tl-tab tl-tab-on" : "tl-tab"} onClick={() => setTab("lawn")}>
              Lawn
            </button>
            <button className={tab === "products" ? "tl-tab tl-tab-on" : "tl-tab"} onClick={() => setTab("products")}>
              Products
            </button>
          </div>
        </div>
      </div>

      {tab === "home" && (
        <div className="tl-wrap">
          <section className="tl-home">
            <div className="tl-hero">
              <div>
                <div className="tl-hero-greet">
                  {(() => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; })()}
                </div>
                <div className="tl-hero-date">
                  {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                  {place.zone ? ` · Zone ${place.zone}` : ""}
                </div>
              </div>
              <button className="tl-add" onClick={openNew}>+ Log entry</button>
            </div>

            <div className="tl-kpis">
              <div className="tl-kpi">
                <span className="tl-kpi-n">{stats.seasonCount}</span>
                <span className="tl-kpi-l">this season</span>
              </div>
              <div className="tl-kpi">
                <span className="tl-kpi-n">{thisMonthCount}</span>
                <span className="tl-kpi-l">this month</span>
              </div>
              <div className="tl-kpi">
                <span className="tl-kpi-n">{lawnSqft.toLocaleString()}</span>
                <span className="tl-kpi-l">total sqft</span>
              </div>
              <div className="tl-kpi">
                <span className="tl-kpi-n">{lastApp ? (() => { const d = daysBetween(lastApp.date, todayISO()); return d <= 0 ? "Today" : d + "d"; })() : "—"}</span>
                <span className="tl-kpi-l">since last app</span>
              </div>
            </div>

            <div className="tl-home-grid">
              <div className="tl-card tl-home-card">
                <div className="tl-home-h">Up next</div>
                {upcoming.length === 0 ? (
                  <p className="tl-faint">No reapply dates scheduled. Add a “reapply by” date when you log an application.</p>
                ) : (
                  upcoming.map((a) => {
                    const dd = daysBetween(todayISO(), a.next);
                    return (
                      <button className="tl-rowitem" key={a.id} onClick={() => openEdit(a)}>
                        <span className="tl-cal-evdot" style={{ background: entryColor(a) }} />
                        <span className="tl-rowitem-main">
                          <span className="tl-rowitem-name">{entryTitle(a)}</span>
                          <span className="tl-rowitem-sub">{zoneName(a.zoneId)}</span>
                        </span>
                        <span className="tl-rowitem-tag">{dd <= 0 ? "due" : dd + "d"}</span>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="tl-card tl-home-card">
                <div className="tl-home-h">Recent</div>
                {apps.length === 0 ? (
                  <p className="tl-faint">Nothing logged yet — tap “Log entry” to start.</p>
                ) : (
                  sorted.slice(0, 4).map((a) => (
                    <button className="tl-rowitem" key={a.id} onClick={() => openEdit(a)}>
                      <span className="tl-cal-evdot" style={{ background: entryColor(a) }} />
                      <span className="tl-rowitem-main">
                        <span className="tl-rowitem-name">{entryTitle(a)}</span>
                        <span className="tl-rowitem-sub">{zoneName(a.zoneId)}</span>
                      </span>
                      <span className="tl-rowitem-date">{fmtDate(a.date)}</span>
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="tl-card tl-home-card">
              <div className="tl-home-h">Entries by month · {thisYear}</div>
              <div className="tl-bars">
                {byMonth.map((v, i) => {
                  const max = Math.max(1, ...byMonth);
                  const h = v ? 10 + (v / max) * 62 : 4;
                  const cur = i === new Date().getMonth();
                  return (
                    <div className="tl-bar-col" key={i} title={`${v} entr${v === 1 ? "y" : "ies"}`}>
                      <div className="tl-bar" style={{ height: h + "px", background: cur ? "#C6E377" : "#103B2F", opacity: v || cur ? 1 : 0.22 }} />
                      <span className={"tl-bar-lbl" + (cur ? " tl-bar-on" : "")}>{"JFMAMJJASOND"[i]}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}

      {tab === "log" && (
        <div className="tl-wrap">
          <section className="tl-log">
            <div className="tl-log-head">
              <div>
                <h2>Log</h2>
                <p className="tl-log-sub">Your full record — calendar, season totals, and history, all in one place.</p>
              </div>
              <button className="tl-add" onClick={openNew}>+ Log entry</button>
            </div>

            <section className="tl-calwrap">
              <div className="tl-cal-head">
                <h2>{new Date(cal.y, cal.m, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h2>
                <div className="tl-cal-nav">
                  <button className="tl-cal-btn" onClick={() => shiftMonth(-1)} aria-label="Previous month">‹</button>
                  <button className="tl-cal-today" onClick={() => { const d = new Date(); setCal({ y: d.getFullYear(), m: d.getMonth() }); }}>Today</button>
                  <button className="tl-cal-btn" onClick={() => shiftMonth(1)} aria-label="Next month">›</button>
                </div>
              </div>

              <div className="tl-cal-dow">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>

              <div className="tl-cal-grid">
                {(() => {
                  const first = new Date(cal.y, cal.m, 1).getDay();
                  const days = new Date(cal.y, cal.m + 1, 0).getDate();
                  const todayIso = todayISO();
                  const cells = [];
                  for (let i = 0; i < first; i++) cells.push(<div key={"b" + i} className="tl-cal-cell tl-cal-out" />);
                  for (let d = 1; d <= days; d++) {
                    const iso = `${cal.y}-${String(cal.m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                    const evs = apps.filter((a) => a.date === iso);
                    cells.push(
                      <div key={iso} className={"tl-cal-cell" + (iso === todayIso ? " tl-cal-is-today" : "")} onClick={() => openOn(iso)}>
                        <span className="tl-cal-num">{d}</span>
                        <div className="tl-cal-evs">
                          {evs.slice(0, 3).map((a) => (
                            <button
                              key={a.id}
                              className="tl-cal-ev"
                              onClick={(e) => { e.stopPropagation(); openEdit(a); }}
                              title={entryTitle(a)}
                            >
                              <span className="tl-cal-evdot" style={{ background: entryColor(a) }} />
                              <span className="tl-cal-evname">{entryTitle(a)}</span>
                            </button>
                          ))}
                          {evs.length > 3 && <span className="tl-cal-more">+{evs.length - 3} more</span>}
                        </div>
                      </div>
                    );
                  }
                  return cells;
                })()}
              </div>
              <p className="tl-calc-note tl-cal-tip">Tap any day to log on that date, or tap an entry to edit it.</p>
            </section>

            <div className="tl-home-grid tl-log-top">
              <div className="tl-card tl-home-card">
                <div className="tl-home-h">Application mix · {thisYear}</div>
                {dist.total === 0 ? (
                  <p className="tl-faint">Nothing logged this year yet.</p>
                ) : (
                  <div className="tl-pie-wrap">
                    <svg viewBox="0 0 42 42" className="tl-donut" aria-label="Application distribution">
                      <circle cx="21" cy="21" r="15.915" fill="none" stroke="var(--track)" strokeWidth="6" />
                      {(() => {
                        const CIRC = 2 * Math.PI * 15.915;
                        let off = 0;
                        return dist.rows.map((r, i) => {
                          const len = (r.n / dist.total) * CIRC;
                          const seg = (
                            <circle
                              key={i}
                              cx="21"
                              cy="21"
                              r="15.915"
                              fill="none"
                              stroke={r.color}
                              strokeWidth="6"
                              strokeDasharray={`${len} ${CIRC - len}`}
                              strokeDashoffset={-off}
                              transform="rotate(-90 21 21)"
                            />
                          );
                          off += len;
                          return seg;
                        });
                      })()}
                      <text x="21" y="20.4" textAnchor="middle" className="tl-donut-n">{dist.total}</text>
                      <text x="21" y="25.5" textAnchor="middle" className="tl-donut-l">entries</text>
                    </svg>
                    <div className="tl-pie-legend">
                      {dist.rows.map((r, i) => (
                        <div className="tl-pie-leg" key={i}>
                          <span className="tl-pie-dot" style={{ background: r.color }} />
                          <span className="tl-pie-lbl">{r.label}</span>
                          <span className="tl-pie-val tl-mono">{r.n}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <section className="tl-board">
                <div className="tl-board-head">
                  <h2>
                    Season nitrogen <span className="tl-board-year">{thisYear}</span>
                  </h2>
                  <label className="tl-target">
                    target
                    <input type="number" step="0.1" value={nTarget} onChange={(e) => setNTarget(e.target.value)} className="tl-target-in tl-mono" />
                    <span>lb N / M</span>
                  </label>
                </div>
                <div className="tl-board-grid">
                  {zones.length === 0 && <p className="tl-faint">Add a zone to start tracking nitrogen.</p>}
                  {zones.map((z) => {
                    const v = zoneN[z.id] || 0;
                    const pct = Math.min(100, nTarget > 0 ? (v / nTarget) * 100 : 0);
                    const over = nTarget > 0 && v > nTarget;
                    return (
                      <div key={z.id} className="tl-zline">
                        <div className="tl-zline-top">
                          <span className="tl-zname">
                            {z.name}
                            {num(z.area) > 0 && <span className="tl-zsqft"> · {num(z.area).toLocaleString()} sqft</span>}
                          </span>
                          <span className="tl-zval tl-mono">
                            {lb(v)}<span className="tl-zunit"> lb N / M</span>
                          </span>
                        </div>
                        <div className="tl-track">
                          <div className="tl-fill" style={{ width: pct + "%", background: over ? "#D8633C" : "#C6E377" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="tl-board-foot">Per 1,000 sq ft, this calendar year, from feeding applications only.</p>
              </section>
            </div>

            <div className="tl-loglist">
              {!loaded ? (
                <p className="tl-empty">Loading your record…</p>
              ) : shown.length === 0 ? (
                <div className="tl-empty-box">
                  <p className="tl-empty-h">Nothing logged yet</p>
                  <p className="tl-empty-p">Tap “+ Log entry” to start this season’s record.</p>
                </div>
              ) : (
                groups.map((g) => (
                  <section key={g.year} className="tl-group">
                    <div className="tl-year">
                      <span>{g.year}</span>
                      <span className="tl-year-line" />
                      <span className="tl-year-count">{g.items.length}</span>
                    </div>
                    <div className="tl-cards">
                      {g.items.map((a) => (
                        <Card key={a.id} a={a} zoneName={zoneName(a.zoneId)} onEdit={() => openEdit(a)} onDelete={() => remove(a.id)} />
                      ))}
                    </div>
                  </section>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {tab === "lawn" && (
        <div className="tl-wrap">
          <section className="tl-lawn">
            <div className="tl-lawn-head">
              <div>
                <h2>My Lawn</h2>
                <p className="tl-lawn-sub">Zone sizes feed your rates and nitrogen totals.</p>
              </div>
              <div className="tl-lawn-total">
                <span className="tl-lawn-num tl-mono">{zones.reduce((s, z) => s + num(z.area), 0).toLocaleString()}</span>
                <span className="tl-lawn-lbl">total sqft · {zones.length} {zones.length === 1 ? "zone" : "zones"}</span>
              </div>
            </div>

            {zones.length === 0 && <p className="tl-faint">No zones yet. Add your first below.</p>}

            <div className="tl-zonecard">
              <div className="tl-zc-top">
                <span className="tl-zc-name">Location</span>
                <span className="tl-loc-badge">for weather &amp; recommendations</span>
              </div>
              <div className="tl-zc-grid">
                <Field label="ZIP code">
                  <input
                    className="tl-in tl-mono"
                    value={place.zip}
                    onChange={(e) => {
                      const zip = e.target.value.replace(/[^\d]/g, "").slice(0, 5);
                      setPlace((p) => ({ ...p, zip }));
                      setZoneStatus("");
                      if (zip.length === 5) lookupZone(zip);
                    }}
                    placeholder="e.g. 27601"
                    inputMode="numeric"
                  />
                  <button type="button" className="tl-inline-link" onClick={() => lookupZone(place.zip)} disabled={!/^\d{5}$/.test(place.zip)}>
                    Look up my zone
                  </button>
                </Field>
                <Field label="USDA hardiness zone">
                  <select className="tl-in" value={place.zone} onChange={(e) => { setPlace((p) => ({ ...p, zone: e.target.value })); setZoneStatus(""); }}>
                    <option value="">—</option>
                    {Array.from({ length: 13 }, (_, i) => i + 1).flatMap((n) => [`${n}a`, `${n}b`]).map((z) => (
                      <option key={z} value={z}>Zone {z}</option>
                    ))}
                  </select>
                </Field>
              </div>
              {zoneStatus === "loading" ? (
                <p className="tl-calc-note">Looking up your zone…</p>
              ) : zoneStatus === "ok" ? (
                <p className="tl-calc-note tl-rate-hint">Auto-detected Zone {place.zone} from your ZIP. Adjust below if needed.</p>
              ) : zoneStatus === "fail" ? (
                <p className="tl-calc-note">Couldn’t look it up here — pick your zone below. (Auto-lookup runs in the published app.)</p>
              ) : (
                <p className="tl-calc-note">Enter your ZIP to detect your zone automatically. Used to time recommendations to your region.</p>
              )}
            </div>

            {zones.map((z) => {
              const season = seasonOf(z.grass);
              return (
                <div key={z.id} className="tl-zonecard">
                  <div className="tl-zc-top">
                    <input className="tl-in tl-zc-name" value={z.name} onChange={(e) => updateZone(z.id, { name: e.target.value })} placeholder="Zone name" />
                    {season && <span className={"tl-season " + (season === "warm" ? "tl-season-w" : "tl-season-c")}>{season}-season</span>}
                    <button className="tl-link tl-del" onClick={() => deleteZone(z.id)}>
                      Delete
                    </button>
                  </div>
                  <div className="tl-zc-grid">
                    <Field label="Square footage">
                      <input type="number" className="tl-in tl-mono" value={z.area || ""} onChange={(e) => updateZone(z.id, { area: e.target.value })} placeholder="5000" />
                    </Field>
                    <Field label="Grass type">
                      <select className="tl-in" value={z.grass || ""} onChange={(e) => updateZone(z.id, { grass: e.target.value })}>
                        <option value="">—</option>
                        <optgroup label="Cool-season">
                          {GRASSES.filter((g) => g.season === "cool").map((g) => (
                            <option key={g.name} value={g.name}>
                              {g.name}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Warm-season">
                          {GRASSES.filter((g) => g.season === "warm").map((g) => (
                            <option key={g.name} value={g.name}>
                              {g.name}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </Field>
                    <Field label="Sun exposure">
                      <select className="tl-in" value={z.sun || ""} onChange={(e) => updateZone(z.id, { sun: e.target.value })}>
                        <option value="">—</option>
                        {SUNS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Mowing height (in)">
                      <input type="number" step="0.25" className="tl-in tl-mono" value={z.mow || ""} onChange={(e) => updateZone(z.id, { mow: e.target.value })} placeholder="3.0" />
                    </Field>
                  </div>
                  <Field label="Notes">
                    <textarea className="tl-in tl-area" rows={2} value={z.notes || ""} onChange={(e) => updateZone(z.id, { notes: e.target.value })} placeholder="Irrigation, soil, problem areas…" />
                  </Field>
                </div>
              );
            })}

            <button className="tl-add tl-lawn-add" onClick={addBlankZone}>
              + Add a zone
            </button>
            <p className="tl-calc-note">Deleting a zone keeps its logged applications but marks them unassigned.</p>
          </section>
        </div>
      )}

      {tab === "products" && (
        <div className="tl-wrap">
          <section className="tl-lib">
            <div className="tl-lib-head">
              <h2>Product library</h2>
            </div>
            <p className="tl-lib-note">Your reference for what each product does and how you apply it. Rates are your own notes — always follow the product label.</p>

            {CATEGORIES.map((c) => {
              const items = products.filter((p) => p.category === c.key);
              if (items.length === 0) return null;
              return (
                <div className="tl-lib-group" key={c.key}>
                  <div className="tl-lib-gh">
                    <span className="tl-pie-dot" style={{ background: c.color }} />
                    {c.label}
                    <span className="tl-lib-count">{items.length}</span>
                  </div>
                  {items.map((p) => {
                    const chem = isN(p.category) ? p.npk : p.ai;
                    const chemLabel = isN(p.category) ? "N-P-K" : "Active ingredient";
                    const hasRange = num(p.rLow) > 0 || num(p.rHigh) > 0;
                    return (
                    <div className="tl-card tl-libcard" key={p.id}>
                      <div className="tl-lib-top">
                        <h3 className="tl-lib-name-ro">{p.name}</h3>
                      </div>
                      {chem ? (
                        <p className="tl-lib-meta">
                          <span className="tl-lib-meta-l">{chemLabel}</span>
                          <span className={isN(p.category) ? "tl-mono" : ""}>{chem}</span>
                        </p>
                      ) : null}
                      {p.purpose ? <p className="tl-lib-purpose">{p.purpose}</p> : null}
                      {hasRange ? (
                        <>
                          <p className="tl-lib-meta">
                            <span className="tl-lib-meta-l">Low rate</span>
                            <span className="tl-mono">{p.rLow} {p.unit || ""} / 1,000 sqft</span>
                          </p>
                          <p className="tl-lib-meta">
                            <span className="tl-lib-meta-l">High rate</span>
                            <span className="tl-mono">{p.rHigh} {p.unit || ""} / 1,000 sqft</span>
                          </p>
                        </>
                      ) : null}
                      {p.rate ? (
                        <p className="tl-lib-meta">
                          <span className="tl-lib-meta-l">Notes</span>
                          <span>{p.rate}</span>
                        </p>
                      ) : null}
                      {p.buy ? (
                        <a className="tl-buy" href={p.buy} target="_blank" rel="noopener noreferrer">Where to buy ↗</a>
                      ) : null}
                    </div>
                    );
                  })}
                </div>
              );
            })}

            <div className="tl-card tl-libcard tl-pcard-new">
              <div className="tl-lib-top">
                <input
                  className="tl-lib-name"
                  value={newProd.name}
                  onChange={(e) => setNewProd((n) => ({ ...n, name: e.target.value }))}
                  onKeyDown={(e) => e.key === "Enter" && addProduct()}
                  placeholder="Add a product"
                />
                <select className="tl-in tl-lib-sel" value={newProd.category} onChange={(e) => setNewProd((n) => ({ ...n, category: e.target.value }))}>
                  {CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <button className="tl-save" onClick={addProduct} disabled={!newProd.name.trim()}>
                  Add
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* log form */}
      {panel && (
        <div className="tl-scrim" onClick={() => setPanel(false)}>
          <div className="tl-panel" onClick={(e) => e.stopPropagation()}>
            <div className="tl-panel-head">
              <h2>{editId ? "Edit " : "Log "}{form.kind === "activity" ? "activity" : "application"}</h2>
              <button className="tl-x" onClick={() => setPanel(false)} aria-label="Close">
                ×
              </button>
            </div>

            <div className="tl-form">
              <div className="tl-kindtoggle">
                <button
                  type="button"
                  className={form.kind === "application" ? "tl-kindbtn tl-kindbtn-on" : "tl-kindbtn"}
                  onClick={() => setForm((f) => ({ ...f, kind: "application" }))}
                >
                  Product application
                </button>
                <button
                  type="button"
                  className={form.kind === "activity" ? "tl-kindbtn tl-kindbtn-on" : "tl-kindbtn"}
                  onClick={() => setForm((f) => ({ ...f, kind: "activity" }))}
                >
                  Lawn activity
                </button>
              </div>

              <div className="tl-row">
                <Field label="Date" req>
                  <input type="date" value={form.date} onChange={set("date")} className="tl-in" />
                </Field>
                <Field label="Zone">
                  <select value={form.zoneId} onChange={onZone} className="tl-in">
                    <option value="">Unassigned</option>
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name}{num(z.area) > 0 ? ` · ${num(z.area).toLocaleString()} sqft` : ""}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              {form.kind === "application" && (
              <>
              {/* 1 — application type drives everything below */}
              <Field label="Application type" req>
                <div className="tl-catgrid">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setCategory(c.key)}
                      className="tl-catbtn"
                      style={form.category === c.key ? { borderColor: c.color, background: c.color, color: "#fff" } : { borderColor: C.line, color: C.inkSoft }}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </Field>

              {/* 2 — product list, filtered to the chosen type */}
              <Field label={`${catLabel(form.category)} product`} req>
                <select value={form.productId} onChange={(e) => pickProduct(e.target.value)} className="tl-in">
                  <option value="">— Select a {catLabel(form.category).toLowerCase()} —</option>
                  {products
                    .filter((p) => p.category === form.category)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                        {p.ai ? ` (${p.ai})` : p.npk ? `  ·  ${p.npk}` : ""}
                      </option>
                    ))}
                </select>
                <button type="button" className="tl-inline-link" onClick={() => setProdMgr(true)}>
                  Add or manage products
                </button>
              </Field>

              {/* coverage & rate — area drives rate <-> amount */}
              <div className="tl-calc">
                <div className="tl-calc-head">Coverage &amp; rate</div>
                <Field label="Area treated (sqft)">
                  <input type="number" value={form.area} onChange={onArea} placeholder="5000" className="tl-in tl-mono" />
                </Field>
                {(() => {
                  const z = zones.find((x) => x.id === form.zoneId);
                  return num(z?.area) > 0 ? (
                    <p className="tl-calc-note">Auto-filled from {z.name} ({num(z.area).toLocaleString()} sqft). Edit it for a partial treatment.</p>
                  ) : form.zoneId ? (
                    <p className="tl-calc-note">That zone has no size yet — set it on the My Lawn tab to auto-fill area.</p>
                  ) : (
                    <p className="tl-calc-note">Pick a zone above to auto-fill its size, or type a custom area.</p>
                  );
                })()}
                {selProd && num(selProd.rLow) > 0 && num(selProd.rHigh) > 0 && (
                  <Field label="Rate">
                    <div className="tl-ratepick">
                      <button type="button" className={form.rateMode === "low" ? "tl-rateopt tl-rateopt-on" : "tl-rateopt"} onClick={() => pickRate("low")}>
                        <span>Low end</span><span className="tl-rateopt-v tl-mono">{selProd.rLow} {formUnit}</span>
                      </button>
                      <button type="button" className={form.rateMode === "high" ? "tl-rateopt tl-rateopt-on" : "tl-rateopt"} onClick={() => pickRate("high")}>
                        <span>High end</span><span className="tl-rateopt-v tl-mono">{selProd.rHigh} {formUnit}</span>
                      </button>
                      <button type="button" className={form.rateMode === "custom" ? "tl-rateopt tl-rateopt-on" : "tl-rateopt"} onClick={() => pickRate("custom")}>
                        <span>Custom</span>
                      </button>
                    </div>
                  </Field>
                )}
                <div className="tl-calc-row">
                  <Field label={`Rate (${formUnit || "unit"} / 1,000 sqft)`}>
                    <input type="number" step="0.01" value={form.lbRate} onChange={onRate} placeholder="0" className="tl-in tl-mono" />
                  </Field>
                  <Field label={`Amount used (${formUnit || "unit"})`}>
                    <input type="number" step="0.01" value={form.amountUsed} onChange={onAmount} placeholder="0" className="tl-in tl-mono" />
                  </Field>
                </div>
                {(num(selProd?.rLow) > 0 || selProd?.rate) ? (
                  <p className="tl-calc-note tl-rate-hint">
                    {num(selProd?.rLow) > 0
                      ? `Label range: ${selProd.rLow}–${selProd.rHigh} ${selProd.unit || ""} / 1,000 sqft. Choose Low end, High end, or Custom.`
                      : `Label rate: ${selProd.rate}. Adjust as needed.`}
                  </p>
                ) : (
                  <p className="tl-calc-note">Enter either one — rate and amount fill each other through the area.</p>
                )}
              </div>

              {/* nitrogen — feeding categories only */}
              {fIsN && (
                <div className="tl-calc">
                  <div className="tl-calc-head">Nitrogen</div>
                  <Field label="N-P-K">
                    <input value={form.npk} onChange={set("npk")} placeholder="24-0-11" className="tl-in tl-mono" />
                  </Field>
                  <Field label="N applied (lb N / 1,000 sqft)">
                    <input type="number" step="0.01" value={form.nRate} onChange={set("nRate")} placeholder="0.00" className="tl-in tl-mono" readOnly={nAuto > 0} />
                  </Field>
                  <p className="tl-calc-note">
                    {formUnit === "lb"
                      ? `Auto from ${pctN(form.npk) || "—"}%N × ${num(form.lbRate)} lb/M rate.`
                      : "Liquid or non-lb product — enter lb N / 1,000 sqft directly."}
                  </p>
                </div>
              )}

              <Field label="Target / purpose">
                <input value={form.target} onChange={set("target")} placeholder="crabgrass, dollar spot, summer feed…" className="tl-in" />
              </Field>
              </>
              )}

              {form.kind === "activity" && (
              <>
              <Field label="Activity" req>
                <div className="tl-catgrid">
                  {ACTIVITIES.map((x) => (
                    <button
                      key={x.key}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, activity: x.key }))}
                      className="tl-catbtn"
                      style={form.activity === x.key ? { borderColor: x.color, background: x.color, color: "#fff" } : { borderColor: C.line, color: C.inkSoft }}
                    >
                      {x.label}
                    </button>
                  ))}
                </div>
              </Field>
              </>
              )}

              <div className="tl-row">
                <Field label="Conditions">
                  <input value={form.weather} onChange={set("weather")} placeholder="88°F, dry" className="tl-in" />
                </Field>
                <Field label="Reapply by">
                  <input type="date" value={form.next} onChange={set("next")} className="tl-in" />
                </Field>
              </div>

              <Field label="Notes">
                <textarea value={form.notes} onChange={set("notes")} rows={3} className="tl-in tl-area" />
              </Field>
            </div>

            <div className="tl-panel-foot">
              <button className="tl-ghost" onClick={() => setPanel(false)}>
                Cancel
              </button>
              <button className="tl-save" onClick={submit} disabled={!form.date || (form.kind !== "activity" && !form.product.trim())}>
                {editId ? "Save changes" : form.kind === "activity" ? "Save activity" : "Save application"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* product manager */}
      {prodMgr && (
        <div className="tl-scrim" onClick={() => setProdMgr(false)}>
          <div className="tl-panel" onClick={(e) => e.stopPropagation()}>
            <div className="tl-panel-head">
              <h2>Products</h2>
              <button className="tl-x" onClick={() => setProdMgr(false)} aria-label="Close">
                ×
              </button>
            </div>
            <div className="tl-form">
              <p className="tl-calc-note">Saved products fill in category, N-P-K, active ingredient, and unit when you log an application.</p>
              {products.length === 0 && <p className="tl-faint">No products yet. Add one below.</p>}
              {products.map((p) => {
                return (
                  <div key={p.id} className="tl-pcard">
                    <div className="tl-prow">
                      <input className="tl-in" value={p.name} onChange={(e) => updateProduct(p.id, { name: e.target.value })} placeholder="Product name" />
                    </div>
                    <div className="tl-prow">
                      <select className="tl-in" value={p.category} onChange={(e) => updateProduct(p.id, { category: e.target.value })}>
                        {CATEGORIES.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      {isN(p.category) ? (
                        <input className="tl-in tl-mono" value={p.npk || ""} onChange={(e) => updateProduct(p.id, { npk: e.target.value })} placeholder="N-P-K e.g. 24-0-11" />
                      ) : isChem(p.category) ? (
                        <input className="tl-in" value={p.ai || ""} onChange={(e) => updateProduct(p.id, { ai: e.target.value })} placeholder="Active ingredient" />
                      ) : (
                        <span className="tl-prow-spacer" />
                      )}
                    </div>
                    <div className="tl-prow tl-prow-unit">
                      <span className="tl-cost-pre">Measured in</span>
                      <select className="tl-in" value={p.unit || ""} onChange={(e) => updateProduct(p.id, { unit: e.target.value })}>
                        <option value="">unit</option>
                        {UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}

              <div className="tl-pcard tl-pcard-new">
                <div className="tl-prow">
                  <input
                    className="tl-in"
                    value={newProd.name}
                    onChange={(e) => setNewProd((n) => ({ ...n, name: e.target.value }))}
                    onKeyDown={(e) => e.key === "Enter" && addProduct()}
                    placeholder="Add a product"
                  />
                  <select className="tl-in tl-prow-cat" value={newProd.category} onChange={(e) => setNewProd((n) => ({ ...n, category: e.target.value }))}>
                    {CATEGORIES.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <button className="tl-save" onClick={addProduct} disabled={!newProd.name.trim()}>
                    Add
                  </button>
                </div>
              </div>
            </div>
            <div className="tl-panel-foot">
              <button className="tl-save" onClick={() => setProdMgr(false)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="tl-bottom-nav">
        <button
          className={`tl-nav-btn ${tab === "home" ? "tl-nav-active" : ""}`}
          onClick={() => setTab("home")}
          aria-label="Home"
          title="Home"
        >
          <svg className="tl-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          <span className="tl-nav-label">Home</span>
        </button>
        <button
          className={`tl-nav-btn ${tab === "log" ? "tl-nav-active" : ""}`}
          onClick={() => setTab("log")}
          aria-label="Log"
          title="Log entry"
        >
          <svg className="tl-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
          <span className="tl-nav-label">Log</span>
        </button>
        <button
          className={`tl-nav-btn ${tab === "lawn" ? "tl-nav-active" : ""}`}
          onClick={() => setTab("lawn")}
          aria-label="Lawn"
          title="Manage zones"
        >
          <span className="tl-nav-icon tl-nav-grass" aria-hidden="true" />
          <span className="tl-nav-label">Lawn</span>
        </button>
        <button
          className={`tl-nav-btn ${tab === "products" ? "tl-nav-active" : ""}`}
          onClick={() => setTab("products")}
          aria-label="Products"
          title="Product library"
        >
          <svg className="tl-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M2 8h20" />
            <path d="M2 8c0-.6.4-1 1-1h18c.6 0 1 .4 1 1" />
            <path d="M3 8v10c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8" />
            <circle cx="6" cy="13" r="1" fill="currentColor" />
            <circle cx="12" cy="13" r="1" fill="currentColor" />
          </svg>
          <span className="tl-nav-label">Products</span>
        </button>
      </nav>
    </div>
  );
}

/* ------------------------- components ----------------------------- */
function Stat({ n, label, mono }) {
  return (
    <div className="tl-stat">
      <div className={"tl-stat-n" + (mono ? " tl-mono" : "")}>{n}</div>
      <div className="tl-stat-l">{label}</div>
    </div>
  );
}

function Chip({ active, onClick, color, children }) {
  return (
    <button className="tl-chip" onClick={onClick} style={active ? { background: color, borderColor: color, color: "#fff" } : { borderColor: C.line, color: C.inkSoft }}>
      <span className="tl-dot" style={{ background: active ? "#fff" : color }} />
      {children}
    </button>
  );
}

function Card({ a, zoneName, onEdit, onDelete }) {
  const act = isActivity(a);
  const color = entryColor(a);
  const specs = act
    ? []
    : [
        a.npk && { k: "N-P-K", v: a.npk },
        isN(a.category) && num(a.nRate) > 0 && { k: "N", v: lb(a.nRate) + " lb/M" },
        a.ai && { k: "A.I.", v: a.ai },
        a.lbRate && { k: "RATE", v: a.lbRate + (a.unit ? ` ${a.unit}` : "") + "/M" },
        a.rate && { k: "RATE", v: a.rate },
        a.area && { k: "AREA", v: Number(a.area).toLocaleString() + " sqft" },
        num(a.amountUsed) > 0 && { k: "USED", v: a.amountUsed + (a.unit ? " " + a.unit : "") },
      ].filter(Boolean);

  return (
    <article className="tl-card">
      <span className="tl-spine" style={{ background: color }} />
      <div className="tl-card-body">
        <div className="tl-card-top">
          <div className="tl-date">{fmtDate(a.date)}</div>
          {act ? (
            <span className="tl-tag tl-tag-act">Activity</span>
          ) : (
            <span className="tl-tag" style={{ color: color, borderColor: color }}>
              {catOf(a.category).label}
            </span>
          )}
          <span className="tl-zonepill">{zoneName}</span>
          <div className="tl-actions">
            <button className="tl-link" onClick={onEdit}>
              Edit
            </button>
            <button className="tl-link tl-del" onClick={onDelete}>
              Delete
            </button>
          </div>
        </div>

        <h3 className="tl-product">{entryTitle(a)}</h3>

        {specs.length > 0 && (
          <div className="tl-specs">
            {specs.map((s, i) => (
              <span key={i} className="tl-spec">
                <span className="tl-spec-k">{s.k}</span>
                <span className="tl-spec-v tl-mono">{s.v}</span>
              </span>
            ))}
          </div>
        )}

        {!act && (a.target || a.weather) && (
          <div className="tl-meta">
            {a.target && <span>target: {a.target}</span>}
            {a.target && a.weather && <span className="tl-mid">·</span>}
            {a.weather && <span>{a.weather}</span>}
          </div>
        )}
        {act && a.weather && <div className="tl-meta"><span>{a.weather}</span></div>}

        {a.notes && <p className="tl-notes">{a.notes}</p>}

        {a.next && (
          <div className="tl-next">
            {act ? "next by " : "reapply by "}<strong className="tl-mono">{fmtDate(a.next)} {yearOf(a.next)}</strong>
          </div>
        )}
      </div>
    </article>
  );
}

function Field({ label, req, children }) {
  return (
    <label className="tl-field">
      <span className="tl-label">
        {label}
        {req && <span className="tl-req">*</span>}
      </span>
      {children}
    </label>
  );
}

/* ------------------------------- styles --------------------------- */
const CSS = `
.tl-root{
  --bg:${C.bg}; --card:${C.card}; --ink:${C.ink}; --soft:${C.inkSoft};
  --faint:${C.inkFaint}; --pine:${C.pine}; --pine-dk:${C.pineDk}; --accent:${C.pine};
  --line:${C.line}; --lsoft:${C.lineSoft};
  --lime:#C6E377; --blue:#88B0C5; --cream:#F5F3EF;
  --tint:#F2EFE8; --track:#E9E6DD; --hover:#E7E3DA;
  --sans:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text",system-ui,"Segoe UI",Roboto,sans-serif;
  --mono:ui-monospace,"SF Mono",SFMono-Regular,Menlo,Consolas,monospace;
  --sh:0 1px 2px rgba(20,24,16,.04), 0 6px 22px rgba(20,30,16,.06);
  --sh-lg:0 16px 50px rgba(18,40,28,.14);
  min-height:100vh; min-height:100dvh; background:var(--bg); color:var(--ink);
  font-family:var(--sans); -webkit-font-smoothing:antialiased; letter-spacing:-0.01em;
  transition:background .25s ease, color .25s ease;
}
.tl-root[data-theme="dark"]{
  --bg:#0F1613; --card:#19211C; --ink:#ECEEE9; --soft:#A9B0A6;
  --faint:#727A70; --pine:#124536; --pine-dk:#0B2C23; --accent:#C6E377;
  --line:#2A332D; --lsoft:#222A24;
  --tint:#222C26; --track:#283129; --hover:#283129; --cream:#ECEEE9;
  --sh:0 1px 2px rgba(0,0,0,.30), 0 6px 22px rgba(0,0,0,.36);
  --sh-lg:0 16px 50px rgba(0,0,0,.55);
}
.tl-root *{box-sizing:border-box;}
.tl-mono{font-family:var(--mono); letter-spacing:0;}
.tl-faint{color:var(--faint); font-size:13.5px;}
.tl-wrap{max-width:880px; margin:0 auto; padding:0 22px;}

/* header */
.tl-head{background:var(--pine); border-bottom:1px solid var(--pine-dk); position:relative; padding-top:env(safe-area-inset-top);}
.tl-theme-btn{position:absolute; top:50%; right:18px; transform:translateY(-50%);
  width:38px; height:38px; display:flex; align-items:center; justify-content:center;
  background:rgba(255,255,255,.10); border:1px solid rgba(255,255,255,.18); border-radius:11px;
  color:#fff; cursor:pointer; transition:background .15s, border-color .15s; z-index:2;}
.tl-theme-btn:hover{background:rgba(255,255,255,.18); border-color:rgba(255,255,255,.30);}
.tl-theme-ico{width:19px; height:19px;}
.tl-head-inner{max-width:880px; margin:0 auto; padding:18px 22px 16px;
  display:flex; justify-content:center; align-items:center; gap:20px; flex-wrap:wrap;}
.tl-brand{display:flex; align-items:center; gap:14px; line-height:1;}
.tl-logo{height:46px; width:auto; display:block; flex:none; filter:brightness(0) invert(1) drop-shadow(0 5px 14px rgba(16,59,47,.20));}
.tl-wordmark{height:18px; width:auto; display:block; filter:brightness(0) invert(1);}
.tl-sub{display:none;}
.tl-stats{display:flex; gap:24px;}
.tl-stat{text-align:right;}
.tl-stat-n{font-size:21px; font-weight:700; line-height:1; letter-spacing:-0.02em; color:var(--ink);}
.tl-stat-l{font-size:10px; letter-spacing:.06em; text-transform:uppercase; color:var(--faint); margin-top:6px; font-weight:600;}

/* tabs — segmented control, active = lime */
.tl-tabs{background:var(--bg);}
.tl-tabs-inner{max-width:880px; margin:0 auto; padding:14px 22px 16px; display:flex; overflow-x:auto; scrollbar-width:none;}
.tl-tabs-inner::-webkit-scrollbar{display:none;}
.tl-seg{display:inline-flex; gap:3px; background:var(--tint); border:1px solid var(--line); border-radius:13px; padding:3px; flex:none;}
.tl-tab{background:none; border:none; cursor:pointer; font-family:var(--sans); font-size:14px; font-weight:600; white-space:nowrap;
  color:var(--soft); padding:8px 20px; border-radius:10px; letter-spacing:-0.01em; transition:all .15s;}
.tl-tab:hover{color:var(--ink);}
.tl-tab-on{color:#1c3322; background:var(--lime); box-shadow:0 1px 3px rgba(16,59,47,.16);}

/* my lawn */
.tl-lawn{margin-top:22px; display:flex; flex-direction:column; gap:14px;}
.tl-lawn-head{display:flex; justify-content:space-between; align-items:flex-end; gap:16px; flex-wrap:wrap;}
.tl-lawn-head h2{font-size:26px; font-weight:700; letter-spacing:-0.025em; margin:0;}
.tl-lawn-sub{color:var(--soft); font-size:14px; margin:6px 0 0;}
.tl-lawn-total{text-align:right;}
.tl-lawn-num{font-size:30px; font-weight:700; letter-spacing:-0.03em; color:var(--accent); display:block; line-height:1;}
.tl-lawn-lbl{font-size:11px; letter-spacing:.05em; text-transform:uppercase; color:var(--faint); font-weight:600;}
.tl-zonecard{background:var(--card); border:1px solid var(--line); box-shadow:var(--sh); border-radius:20px; padding:18px 19px; display:flex; flex-direction:column; gap:14px;}
.tl-zc-top{display:flex; align-items:center; gap:12px;}
.tl-zc-name{flex:1; font-weight:600; font-size:16px;}
.tl-season{font-size:10px; font-weight:700; letter-spacing:.07em; text-transform:uppercase; border-radius:6px; padding:4px 9px; white-space:nowrap;}
.tl-season-c{color:#3D6E84; background:rgba(136,176,197,.22);}
.tl-season-w{color:#C0552E; background:rgba(216,99,60,.15);}
.tl-zc-grid{display:grid; grid-template-columns:repeat(2,1fr); gap:14px;}
.tl-lawn-add{align-self:flex-start; margin-top:2px;}
.tl-loc-badge{font-size:10.5px; font-weight:600; letter-spacing:.04em; text-transform:uppercase; color:var(--faint); background:var(--tint); border-radius:6px; padding:4px 9px;}

/* home dashboard */
.tl-home{margin-top:22px; display:flex; flex-direction:column; gap:16px;}
.tl-hero{background:var(--card); border:1px solid var(--line); box-shadow:var(--sh); border-radius:22px; padding:24px 26px;
  display:flex; align-items:center; justify-content:space-between; gap:18px; flex-wrap:wrap;}
.tl-hero-greet{font-size:28px; font-weight:700; letter-spacing:-0.03em; color:var(--ink);}
.tl-hero-date{font-size:14px; color:var(--soft); margin-top:6px;}
.tl-kpis{display:grid; grid-template-columns:repeat(4,1fr); gap:14px;}
.tl-kpi{background:var(--card); border:1px solid var(--line); box-shadow:var(--sh); border-radius:18px; padding:18px 18px; display:flex; flex-direction:column; gap:7px;}
.tl-kpi-n{font-size:26px; font-weight:700; letter-spacing:-0.03em; color:var(--accent); line-height:1;}
.tl-kpi-l{font-size:11px; letter-spacing:.04em; text-transform:uppercase; color:var(--faint); font-weight:600;}
.tl-home-grid{display:grid; grid-template-columns:1fr 1fr; gap:14px; align-items:start;}
.tl-home-card{padding:20px 20px;}
.tl-home-h{font-size:13px; font-weight:700; letter-spacing:.04em; text-transform:uppercase; color:var(--soft); margin-bottom:8px;}
.tl-rowitem{display:flex; align-items:center; gap:11px; width:100%; text-align:left; background:none; border:none; cursor:pointer;
  padding:11px 0; border-top:1px solid var(--line); font-family:inherit;}
.tl-rowitem:first-of-type{border-top:none;}
.tl-rowitem-main{flex:1; min-width:0; display:flex; flex-direction:column; gap:2px;}
.tl-rowitem-name{font-size:14.5px; font-weight:600; color:var(--ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1.25;}
.tl-rowitem-sub{font-size:12px; color:var(--faint); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1.2;}
.tl-rowitem-date{font-size:12.5px; color:var(--soft); white-space:nowrap; flex:none; font-weight:500;}
.tl-rowitem-tag{font-size:12px; font-weight:700; color:var(--accent); background:var(--tint); border-radius:7px; padding:4px 10px; white-space:nowrap; flex:none;}
.tl-bars{display:flex; align-items:flex-end; justify-content:space-between; gap:5px; height:86px; padding-top:6px;}
.tl-bar-col{flex:1; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; gap:7px; height:100%;}
.tl-bar{width:100%; max-width:22px; border-radius:5px 5px 2px 2px; transition:height .4s cubic-bezier(.4,0,.2,1);}
.tl-bar-lbl{font-size:10px; font-weight:600; color:var(--faint);}
.tl-bar-on{color:var(--accent);}
.tl-prow-unit{align-items:center;}
.tl-prow-unit .tl-in{flex:0 0 120px;}

/* calendar */
.tl-calwrap{margin-top:0;}
.tl-log{margin-top:22px; display:flex; flex-direction:column; gap:16px;}
.tl-log-head{display:flex; justify-content:space-between; align-items:flex-end; gap:16px; flex-wrap:wrap;}
.tl-log-head h2{font-size:26px; font-weight:700; letter-spacing:-0.025em; margin:0;}
.tl-log-sub{color:var(--soft); font-size:14px; margin:6px 0 0; max-width:520px;}
.tl-loglist .tl-group:first-child .tl-year{margin-top:0;}
.tl-cal-head{display:flex; align-items:center; justify-content:space-between; gap:14px; margin-bottom:16px;}
.tl-cal-head h2{font-size:19px; font-weight:700; letter-spacing:-0.02em; margin:0;}
.tl-cal-nav{display:flex; align-items:center; gap:8px;}
.tl-cal-btn{width:36px; height:36px; border-radius:10px; border:1px solid var(--line); background:var(--card); color:var(--ink); font-size:20px; line-height:1; cursor:pointer; transition:background .14s;}
.tl-cal-btn:hover{background:var(--tint);}
.tl-cal-today{border:1px solid var(--line); background:var(--card); color:var(--accent); font-weight:600; font-size:13px; border-radius:10px; padding:0 14px; height:36px; cursor:pointer; transition:background .14s;}
.tl-cal-today:hover{background:var(--tint);}
.tl-cal-dow{display:grid; grid-template-columns:repeat(7,1fr); gap:8px; margin-bottom:8px;}
.tl-cal-dow span{font-size:11px; font-weight:700; letter-spacing:.04em; text-transform:uppercase; color:var(--faint); text-align:center;}
.tl-cal-grid{display:grid; grid-template-columns:repeat(7,1fr); gap:8px;}
.tl-cal-cell{min-height:96px; background:var(--card); border:1px solid var(--line); border-radius:13px; padding:8px; cursor:pointer; transition:box-shadow .14s, border-color .14s; display:flex; flex-direction:column; gap:5px; overflow:hidden;}
.tl-cal-cell:hover{box-shadow:var(--sh); border-color:rgba(34,34,34,.18);}
.tl-cal-out{background:transparent; border:none; cursor:default;}
.tl-cal-out:hover{box-shadow:none;}
.tl-cal-num{font-size:13px; font-weight:600; color:var(--soft);}
.tl-cal-is-today{border-color:var(--accent); box-shadow:0 0 0 1px var(--accent);}
.tl-cal-is-today .tl-cal-num{color:var(--accent);}
.tl-cal-evs{display:flex; flex-direction:column; gap:4px; min-width:0;}
.tl-cal-ev{display:flex; align-items:center; gap:5px; background:var(--tint); border:none; border-radius:6px; padding:3px 6px; cursor:pointer; width:100%; text-align:left; transition:background .12s;}
.tl-cal-ev:hover{background:var(--hover);}
.tl-cal-evdot{width:7px; height:7px; border-radius:50%; flex:none;}
.tl-cal-evname{font-size:11px; font-weight:600; color:var(--ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}
.tl-cal-more{font-size:10.5px; color:var(--faint); font-weight:600; padding-left:2px;}
.tl-cal-tip{margin-top:14px;}

/* nitrogen board */
.tl-board{background:var(--card); border:1px solid var(--line); box-shadow:var(--sh); border-radius:22px; padding:22px 24px; margin-top:22px;}
.tl-log-top{align-items:stretch;}
.tl-log-top > .tl-board{margin-top:0;}
.tl-log-top .tl-home-card{padding:22px 24px;}
.tl-pie-wrap{display:flex; align-items:center; gap:20px; flex-wrap:wrap;}
.tl-donut{width:128px; height:128px; flex:none;}
.tl-donut-n{font-size:9px; font-weight:700; fill:var(--ink); letter-spacing:-0.5px;}
.tl-donut-l{font-size:3.4px; font-weight:600; fill:var(--faint); text-transform:uppercase; letter-spacing:.3px;}
.tl-pie-legend{display:flex; flex-direction:column; gap:8px; flex:1; min-width:120px;}
.tl-pie-leg{display:flex; align-items:center; gap:9px;}
.tl-pie-dot{width:10px; height:10px; border-radius:3px; flex:none;}
.tl-pie-lbl{font-size:13px; font-weight:600; color:var(--ink); flex:1; min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}
.tl-pie-val{font-size:13px; font-weight:700; color:var(--soft);}
.tl-board-head{display:flex; justify-content:space-between; align-items:center; gap:14px; flex-wrap:wrap;}
.tl-board-head h2{font-size:18px; font-weight:700; letter-spacing:-0.02em; margin:0;}
.tl-board-year{color:var(--faint); font-weight:500;}
.tl-target{display:inline-flex; align-items:center; gap:7px; font-size:11px; letter-spacing:.04em; text-transform:uppercase; color:var(--soft); font-weight:600;}
.tl-target-in{width:60px; border:1px solid var(--line); border-radius:9px; padding:6px 9px; font-size:13px; text-align:center; background:var(--tint); color:var(--ink);}
.tl-target-in:focus{outline:none; border-color:var(--accent); box-shadow:0 0 0 3px rgba(16,59,47,.15);}
.tl-board-grid{display:flex; flex-direction:column; gap:15px; margin-top:18px;}
.tl-zline-top{display:flex; justify-content:space-between; align-items:baseline; margin-bottom:7px;}
.tl-zname{font-size:14px; font-weight:600;}
.tl-zval{font-size:15px; font-weight:700; color:var(--accent); letter-spacing:-0.01em;}
.tl-zunit{font-size:10.5px; color:var(--faint); font-weight:500;}
.tl-track{height:8px; background:var(--track); border-radius:99px; overflow:hidden;}
.tl-fill{height:100%; border-radius:99px; transition:width .4s cubic-bezier(.4,0,.2,1);}
.tl-board-foot{margin:17px 0 0; font-size:12px; color:var(--faint); line-height:1.55;}

/* toolbar */
.tl-add{background:var(--lime); color:#1c3322; border:none; border-radius:13px; padding:12px 20px; font-size:14.5px; font-weight:600;
  cursor:pointer; white-space:nowrap; letter-spacing:-0.01em; box-shadow:0 3px 12px rgba(16,59,47,.22); transition:transform .12s, background .15s, box-shadow .15s;}
.tl-add:hover{background:#B5D85C; transform:translateY(-1px); box-shadow:0 6px 18px rgba(16,59,47,.28);}
.tl-add:active{transform:translateY(0);}
.tl-add-list{display:block; width:100%; text-align:center; margin-bottom:4px;}
.tl-chips{display:flex; gap:8px; flex-wrap:wrap; align-items:center;}
.tl-chip{display:inline-flex; align-items:center; gap:7px; border:1px solid var(--line); border-radius:99px; padding:7px 14px;
  font-size:12.5px; font-weight:600; cursor:pointer; background:var(--card); color:var(--soft); transition:all .14s;}
.tl-chip:hover{transform:translateY(-1px); box-shadow:var(--sh);}
.tl-dot{width:8px; height:8px; border-radius:50%; flex:none;}
.tl-manage{background:none; border:none; cursor:pointer; font-size:13px; font-weight:600; color:var(--accent); padding:6px 4px; letter-spacing:-0.01em;}
.tl-manage:hover{opacity:.7;}

/* list */
.tl-main{max-width:880px; margin:0 auto; padding:22px 22px 80px;}
.tl-group{margin-top:10px;}
.tl-group:first-child{margin-top:0;}
.tl-group:first-child .tl-year{margin-top:18px;}
.tl-year{display:flex; align-items:center; gap:14px; margin:26px 0 16px;}
.tl-year span:first-child{font-size:15px; font-weight:700; letter-spacing:-0.01em; color:var(--soft);}
.tl-year-line{flex:1; height:1px; background:var(--line);}
.tl-year-count{font-family:var(--mono); font-size:12px; color:var(--faint);}
.tl-cards{display:flex; flex-direction:column; gap:13px;}
.tl-card{display:flex; background:var(--card); border:1px solid var(--line); box-shadow:var(--sh); border-radius:18px; overflow:hidden; transition:box-shadow .18s, transform .18s;}
.tl-card:hover{box-shadow:var(--sh-lg); transform:translateY(-2px);}
.tl-spine{width:4px; flex:none;}
.tl-card-body{padding:16px 18px 17px; flex:1; min-width:0;}
.tl-card-top{display:flex; align-items:center; gap:10px; flex-wrap:wrap;}
.tl-date{font-family:var(--mono); font-size:12px; font-weight:700; letter-spacing:.02em; color:var(--soft);}
.tl-tag{font-size:10.5px; font-weight:700; letter-spacing:.05em; text-transform:uppercase; border:1px solid; border-radius:6px; padding:3px 8px;}
.tl-zonepill{font-size:11px; font-weight:600; color:var(--soft); background:var(--tint); border-radius:7px; padding:3px 10px;}
.tl-actions{margin-left:auto; display:flex; gap:14px; opacity:0; transition:opacity .15s;}
.tl-card:hover .tl-actions{opacity:1;}
.tl-link{background:none; border:none; cursor:pointer; font-size:12.5px; font-weight:600; color:var(--faint); padding:0;}
.tl-link:hover{color:var(--accent);}
.tl-del:hover{color:#C0552E;}
.tl-product{font-size:19px; font-weight:700; letter-spacing:-0.02em; margin:12px 0 0; line-height:1.2;}
.tl-specs{display:flex; flex-wrap:wrap; gap:7px; margin-top:13px;}
.tl-spec{display:inline-flex; align-items:baseline; gap:7px; background:var(--tint); border:none; border-radius:9px; padding:6px 11px;}
.tl-spec-k{font-size:9.5px; letter-spacing:.08em; color:var(--faint); font-weight:700;}
.tl-spec-v{font-size:12.5px; color:var(--ink); font-weight:700;}
.tl-meta{margin-top:12px; font-size:13px; color:var(--soft); display:flex; gap:8px; flex-wrap:wrap;}
.tl-mid{color:var(--faint);}
.tl-notes{margin:10px 0 0; font-size:13.5px; line-height:1.55; color:var(--soft);}
.tl-next{margin-top:12px; font-size:12px; color:var(--faint); border-top:1px solid var(--line); padding-top:11px;}
.tl-next strong{color:var(--soft);}

/* empty */
.tl-empty{color:var(--faint); padding:40px 0; text-align:center;}
.tl-empty-box{background:var(--card); border:1px solid var(--line); box-shadow:var(--sh); border-radius:22px; padding:50px 24px; text-align:center; margin-top:18px;}
.tl-empty-h{font-size:21px; font-weight:700; letter-spacing:-0.02em; margin:0;}
.tl-empty-p{color:var(--soft); font-size:14.5px; margin:10px 0 22px; line-height:1.5;}

/* panel / modal */
.tl-scrim{position:fixed; inset:0; background:rgba(34,34,34,.42); backdrop-filter:blur(8px); -webkit-backdrop-filter:blur(8px);
  display:flex; justify-content:center; align-items:flex-start; overflow-y:auto; z-index:50; animation:tlFade .2s ease;
  padding:max(24px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(24px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));}
.tl-panel{background:var(--card); width:100%; max-width:560px; border-radius:24px; box-shadow:var(--sh-lg); animation:tlRise .26s cubic-bezier(.2,.7,.2,1); margin:auto 0;}
.tl-panel-sm{max-width:430px;}
.tl-panel-head{display:flex; align-items:center; justify-content:space-between; padding:22px 24px; border-bottom:1px solid var(--line);}
.tl-panel-head h2{font-size:20px; font-weight:700; letter-spacing:-0.02em; margin:0;}
.tl-x{background:var(--tint); border:none; width:30px; height:30px; border-radius:50%; font-size:20px; line-height:1; color:var(--soft); cursor:pointer; transition:background .14s;}
.tl-x:hover{background:var(--hover); color:var(--ink);}
.tl-form{padding:22px 24px; display:flex; flex-direction:column; gap:16px;}
.tl-row{display:flex; gap:13px;}
.tl-row .tl-field{flex:1; min-width:0;}
.tl-field{display:flex; flex-direction:column; gap:7px;}
.tl-label{font-size:11px; letter-spacing:.04em; text-transform:uppercase; color:var(--soft); font-weight:600;}
.tl-req{color:#C0552E; margin-left:3px;}
.tl-in{width:100%; border:1px solid var(--line); border-radius:12px; padding:11px 13px; font-size:15px; font-family:inherit;
  background:var(--card); color:var(--ink); letter-spacing:-0.01em; transition:border-color .14s, box-shadow .14s;}
.tl-in::placeholder{color:var(--faint);}
.tl-in:focus{outline:none; border-color:var(--accent); box-shadow:0 0 0 3px rgba(16,59,47,.15);}
.tl-area{resize:vertical; line-height:1.5;}
.tl-inline-link{align-self:flex-start; background:none; border:none; padding:2px 0 0; cursor:pointer; font-size:12.5px;
  font-weight:600; color:var(--accent); font-family:inherit;}
.tl-inline-link:hover{opacity:.7;}
.tl-catgrid{display:flex; flex-wrap:wrap; gap:8px;}
.tl-catbtn{border:1px solid var(--line); border-radius:11px; padding:8px 14px; font-size:13px; font-weight:600; cursor:pointer; background:var(--card); color:var(--soft); transition:all .14s;}
.tl-catbtn:hover{transform:translateY(-1px); box-shadow:var(--sh);}
.tl-ratepick{display:flex; gap:8px; flex-wrap:wrap;}
.tl-rateopt{display:flex; flex-direction:column; align-items:flex-start; gap:2px; border:1px solid var(--line); border-radius:11px; padding:7px 13px; font-size:13px; font-weight:600; cursor:pointer; background:var(--card); color:var(--soft); transition:all .14s; font-family:inherit;}
.tl-rateopt:hover{transform:translateY(-1px); box-shadow:var(--sh);}
.tl-rateopt-on{border-color:var(--lime); background:var(--lime); color:#1c3322;}
.tl-rateopt-v{font-size:11px; font-weight:700; opacity:.85;}
.tl-kindtoggle{display:flex; gap:0; background:var(--tint); border:1px solid var(--line); border-radius:13px; padding:3px;}
.tl-kindbtn{flex:1; background:none; border:none; cursor:pointer; font-family:var(--sans); font-size:13.5px; font-weight:600;
  color:var(--soft); padding:9px 12px; border-radius:10px; letter-spacing:-0.01em; transition:all .15s;}
.tl-kindbtn-on{background:var(--card); color:var(--accent); box-shadow:0 1px 3px rgba(16,59,47,.14);}
.tl-tag-act{color:var(--soft); border-color:var(--line); background:var(--tint);}

/* calc blocks */
.tl-calc{background:var(--tint); border:1px solid var(--line); border-radius:16px; padding:16px 17px; display:flex; flex-direction:column; gap:13px;}
.tl-calc-head{font-size:12px; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:var(--accent);}
.tl-calc-row{display:flex; align-items:flex-end; gap:11px;}
.tl-calc-row .tl-field{flex:1;}
.tl-calc-op{font-family:var(--mono); font-size:12px; color:var(--soft); padding-bottom:12px; white-space:nowrap;}
.tl-calc-note{font-size:12px; color:var(--faint); line-height:1.55; margin:0;}
.tl-cost-pre{font-size:12.5px; color:var(--faint); white-space:nowrap;}
.tl-rate-hint{color:var(--accent) !important; font-weight:600;}

/* product library */
.tl-lib{margin-top:22px;}
.tl-lib-head{display:flex; align-items:center; justify-content:space-between; gap:14px;}
.tl-lib-head h2{font-size:24px; font-weight:700; letter-spacing:-0.025em; margin:0;}
.tl-lib-note{font-size:13.5px; color:var(--soft); margin:8px 0 4px;}
.tl-lib-group{margin-top:22px;}
.tl-lib-gh{display:flex; align-items:center; gap:9px; font-size:12px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:var(--soft); margin-bottom:11px;}
.tl-lib-count{margin-left:2px; font-size:11px; font-weight:700; color:var(--faint); background:var(--tint); border-radius:99px; padding:1px 8px; letter-spacing:0;}
.tl-libcard{padding:16px 18px; margin-bottom:11px; display:flex; flex-direction:column; gap:12px;}
.tl-lib-top{display:flex; align-items:center; gap:10px;}
.tl-lib-name{flex:1; min-width:0; border:none; background:none; font-family:var(--sans); font-size:16px; font-weight:700; color:var(--ink); letter-spacing:-0.01em; padding:2px 0;}
.tl-lib-name:focus{outline:none; border-bottom:1.5px solid var(--accent);}
.tl-lib-purpose{margin:-4px 0 0; font-size:13.5px; line-height:1.5; color:var(--soft); letter-spacing:-0.01em;}
.tl-lib-name-ro{margin:0; font-size:16px; font-weight:700; color:var(--ink); letter-spacing:-0.01em; line-height:1.2;}
.tl-lib-meta{display:flex; gap:10px; margin:0; font-size:13px; line-height:1.5; color:var(--ink);}
.tl-lib-meta-l{flex:0 0 96px; font-size:10.5px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:var(--faint); padding-top:3px;}
.tl-buy{align-self:flex-start; display:inline-flex; align-items:center; gap:5px; margin-top:2px; font-size:12.5px; font-weight:600; color:var(--accent); text-decoration:none;}
.tl-buy:hover{text-decoration:underline;}
.tl-rate-row{display:flex; align-items:center; gap:8px; flex-wrap:wrap;}
.tl-rate-num{flex:0 0 84px; text-align:center;}
.tl-rate-dash{color:var(--faint); font-weight:600;}
.tl-rate-unit{font-size:13px; color:var(--soft); white-space:nowrap;}
.tl-lib-tags{display:flex; flex-wrap:wrap; gap:8px;}
.tl-lib-sel{flex:0 0 auto; max-width:170px;}
.tl-lib-unit{flex:0 0 86px;}
.tl-lib-tags .tl-in{font-size:13px;}
.tl-pcard-new .tl-lib-top{gap:8px;}

/* footer + manager rows */
.tl-panel-foot{display:flex; justify-content:flex-end; gap:11px; padding:16px 24px 24px; border-top:1px solid var(--line);}
.tl-ghost{background:var(--tint); border:none; border-radius:12px; padding:11px 20px; font-size:14.5px; font-weight:600; color:var(--soft); cursor:pointer; font-family:inherit; transition:background .14s;}
.tl-ghost:hover{background:var(--hover);}
.tl-save{background:var(--lime); color:#1c3322; border:none; border-radius:12px; padding:11px 22px; font-size:14.5px; font-weight:600; cursor:pointer; letter-spacing:-0.01em; box-shadow:0 3px 12px rgba(16,59,47,.22); transition:background .15s, box-shadow .15s;}
.tl-save:hover:not(:disabled){background:#B5D85C; box-shadow:0 6px 18px rgba(16,59,47,.28);}
.tl-save:disabled{opacity:.4; cursor:not-allowed; box-shadow:none;}
.tl-zrow{display:flex; gap:10px; align-items:center;}
.tl-zrow .tl-in{flex:1;}
.tl-zarea{flex:0 0 96px !important; text-align:right;}
.tl-zsqft{font-size:11px; color:var(--faint); font-weight:500;}
.tl-pcard{background:var(--card); border:1px solid var(--line); border-radius:14px; padding:13px 14px; display:flex; flex-direction:column; gap:10px;}
.tl-pcard-new{background:var(--tint); border:1px dashed var(--line);}
.tl-prow{display:flex; gap:10px; align-items:center;}
.tl-prow .tl-in{flex:1; min-width:0;}
.tl-prow-cat{flex:0 0 38%;}
.tl-prow-spacer{flex:1;}

@keyframes tlFade{from{opacity:0;}to{opacity:1;}}
@keyframes tlRise{from{opacity:0; transform:translateY(16px) scale(.98);}to{opacity:1; transform:none;}}

/* Bottom Navigation Bar */
.tl-bottom-nav{position:fixed; bottom:0; left:0; right:0; height:80px; padding-bottom:env(safe-area-inset-bottom); box-sizing:content-box; background:var(--pine); border-top:1px solid var(--pine-dk); display:flex; justify-content:space-around; align-items:center; box-shadow:0 -4px 12px rgba(16,59,47,.15); z-index:40; display:none;}
.tl-root{display:flex; flex-direction:column; min-height:100vh;}
@media (max-width:600px){.tl-bottom-nav{display:flex;}}
.tl-nav-btn{flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; background:none; border:none; cursor:pointer; padding:12px 0 10px; transition:all .2s ease; color:#FFFFFF; font-family:var(--sans); position:relative;}
.tl-nav-btn:hover{color:var(--lime);}
.tl-nav-btn.tl-nav-active{color:var(--lime);}
.tl-nav-btn.tl-nav-active::after{content:''; position:absolute; bottom:0; left:50%; transform:translateX(-50%); width:24px; height:2px; background:var(--lime); border-radius:1px;}
.tl-nav-icon{width:22px; height:22px; stroke:currentColor; stroke-linecap:round; stroke-linejoin:round; transition:color .2s ease;}
.tl-nav-grass{display:inline-block; stroke:none; background-color:currentColor; -webkit-mask:url("${GRASS_MASK}") center/contain no-repeat; mask:url("${GRASS_MASK}") center/contain no-repeat; transition:background-color .2s ease;}
.tl-nav-label{font-size:10px; font-weight:600; letter-spacing:.5px; text-transform:uppercase; transition:color .2s ease;}

@media (max-width:600px){
  .tl-head-inner{align-items:center;}
  .tl-stats{gap:18px;}
  .tl-stat-n{font-size:18px;}
  .tl-row{flex-direction:column; gap:15px;}
  .tl-calc-row{flex-direction:column; align-items:stretch; gap:11px;}
  .tl-calc-op{padding-bottom:0;}
  .tl-actions{opacity:1;}
  .tl-prow{flex-wrap:wrap;}
  .tl-prow-cat{flex:1 0 100%;}
  .tl-zc-grid{grid-template-columns:1fr;}
  .tl-tab{padding:8px 16px;}
  .tl-tabs-desktop{display:none;}
  .tl-root{padding-bottom:calc(88px + env(safe-area-inset-bottom));}
  /* prevent iOS Safari auto-zoom when focusing inputs (needs >=16px) */
  .tl-in, .tl-target-in, .tl-lib-tags .tl-in, .tl-lib-name, select.tl-in, textarea.tl-in{font-size:16px;}
  .tl-kpis{grid-template-columns:1fr 1fr;}
  .tl-home-grid{grid-template-columns:1fr;}
  .tl-hero-greet{font-size:24px;}
  .tl-cal-grid{gap:5px;}
  .tl-cal-dow{gap:5px;}
  .tl-cal-cell{min-height:62px; padding:5px; border-radius:10px;}
  .tl-cal-evname{display:none;}
  .tl-cal-ev{padding:3px; justify-content:center;}
  .tl-cal-evdot{width:8px; height:8px;}
  .tl-cal-more{font-size:9px;}
}
@media (prefers-reduced-motion:reduce){
  .tl-root *{animation:none !important; transition:none !important;}
}
`;
