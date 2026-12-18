// Tasting menu: price with or without the drinks pairing
document.querySelectorAll('[name=pair]').forEach(i => i.addEventListener('change', () => {
  document.querySelector('#cost').firstChild.textContent = '$' + i.value + ' ';
}));
