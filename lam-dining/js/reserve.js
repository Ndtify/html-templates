// Reserve: two weeks of days, rules for times and seats, the ticket, and the checks before sending
{
  const form = document.querySelector('#book'), f = form.elements, q = new URLSearchParams(location.search);
  const $ = id => document.getElementById(id);
  const all = name => [...form.querySelectorAll(`[name="${name}"]`)];
  const picked = name => all(name).find(i => i.checked);
  const iso = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  const day = v => new Date(v + 'T12:00');
  const minutes = t => { const [, h, m, half] = t.match(/(\d+):(\d+) (am|pm)/); return (h % 12 + (half === 'pm' ? 12 : 0)) * 60 + +m; };

  for (let k = 0; k < 14; k++) {
    const d = new Date();
    d.setDate(d.getDate() + k);
    const late = k === 0 && d.getHours() * 60 + d.getMinutes() > 1230; // last table at 9 pm, half an hour's notice
    const label = document.createElement('label'), shut = d.getDay() === 2;
    label.innerHTML = `<input type="radio" name="date" value="${iso(d)}"${shut || late ? ' disabled' : ''}><span><small>${d.toLocaleDateString('en-US', { weekday: 'short' })}</small><b>${d.getDate()}</b><small>${shut ? 'Closed' : late ? 'Full' : d.toLocaleDateString('en-US', { month: 'short' })}</small></span>`;
    $('days').append(label);
  }

  // Choices carried over from other pages
  const pick = (name, value) => { const i = all(name).find(x => x.value === value && !x.disabled); if (i) i.checked = true; return !!i; };
  pick('size', q.get('size'));
  pick('seat', q.get('seat'));
  pick('time', q.get('time'));
  if (q.get('menu') === 'six') f.six.checked = true;
  if (!pick('date', q.get('date'))) all('date').find(i => !i.disabled).checked = true;

  const update = () => {
    const size = +picked('size').value, date = picked('date').value, six = f.six.checked;
    const weekend = [0, 6].includes(day(date).getDay()), now = new Date(), today = date === iso(now);
    form.querySelector('.lunch').hidden = !weekend;
    all('time').forEach(i => {
      const at = minutes(i.value);
      i.disabled = (at < 900 && !weekend) || (six && !['6:00 pm', '8:00 pm'].includes(i.value)) || (today && at < now.getHours() * 60 + now.getMinutes() + 30);
    });
    if (picked('time')?.disabled) {
      const open = all('time').filter(i => !i.disabled), was = minutes(picked('time').value);
      picked('time').checked = false;
      if (open.length) open.reduce((a, b) => Math.abs(minutes(b.value) - was) < Math.abs(minutes(a.value) - was) ? b : a).checked = true;
    }
    const counter = all('seat').find(i => i.value === 'counter');
    counter.disabled = size > 4;
    if (counter.disabled && counter.checked) pick('seat', 'main');

    $('t-size').textContent = size === 1 ? '1 person' : size + ' people';
    $('t-day').textContent = day(date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    $('t-time').textContent = picked('time')?.value || 'Choose a time';
    $('t-seat').textContent = picked('seat').dataset.name;
    $('t-menu').textContent = six ? `Six plates, $${95 * size}` : 'Order at the table';
    $('err').textContent = '';
  };
  form.addEventListener('change', update);
  update();

  // On small screens the days are a row to swipe: bring the chosen one into view
  const chosen = picked('date').parentElement;
  $('days').scrollLeft = chosen.offsetLeft - ($('days').clientWidth - chosen.offsetWidth) / 2;

  // ...and the error message moves up to the field it is about, since the ticket is below the form
  const err = $('err'), button = err.nextElementSibling, small = matchMedia('(max-width:900px)');

  // Demo only: send `new FormData(form)` to your server here to take real bookings
  form.addEventListener('submit', e => {
    e.preventDefault();
    const problems = [
      [all('time').find(i => !i.disabled) || picked('date'), picked('time') ? '' : 'Both sittings have passed for today. Please choose another day.'],
      [f.name, f.name.value.trim() ? '' : 'Please add your name.'],
      [f.phone, /^[+()\d][\d\s().-]{5,}$/.test(f.phone.value.trim()) ? '' : 'Please add a phone number we can reach you on.'],
      [f.email, f.email.value && f.email.validity.valid ? '' : 'Please add a valid email address.'],
    ];
    problems.slice(1).forEach(([el, text]) => text ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'));
    const bad = problems.find(p => p[1]);
    if (bad && small.matches) (bad[0].closest('.you>div') || bad[0].closest('fieldset')).append(err);
    else button.before(err);
    err.textContent = bad ? bad[1] : '';
    if (bad) return bad[0].focus();
    $('d-who').textContent = f.name.value.trim().split(' ')[0];
    $('d-text').textContent = `${$('t-size').textContent}, ${$('t-day').textContent} at ${$('t-time').textContent}, ${$('t-seat').textContent.toLowerCase()}.`;
    form.querySelector('.ask').hidden = true;
    $('done').hidden = false;
    $('done').focus();
  });
  $('again').addEventListener('click', () => {
    $('done').hidden = true;
    form.querySelector('.ask').hidden = false;
  });
}
