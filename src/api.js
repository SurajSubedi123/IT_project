export async function api(path, fields) {
  const options = {};
  if (fields) {
    const token = document.cookie.split('; ').find(cookie => cookie.startsWith('csrftoken='));
    options.method = 'POST';
    options.headers = { 'X-CSRFToken': token?.slice('csrftoken='.length) || '' };
    options.body = new URLSearchParams(fields);
  }

  let response;
  try {
    response = await fetch('/api/' + path + '/', options);
  } catch {
    throw new Error('Could not connect to Django. Check that the backend is running.');
  }
  const data = await response.json().catch(() => null);
  if (!data) throw new Error('Django is unavailable. Check that the backend is running.');
  if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}
