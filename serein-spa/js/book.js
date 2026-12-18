// Booking form: fills in choices from the link, keeps the summary current, checks the fields.
// Demo only: to go live, send `new FormData(form)` to your server where marked below.
{
  const $ = id => document.getElementById(id);
  const form = $('book');
  const f = form.elements;
  const ask = form.querySelector('.ask');
  const local = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const day = v => new Date(v + 'T00:00');
  const nice = v => day(v).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  const today = local(new Date());
  $('date').min = today;

  const q = new URLSearchParams(location.search);
  const choose = (name, value) => {
    const hit = [...f[name]].find(i => i.value === value);
    if (hit) hit.checked = true;
  };
  choose('treatment', q.get('treatment'));
  choose('time', q.get('time'));
  if ([...$('therapist').options].some(o => o.value === q.get('therapist'))) $('therapist').value = q.get('therapist');
  if (/^\d{4}-\d\d-\d\d$/.test(q.get('date') || '')) $('date').value = q.get('date');

  const dateError = () => {
    const v = $('date').value;
    if (!v) return 'Please choose a date.';
    if (v < today) return 'That date has passed. Please choose a later one.';
    if (!f.time.value) return 'No times are left that day. Please choose another.';
    if (day(v).getDay() === 1) return 'We are closed on Mondays. Please choose another day.';
    if ($('therapist').value === 'hana' && ![3, 6].includes(day(v).getDay())) return 'Hana works on Wednesdays and Saturdays. Please choose another day or therapist.';
    return '';
  };
  const who = () => $('therapist').selectedOptions[0].textContent.split(',')[0];

  // Minutes in "3 hr 30 min", and minutes after midnight in "4:30 pm"
  const length = s => (s.match(/(\d+) hr/) || [0, 0])[1] * 60 + +(s.match(/(\d+) min/) || [0, 0])[1];
  const clock = s => { const [, h, m, p] = s.match(/(\d+):(\d+) (am|pm)/); return (h % 12 + (p === 'pm' ? 12 : 0)) * 60 + +m; };
  const CLOSE = 20 * 60;

  // Close off times that have passed today or would run past closing
  const slots = minutes => {
    const now = new Date();
    const from = $('date').value === today ? now.getHours() * 60 + now.getMinutes() : 0;
    const all = [...f.time];
    all.forEach(i => { i.disabled = clock(i.value) < from || clock(i.value) + minutes > CLOSE; });
    if (!all.some(i => i.checked && !i.disabled)) {
      const open = all.filter(i => !i.disabled).pop();
      all.forEach(i => { i.checked = i === open; });
    }
  };

  const update = () => {
    const t = form.querySelector('[name=treatment]:checked').dataset;
    slots(length(t.time));
    $('s-name').textContent = t.name;
    $('s-time').textContent = t.time;
    $('s-price').textContent = '$' + t.price;
    $('s-who').textContent = who();
    $('s-when').textContent = $('date').value ? [nice($('date').value), f.time.value].filter(Boolean).join(', ') : 'Choose a date';
  };
  form.addEventListener('input', e => {
    e.target.removeAttribute('aria-invalid');
    update();
    $('err').textContent = ['date', 'therapist'].includes(e.target.id) && $('date').value ? dateError() : '';
  });
  update();

  form.addEventListener('submit', e => {
    e.preventDefault();
    const checks = [
      [$('date'), dateError()],
      [$('name'), $('name').value.trim() ? '' : 'Please add your name.'],
      [$('phone'), /\d{3}/.test($('phone').value.replace(/\D/g, '')) ? '' : 'Please add a phone number.'],
      [$('email'), $('email').value && $('email').validity.valid ? '' : 'Please add a valid email address.'],
    ];
    checks.forEach(([el, m]) => m ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'));
    const bad = checks.find(([, m]) => m);
    $('err').textContent = bad ? bad[1] : '';
    if (bad) return bad[0].focus();

    // Send the request to your server here.
    $('d-name').textContent = $('name').value.trim().split(/\s+/)[0];
    $('d-text').textContent = `${$('s-name').textContent} on ${$('s-when').textContent}. Therapist: ${who().toLowerCase() === 'no preference' ? 'no preference' : who()}.`;
    ask.hidden = true;
    $('done').hidden = false;
    $('done').focus();
  });

  $('again').addEventListener('click', () => {
    form.reset();
    ask.hidden = false;
    $('done').hidden = true;
    update();
  });
}
