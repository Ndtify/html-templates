// Home: the turning table, and the open days in the booking sentence
{
  const wheel = document.querySelector('.wheel');
  const plates = [...wheel.querySelectorAll('.plate')];
  const set = (id, text) => { document.getElementById(id).textContent = text; };
  let turn = 0; // whole steps turned so far; keeps counting so the table never spins back the long way

  const serve = step => {
    turn += step;
    const now = plates[((turn % plates.length) + plates.length) % plates.length];
    wheel.style.setProperty('--turn', turn * -360 / plates.length + 'deg');
    plates.forEach(p => p.classList.toggle('on', p === now));
    set('d-name', now.dataset.name);
    set('d-price', now.dataset.price);
    set('d-text', now.dataset.text);
  };
  document.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => serve(+b.dataset.step)));
  plates.forEach((p, i) => p.addEventListener('click', () => {
    const n = plates.length, away = (((i - turn) % n) + n) % n;
    serve(away > n / 2 ? away - n : away);
  }));

  // On a touch screen the table follows the finger: sweep right for the next dish, left for the one before
  const table = document.querySelector('.table');
  let x = null;
  table.addEventListener('pointerdown', e => { x = e.pointerType === 'mouse' ? null : e.clientX; });
  table.addEventListener('pointerup', e => {
    if (x !== null && Math.abs(e.clientX - x) > 40) serve(e.clientX > x ? 1 : -1);
    x = null;
  });

  // Next two weeks without Tuesdays, when the restaurant is closed
  const days = document.querySelector('#a-date');
  for (let k = 0; k < 14; k++) {
    const d = new Date();
    d.setDate(d.getDate() + k);
    if (d.getDay() === 2 || (k === 0 && d.getHours() * 60 + d.getMinutes() > 1230)) continue; // last table at 9 pm
    const iso = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
    days.add(new Option(k === 0 ? 'tonight' : d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }), iso));
  }

  // The large words in the sentence repeat whatever the select beneath them holds
  const say = () => document.querySelectorAll('.choice select').forEach(s => { s.previousElementSibling.textContent = s.selectedOptions[0].text; });
  document.querySelector('.ask').addEventListener('change', say);
  addEventListener('pageshow', say); // the browser may restore earlier choices when going back
  say();
}
