const local = (en, es) => document.documentElement.lang === "es" ? es : en;
const pet = document.querySelector('#pet');
const nameEl = document.querySelector('#pet-name');
const roster = document.querySelector('#roster');
const stage = document.querySelector('.stage');
const placeholder = document.querySelector('#pet-placeholder');
const hint = document.querySelector('.hint');

pet.addEventListener('page-pet-ready', () => {
  stage.setAttribute('aria-busy', 'false');
  placeholder.hidden = true;
  pet.inert = false;
  hint.textContent = local("Move to look. Click to react.", "Mové el puntero para que te siga con la mirada. Hacé clic para que reaccione.");
});
pet.addEventListener('page-pet-error', () => {
  stage.setAttribute('aria-busy', 'false');
  stage.dataset.error = 'true';
  hint.textContent = local("Preview unavailable. Select the pet to retry.", "Vista previa no disponible. Elegí la mascota para volver a intentar.");
});

const catalog = await fetch(new URL('./assets/catalog.json', import.meta.url)).then(response => response.json());
const packs = await Promise.all(catalog.map(async entry => {
  const manifestUrl = new URL(entry, new URL('./assets/catalog.json', import.meta.url));
  const manifest = await fetch(manifestUrl).then(response => response.json());
  const folder = new URL('.', manifestUrl);
  return { name: manifest.name, manifestUrl: manifestUrl.href, thumb: new URL('thumb.webp', folder).href };
}));

function select(pack, button) {
  if (pet.getAttribute('src') === pack.manifestUrl && !stage.hasAttribute('data-error')) return;
  stage.removeAttribute('data-error');
  stage.setAttribute('aria-busy', 'true');
  placeholder.src = pack.thumb;
  placeholder.hidden = false;
  pet.inert = true;
  hint.textContent = local("Loading interactive preview\u2026", "Cargando la vista interactiva…");
  pet.removeAttribute('src');
  pet.setAttribute('src', pack.manifestUrl);
  describePet(pack.name);
  nameEl.textContent = pack.name;
  for (const card of roster.querySelectorAll('button')) {
    const active = card === button;
    card.classList.toggle('active', active);
    card.setAttribute('aria-pressed', String(active));
  }
}

for (const pack of packs) {
  const button = document.createElement('button');
  button.type = 'button';
  button.title = pack.name;
  button.setAttribute('aria-pressed', 'false');
  button.setAttribute('aria-label', pack.name);
  const image = document.createElement('img');
  image.src = pack.thumb;
  image.alt = '';
  image.width = 128;
  image.height = 128;
  const label = document.createElement('span');
  label.textContent = pack.name;
  button.append(image, label);
  button.addEventListener('click', () => select(pack, button));
  roster.append(button);
}

function describePet(name) {
  pet.setAttribute('label', name + local(': click to react', ': hacé clic para que reaccione'));
}
document.addEventListener('site-language', () => {
  describePet(nameEl.textContent);
  hint.textContent = stage.hasAttribute('data-error')
    ? local('Preview unavailable. Select the pet to retry.', 'Vista previa no disponible. Elegí la mascota para volver a intentar.')
    : local('Move to look. Click to react.', 'Mové el puntero para que te siga con la mirada. Hacé clic para que reaccione.');
});
select(packs[0], roster.firstElementChild);
