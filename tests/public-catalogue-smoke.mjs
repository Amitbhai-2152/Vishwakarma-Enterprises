import assert from "node:assert/strict";
import fs from "node:fs";

const read = path => fs.readFileSync(new URL("../" + path, import.meta.url), "utf8");
const listing = read("js/products.js");
const repository = read("js/product-repository.js");
const detail = read("js/product.js");
const productHtml = read("product.html");
const listingHtml = read("products.html");
const homeHtml = read("index.html");
const pagesCss = read("css/pages.css");
const detailCss = read("css/product-detail.css");
const placeholder = read("images/product-placeholder.svg");

assert.doesNotMatch(listing, /starterProducts/, "the public website must not contain demo products as a live-catalogue fallback");
assert.match(listing, /catalogueUnavailable/, "the public website must show a clear catalogue load error");
assert.match(listing, /no sample products will be shown/, "a failed live-catalogue request must not fall back to sample products");
assert.match(listing, /function safeProductImage/, "catalogue cards must validate image URLs");
assert.match(listing, /escapeHTML\(name\)/, "product names must be escaped before HTML insertion");
assert.match(listing, /escapeHTML\(description\)/, "product descriptions must be escaped before HTML insertion");
assert.match(listing, /escapeHTML\(brand\)/, "product brands must be escaped before HTML insertion");
assert.match(listing, /escapeHTML\(category\)/, "product categories must be escaped before HTML insertion");
assert.match(listing, /escapeHTML\(item\)/, "brand filter values and labels must be escaped");
assert.match(listing, /availabilityCopy/, "product cards must show availability");

