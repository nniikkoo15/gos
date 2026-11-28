const output = document.querySelector('#build-identity');

fetch('/build.json', { cache: 'no-store' })
  .then((response) => {
    if (!response.ok) throw new Error(`build identity returned ${response.status}`);
    return response.json();
  })
  .then((build) => {
    output.textContent = `${build.deployment.identity} · ${build.profileHash}`;
  })
  .catch(() => {
    output.textContent = 'Build identity unavailable';
  });
