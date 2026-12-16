export function setupSharing(viewer) {
  const panel = document.querySelector('.share');
  const tags = document.querySelector('#hashtags');
  const copy = document.querySelector('#copyTags');
  const picker = document.querySelector('#photo');
  const choose = document.querySelector('#choosePhoto');
  const share = document.querySelector('#sharePhoto');
  const help = document.querySelector('#shareHelp');
  const status = document.querySelector('#shareStatus');
  const manual = help.textContent;

  async function copyHashtags(automatic) {
    try {
      await navigator.clipboard.writeText(tags.textContent);
      copy.textContent = 'Copied!';
      status.textContent = 'Hashtags copied. Paste them into your Instagram caption.';
    } catch {
      copy.textContent = 'Copy hashtags';
      if (automatic) {
        status.textContent = 'Automatic copying was blocked. Tap Copy hashtags to copy them manually.';
        return;
      }
      const range = document.createRange();
      range.selectNodeContents(tags);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Select the hashtags above and choose Copy.';
    }
  }

  copy.addEventListener('click', () => copyHashtags(false));

  if (navigator.share && navigator.canShare) {
    choose.hidden = false;
    help.textContent = 'Choose a saved AR photo or screenshot. Sharing will also copy the hashtags.';
  }

  choose.addEventListener('click', () => picker.click());
  const instructions = 'Sharing copies the hashtags. Choose Instagram and paste them into your caption. If Instagram isn’t listed, open it directly.';
  picker.addEventListener('change', () => {
    const file = picker.files[0];
    status.textContent = '';
    share.hidden = !file || !file.type.startsWith('image/') || !navigator.canShare({ files: [file] });
    choose.textContent = share.hidden ? 'Choose AR photo' : 'Change photo';
    help.textContent = share.hidden
      ? 'This photo can’t be shared here. ' + manual
      : instructions;
  });

  // A separate tap gives the share sheet fresh user activation after the file picker.
  share.addEventListener('click', async () => {
    status.textContent = '';
    help.textContent = instructions;
    // Start both calls during the tap. Waiting for the clipboard can block the share menu.
    void copyHashtags(true);
    try {
      await navigator.share({ files: [picker.files[0]] });
    } catch (error) {
      if (error.name !== 'AbortError') help.textContent = manual;
    }
  });

  // Native viewers can hide or blur the page. WebXR reports its own session state.
  let pending = false;
  function trackAR() {
    pending = true;
  }
  function returned() {
    if (!pending || document.hidden) return;
    pending = false;
    panel.classList.add('returned');
    panel.querySelector('h2').textContent = 'Ready to share on Instagram?';
    panel.scrollIntoView({ block: 'nearest' });
  }
  viewer.querySelector('.ar-button').addEventListener('click', trackAR, true);
  viewer.addEventListener('ar-status', ({ detail: { status } }) => {
    if (status === 'session-started') trackAR();
    if (status === 'failed') pending = false;
    if (status === 'not-presenting') returned();
  });
  document.addEventListener('visibilitychange', returned);
  window.addEventListener('focus', returned);
  window.addEventListener('pageshow', event => { if (event.persisted) returned(); });
  return trackAR;
}
