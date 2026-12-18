// Header turns solid once the page moves; the menu button opens the nav on small screens
{
  const top = document.querySelector('.top');
  const burger = document.querySelector('.burger');
  const solid = () => top.classList.toggle('solid', scrollY > 40);
  addEventListener('scroll', solid, { passive: true });
  solid();

  const menu = on => {
    document.body.classList.toggle('menu-on', on);
    burger.setAttribute('aria-expanded', on);
  };
  burger.addEventListener('click', () => menu(!document.body.classList.contains('menu-on')));
  addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
  addEventListener('click', e => { if (!e.target.closest('.top')) menu(false); });
  matchMedia('(min-width:901px)').addEventListener('change', () => menu(false));
}
