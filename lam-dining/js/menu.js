// Menu: dietary filters, the plate beside the list, and the current section in the side links
{
  const boxes = [...document.querySelectorAll('.diet input')];
  const groups = [...document.querySelectorAll('.list section')];
  const links = [...document.querySelectorAll('.card nav a')];
  const filter = () => {
    const want = boxes.filter(b => b.checked).map(b => b.value);
    let n = 0;
    groups.forEach(g => {
      let any = false;
      g.querySelectorAll('li').forEach(li => {
        const ok = want.every(w => w[0] === '-' ? !li.dataset.tags.includes(w[1]) : li.dataset.tags.includes(w));
        li.hidden = !ok;
        if (ok) { any = true; n++; }
      });
      g.hidden = !any;
      links.find(a => a.hash === '#' + g.id).hidden = !any;
    });
    document.querySelector('#count').textContent = n + ' dishes and drinks';
  };
  boxes.forEach(b => b.addEventListener('change', filter));

  const img = document.querySelector('#show img'), name = document.querySelector('#show figcaption');
  const dishes = [...document.querySelectorAll('[data-pic]')];
  const show = b => {
    dishes.forEach(d => d.classList.toggle('on', d === b));
    if (name.textContent === b.textContent) return;
    img.classList.remove('in');
    img.src = `images/plate-${b.dataset.pic}.webp`;
    img.alt = b.dataset.alt;
    name.textContent = b.textContent;
    requestAnimationFrame(() => img.classList.add('in'));
  };
  dishes.forEach(b => {
    b.addEventListener('click', () => show(b));
    b.addEventListener('focus', () => show(b));
    b.closest('li').addEventListener('pointerenter', () => show(b));
  });

  const bar = document.querySelector('.card nav');
  let last;
  const spy = () => {
    const now = groups.filter(g => !g.hidden && g.getBoundingClientRect().top < innerHeight * .4).pop() || groups.find(g => !g.hidden);
    links.forEach(a => a.classList.toggle('on', !!now && a.hash === '#' + now.id));
    if (now === last) return;
    last = now;
    // On small screens the links are a row to swipe: keep the current one in the middle
    const a = links.find(l => l.classList.contains('on'));
    if (a) bar.scrollLeft = a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2;
  };
  addEventListener('scroll', spy, { passive: true });
  spy();
}
