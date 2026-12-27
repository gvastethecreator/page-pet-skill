// Run with Node before publishing the site.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = file => readFileSync(new URL("./SKILLS/page-pet/" + file, import.meta.url), "utf8");
for (const part of ["", "playground/"]) {
  const en = read(part + "index.html");
  const es = read("es/" + part + "index.html");
  const root = "https://gvastethecreator.github.io/page-pet-skill/" + part;
  const translated = "https://gvastethecreator.github.io/page-pet-skill/es/" + part;
  for (const [lang, html, url] of [["en", en, root], ["es", es, translated]]) {
    for (const token of [
      '<html lang="' + lang + '"',
      'rel="canonical" href="' + url + '"',
      'property="og:url" content="' + url + '"',
      'hreflang="en" href="' + root + '"',
      'hreflang="es" href="' + translated + '"',
      'hreflang="x-default" href="' + root + '"',
      'data-language="en"', 'data-language="es"',
    ]) assert.ok(html.includes(token), lang + " missing " + token);
    assert.match(html, /name="description" content="[^"]+"/);
  }
  assert.notEqual(en.match(/name="description" content="([^"]+)/)[1],
                  es.match(/name="description" content="([^"]+)/)[1]);
  const structure = html => html.split(/<body\b/)[1].replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")
    .match(/<\w+|\b(?:alt|aria-label|placeholder|title)="/g);
  assert.deepEqual(structure(es), structure(en), "Check both translations and accessible labels");
}
