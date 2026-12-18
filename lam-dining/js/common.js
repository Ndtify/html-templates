// The menu on small screens: opens under the header; closes with Esc, a tap on the dimmed page, or a wider window
{
  const burger = document.querySelector('.burger');
  const menu = on => {
    document.body.classList.toggle('menu-on', on);
    burger.setAttribute('aria-expanded', on);
  };
  const open = () => document.body.classList.contains('menu-on');
  burger.addEventListener('click', () => menu(!open()));
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !open()) return;
    menu(false);
    burger.focus();
  });
  addEventListener('click', e => { if (open() && !e.target.closest('.top')) menu(false); });
  matchMedia('(min-width:901px)').addEventListener('change', () => menu(false));
  addEventListener('pageshow', () => menu(false)); // coming back with the browser's back button
}
