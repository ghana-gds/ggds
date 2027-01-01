// "Load more": adds a GGDS part after the page has loaded, and tells nobody.
document.getElementById('more').addEventListener('click', () => {
  document.getElementById('added').innerHTML = document.getElementById('later').innerHTML;
});
