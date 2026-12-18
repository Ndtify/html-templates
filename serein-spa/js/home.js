// Home: earliest date in the quick form, treatment panels, gift card shine
{
  const date = document.querySelector('#q-date');
  const d = new Date();
  d.setDate(d.getDate() + 1);
  if (d.getDay() === 1) d.setDate(d.getDate() + 1); // closed on Mondays
  const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  date.min = date.value = iso;

  const panels = document.querySelectorAll('.panels li');
  const open = li => panels.forEach(p => p.classList.toggle('on', p === li));
  panels.forEach(li => ['pointerenter', 'focusin'].forEach(e => li.addEventListener(e, () => open(li))));

  const stage = document.querySelector('.stage');
  const card = stage.querySelector('.card');
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  stage.addEventListener('pointermove', e => {
    if (still.matches) return;
    const b = stage.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    card.style.setProperty('--x', x * 100 + '%');
    card.style.setProperty('--y', y * 100 + '%');
    card.style.setProperty('--ry', (x - .5) * 26 + 'deg');
    card.style.setProperty('--rx', (.5 - y) * 20 + 'deg');
  });
  stage.addEventListener('pointerleave', () => card.removeAttribute('style'));

  const gift = document.querySelector('#gift-form');
  gift.querySelectorAll('[name=worth]').forEach(i => i.addEventListener('change', () => {
    card.querySelector('.worth').textContent = '$' + i.value;
  }));

  // Demo only: send `new FormData(gift)` to your server here to take real orders
  gift.addEventListener('submit', e => {
    e.preventDefault();
    const email = gift.elements.email, ok = email.value && email.validity.valid;
    email.toggleAttribute('aria-invalid', !ok);
    if (!ok) email.setAttribute('aria-invalid', 'true');
    document.querySelector('#gift-note').textContent = ok
      ? `Thank you. Your $${gift.elements.worth.value} card is noted for ${email.value}. This is a demo form, so nothing was sent.`
      : 'Please add a valid email address.';
    if (!ok) email.focus();
  });
}
