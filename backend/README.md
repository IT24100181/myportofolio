# Backend

This portfolio does not need a custom backend for the current Netlify deployment.

The contact form in `frontend/index.html` uses Netlify Forms:

- `data-netlify="true"`
- `method="POST"`
- hidden `form-name` input

If a custom API is needed later, add serverless functions under `netlify/functions/` or create a separate backend here.