const expectedCategoryIds = ["plumbing","water","pumps","sanitary","bathroom","valves","hardware","electrical","irrigation","adhesives","other"];
const categoryIdsMatch = listing.match(/const categoryIds=(\[[^\]]*\]);/);
assert.ok(categoryIdsMatch, "the public catalogue must declare its supported category IDs");
assert.deepEqual(JSON.parse(categoryIdsMatch[1]), expectedCategoryIds, "public filters must cover every admin category exactly once and in the agreed order");
assert.match(listing, /categoryCopy\[language\(\)\]\[categoryId\]\|\|categoryId/, "product cards must display localized category labels with a safe fallback for unknown categories");
assert.match(listing, /categoryIds\.map\(id=>\(\{id,label:categoryCopy\[language\(\)\]\[id\]\}\)\)/, "category filters must use localized labels for every supported category");
assert.match(listing, /categories\.addEventListener\("change",renderCatalogue\)/, "category dropdown changes must update the catalogue");
assert.match(listing, /document\.getElementById\("categoryFilter"\)\?\.value\|\|"all"/, "catalogue filtering must read the selected category dropdown value");
assert.match(listingHtml, /<select id="categoryFilter" class="catalogue-select">/, "the catalogue page must provide a category dropdown");
assert.match(listingHtml, /<select id="brandFilter" class="catalogue-select">/, "the existing brand filter must remain available as a dropdown");
assert.match(listing, /categories\.value=selected/, "rebuilding localized filters must preserve the selected category");
assert.match(listing, /languageChanged",\(\)=>\{buildFilters\(\)/, "category dropdown labels must update on language changes even when no products are loaded");
assert.match(listing, /localizedCategory/, "catalogue search must also match localized category names");
const expectedCategoryLabels = [
  ["Plumbing Pipes & Fittings","प्लंबिंग पाइप और फिटिंग्स"],
  ["Water Storage","पानी भंडारण"],
  ["Pumps & Motors","पंप और मोटर"],
  ["Sanitaryware","सेनेटरीवेयर"],
  ["Bathroom Fittings","बाथरूम फिटिंग्स"],
  ["Valves & Taps","वाल्व और नल"],
  ["Hardware & Parts","हार्डवेयर और पार्ट्स"],
  ["Electrical","इलेक्ट्रिकल"],
  ["Agriculture & Irrigation","कृषि और सिंचाई"],
  ["Adhesives & Sealants","एडहेसिव और सीलेंट"],
  ["Other","अन्य"]
];
for (const [english, hindi] of expectedCategoryLabels) {
  assert.ok(listing.includes(JSON.stringify(english)), "missing English category label: " + english);
  assert.ok(listing.includes(JSON.stringify(hindi)), "missing Hindi category label: " + hindi);
}

assert.match(listing, /product-placeholder\.svg/, "missing or invalid product images must use a neutral placeholder");

assert.match(repository, /DEFAULT_IMAGE="images\/product-placeholder\.svg"/, "the data repository must use the neutral placeholder");
assert.match(repository, /gallery:\[image\]/, "the public data model must expose at most one product image");
assert.match(repository, /availability=\["confirm","available","on_order","unavailable"\]/, "legacy products must default to confirmation instead of claiming stock");
assert.match(listing, /confirm:"Confirm availability"/, "product cards must show confirmation for unverified stock");
assert.match(detail, /confirm:"Confirm availability"/, "product detail must show confirmation for unverified stock");
assert.match(repository, /specifications/, "the repository must preserve product specifications");

assert.match(detail, /function safeImage\(value\)/, "the detail page must validate product image URLs");
assert.match(detail, /specificationRows/, "the detail page must render technical specifications");
assert.match(detail, /escapeHTML\(row\.label\)/, "technical specification labels must be escaped");
assert.match(detail, /escapeHTML\(row\.value\)/, "technical specification values must be escaped");
assert.match(detail, /availabilityKey/, "the detail page must render product availability");
assert.match(detail, /product-placeholder\.svg/, "the detail page must use the neutral image placeholder");

assert.match(productHtml, /js\/product\.js\?v=20261217-2/, "the detail page must load the current product script");
assert.match(productHtml, /css\/pages\.css\?v=20261206-1/, "the detail page must load the current styles");
assert.match(listingHtml, /js\/products\.js\?v=20261206-1/, "the catalogue page must load the current product script");
assert.match(homeHtml, /js\/products\.js\?v=20261206-1/, "the home page must load the current product script");
assert.match(pagesCss, /\.catalogue-select-row/, "catalogue dropdown filters must have a dedicated layout");
assert.match(pagesCss, /\.catalogue-select:focus-visible/, "catalogue dropdowns must have a visible keyboard focus style");
assert.match(pagesCss, /@media\(max-width:600px\)\{\.catalogue-select-row/, "catalogue dropdowns must stack on narrow screens");
assert.match(pagesCss, /\.product-specifications/, "technical specifications must have responsive presentation styles");
assert.match(pagesCss, /availability-unavailable/, "unavailable status must be visually distinguishable");
assert.match(placeholder, /<svg[\s>]/, "the placeholder asset must be a valid SVG document");

// Product-family public display safeguards.
assert.match(repository, /const rawFamilyId=/, "the public data repository must normalize and preserve a valid Family ID");
assert.match(listing, /function familyCard\(items\)/, "the catalogue must render one card for a multi-brand product family");
assert.match(listing, /function renderProductCards\(items\)/, "catalogue and featured products must use safe family grouping");
assert.match(listing, /family-brand-option/, "family cards must link each brand to its own product record");
assert.match(listing, /availableBrands:"Available brands"/, "the English catalogue must label family brand choices");
assert.match(detail, /const familyProducts=/, "product details must find the other records in the same family");
assert.match(detail, /familyMarkup/, "product details must provide brand switching within a family");
assert.match(detail, /!sameFamily\(item\)/, "other brands in the same family must not be shown as unrelated products");
assert.match(detailCss, /\.product-family-switcher/, "brand choices on product details must have dedicated styling");
assert.match(pagesCss, /\.family-brand-option/, "brand choices in catalogue cards must have visible interactive styling");
assert.match(detail, /product-repository\.js\?v=20261206-1/, "product detail script must load the current repository normalizer");
console.log("Public product catalogue smoke tests passed.");

// The catalogue, detail page and receipt must load matching shopping-list assets.
const cartHtml = read("cart.html");
for (const html of [homeHtml, listingHtml, productHtml, cartHtml]) {
  assert.match(html, /src="js\/slip\.js\?v=20261217-6"/);
}
assert.match(productHtml, /src="js\/quantity-control\.js\?v=20261217-2"/);
assert.match(cartHtml, /type="module" src="js\/bill\.js\?v=20261217-7"/);
assert.match(read("css/bill.css"), /@media print/);
assert.match(read("js/slip.js"), /cart\.html/);
console.log("Shopping list entry points passed.");

const bill = read("js/bill.js");
const billStyle = read("css/bill.css");
assert.match(cartHtml, /css\/bill\.css\?v=20261217-5/);
assert.match(bill, /import\(['"]\.\/bill-pdf\.js\?v=20261217-5['"]\)/);
assert.match(bill, /\.\/bill-art\.js\?v=20261217-3/);
assert.match(read("js/bill-art.js"), /export function illustration/);
assert.match(read("js/bill-pdf.js"), /application\/pdf/);
assert.match(billStyle, /prefers-reduced-motion:\s*reduce/);
assert.match(billStyle, /prefers-reduced-motion:\s*no-preference/);
console.log("Invoice export and motion assets passed.");

// Test persistent estimate identity without a browser or external service.
const { allocateReference, readReference, referenceKey, seriesKey } = await import(
  "data:text/javascript;base64," + Buffer.from(read("js/estimate-reference.js")).toString("base64")
);
const memory = new Map();
const storage = {
  getItem: key => memory.get(key) ?? null,
  setItem: (key,val) => memory.set(key,val),
  removeItem: key => memory.delete(key)
};
let calls=0;
const random={getRandomValues(bytes){bytes.fill(calls++);return bytes;}};
const justBefore=new Date("2026-12-17T18:29:59.000Z");
const justAfter=new Date("2026-12-17T18:30:00.000Z");
const first=allocateReference(storage,justBefore,random);
assert.equal(first.number,"VE-000000-001");
assert.deepEqual(allocateReference(storage,justAfter,random),first,
  "same draft retains number and issue date across midnight");
// Old cached checkout versions write the legacy reference key independently.
storage.setItem('ve-estimate-reference-v1',JSON.stringify({number:'VE-261217-33KZFKNTXN',createdAt:justAfter.toISOString()}));
assert.deepEqual(allocateReference(storage,justAfter,random),first,'legacy tab cannot replace the current reference');
assert.match(read('js/slip.js'), new RegExp(referenceKey), 'all catalogue entry points must clear the current reference key');
storage.removeItem(referenceKey);
const second=allocateReference(storage,justAfter,random);
assert.equal(second.number,"VE-000000-002","sequence advances only for a new list");
storage.removeItem(referenceKey);
const third=allocateReference(storage,justAfter,random);
assert.equal(third.number,"VE-000000-003");
storage.setItem(referenceKey,JSON.stringify({...second,createdAt:"bad date"}));
assert.equal(readReference(storage),null,"reject invalid date");
storage.setItem(referenceKey,"invalid JSON");
assert.equal(readReference(storage),null,"reject malformed saved IDs");
assert.equal(allocateReference(storage,justAfter,random).number,"VE-000000-004");
storage.setItem(referenceKey,JSON.stringify({number:"VE-261217-33KZFKNTXN",createdAt:justAfter.toISOString()}));
assert.equal(allocateReference(storage,justAfter,random).number,"VE-000000-005","migrate old long preview format");
storage.removeItem(referenceKey);
storage.removeItem(seriesKey);
assert.equal(allocateReference(storage,justAfter,random).number,"VE-111111-001","new storage chooses a new series");
assert.match(bill,/estimate-reference\.js\?v=20261217-6/);
assert.match(bill,/a\.download=data\.reference/);
assert.doesNotMatch(read("js/translations.js")+bill,/काजपा/);
console.log("Persistent estimate number, IST rollover, and renewal checks passed.");

assert.match(bill,/Proprietor: Jitendra Kumar/);
assert.match(bill,/प्रो: जितेंद्र कुमार/);
assert.doesNotMatch(bill,/मालिक:/);
assert.match(read("js/bill-pdf.js"),/b\.proprietor/);
assert.match(bill,/Terms & conditions/);
assert.match(bill,/Delivery charge/);
assert.match(bill,/After shop confirmation/);
assert.doesNotMatch(bill,/\b(?:CGST|SGST|IGST|UTGST)\b/);
assert.match(read("js/bill-pdf.js"),/b\.terms/);
console.log("Business estimate terms and delivery breakdown checks passed.");
