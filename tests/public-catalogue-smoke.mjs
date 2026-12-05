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

assert.match(productHtml, /js\/product\.js\?v=20261205-4/, "the detail page must load the current product script");
assert.match(productHtml, /css\/pages\.css\?v=20261205-1/, "the detail page must load the current styles");
assert.match(listingHtml, /js\/products\.js\?v=20261205-4/, "the catalogue page must load the current product script");
assert.match(homeHtml, /js\/products\.js\?v=20261205-4/, "the home page must load the current product script");
assert.match(pagesCss, /\.product-specifications/, "technical specifications must have responsive presentation styles");
assert.match(pagesCss, /availability-unavailable/, "unavailable status must be visually distinguishable");
assert.match(placeholder, /<svg[\s>]/, "the placeholder asset must be a valid SVG document");

console.log("Public product catalogue smoke tests passed.");