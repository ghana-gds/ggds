// A large website is switched in steps, one request each, so no server time limit is reached. This presses "Carry on"
// after each step. Without it, a person presses the button.
const form = document.getElementById('ggds-switch-continue');
if (form?.hasAttribute('data-going')) form.requestSubmit(form.querySelector('[value="continue"]'));
