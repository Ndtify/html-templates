// Private dining: suggest a room and a food total, then check the enquiry
{
  const form = document.querySelector('#enquiry'), f = form.elements;
  const $ = id => document.getElementById(id);
  const rooms = [
    [12, 'The Plate Room', 'A room of your own with one round table for twelve.'],
    [24, 'The courtyard', 'All of the courtyard, set with round tables under the kumquat trees.'],
    [40, 'The whole house', 'Every table and the counter, on a Tuesday when we are closed to everyone else.'],
  ];
  const fit = () => {
    const n = +f.guests.value, [, name, text] = rooms.find(r => n <= r[0]);
    $('g-out').textContent = n;
    $('r-name').textContent = name;
    $('r-text').textContent = text;
    $('r-cost').textContent = '$' + (n * f.menu.value).toLocaleString('en-US');
  };
  form.addEventListener('input', fit);
  fit();

  const d = new Date();
  d.setDate(d.getDate() + 3);
  f.date.min = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');

  // On small screens the message moves up to the field it is about; the button may be off screen
  const note = $('p-note'), home = note.parentElement, small = matchMedia('(max-width:900px)');

  // Demo only: send `new FormData(form)` to your server here to take real enquiries
  form.addEventListener('submit', e => {
    e.preventDefault();
    const tuesday = f.date.value && new Date(f.date.value + 'T12:00').getDay() === 2, big = +f.guests.value > 24;
    const problems = [
      [f.name, f.name.value.trim() ? '' : 'Please add your name.'],
      [f.email, f.email.value && f.email.validity.valid ? '' : 'Please add a valid email address.'],
      [f.date, !f.date.value ? 'Please choose a date.' : f.date.validity.rangeUnderflow ? 'We need at least three days to prepare. Please choose a later date.' : big && !tuesday ? 'The whole house is available on Tuesdays. Please choose a Tuesday.' : !big && tuesday ? 'On Tuesdays we open only for groups of 25 or more. Please choose another day.' : ''],
    ];
    problems.forEach(([el, text]) => text ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'));
    const bad = problems.find(p => p[1]);
    (bad && small.matches ? bad[0].parentElement : home).append(note);
    note.textContent = bad ? bad[1] : `Thank you, ${f.name.value.trim().split(' ')[0]}. This is a demo form, so nothing was sent.`;
    if (bad) bad[0].focus();
  });
}
