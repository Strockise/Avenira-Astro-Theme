/**
 * Form handling for every `.w-form` block (footer newsletter, contact form, insights subscribe).
 *
 * Same states as the original template: while sending, the submit button shows its
 * `data-wait` text; afterwards the form is replaced by its `.w-form-done` message,
 * or the `.w-form-fail` message is shown.
 *
 * Submissions are POSTed as FormData to PUBLIC_FORM_ENDPOINT (Formspree, Basin, your own API...).
 * Without an endpoint the forms run in demo mode and show the success message.
 */
const endpoint = (import.meta.env.PUBLIC_FORM_ENDPOINT ?? '').trim();

function setup(block: Element) {
  const form = block.querySelector('form');
  const done = block.querySelector<HTMLElement>('.w-form-done');
  const fail = block.querySelector<HTMLElement>('.w-form-fail');
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = form.querySelector<HTMLInputElement>('input[type="submit"]');
    const label = submit?.value ?? '';
    if (submit) {
      submit.value = submit.dataset.wait || label;
      submit.disabled = true;
    }
    if (fail) fail.style.display = 'none';

    let ok = true;
    if (endpoint) {
      try {
        const data = new FormData(form);
        data.append('form', form.dataset.name ?? form.id);
        const response = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        ok = response.ok;
      } catch {
        ok = false;
      }
    } else {
      await new Promise((resolve) => setTimeout(resolve, 400));
    }

    if (submit) {
      submit.value = label;
      submit.disabled = false;
    }
    if (ok) {
      form.reset();
      form.style.display = 'none';
      if (done) done.style.display = 'block';
    } else if (fail) {
      fail.style.display = 'block';
    }
  });
}

document.querySelectorAll('.w-form').forEach(setup);
