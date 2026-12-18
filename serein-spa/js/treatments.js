// Filter buttons: show one group of treatments, or all of them
{
  const buttons = document.querySelectorAll('.pick button');
  const groups = document.querySelectorAll('[data-group]');
  const bar = document.querySelector('.pick');
  buttons.forEach(b => b.addEventListener('click', () => {
    buttons.forEach(x => x.setAttribute('aria-pressed', x === b));
    groups.forEach(g => { g.hidden = b.dataset.g !== 'all' && g.dataset.group !== b.dataset.g; });
    const start = bar.parentElement.querySelector('.open').offsetHeight - 120;
    if (scrollY > start) scrollTo({ top: start });
  }));
}
