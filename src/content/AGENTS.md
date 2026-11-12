# AI info files

- `/llms.txt` and `/api/public/facts.json` are host-aware routes, so each brand serves only its own facts; pizza hosts get 404. Only `/llms.txt` reads `src/content/`; the facts are inline in `src/routes/api/public/facts[.]json.ts`.
