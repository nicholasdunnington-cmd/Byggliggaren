export function renderErrorPage(brand: "byggliggaren" | "pizza" | "personalloggen" = "byggliggaren"): string {
  const pizza = brand === "pizza";
  const loggen = brand === "personalloggen";
  const name = loggen ? "restaurangboken.se" : pizza ? "Pizzaregistret" : "Byggliggaren";
  const mail = loggen ? "info@restaurangboken.se" : pizza ? "info@pizzaregistret.se" : "info@byggliggaren.com";
  const icon = loggen ? "/personalloggen-icon-192.png" : pizza ? "/pizza-icon-192.png" : "/icon-192.png";
  const primary = loggen ? "#788873" : pizza ? "#1f4a36" : "#1a3a6b";
  const primaryHover = loggen ? "#677663" : pizza ? "#173a2a" : "#162f57";
  return `<!doctype html>
<html lang="sv">
  <head>
    <meta charset="utf-8" />
    <title>Tillfälligt tekniskt fel – ${name}</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <style>
      *,*::before,*::after{box-sizing:border-box}
      body{font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#ffffff;color:#0f172a;display:grid;place-items:center;min-height:100vh;margin:0;padding:1.5rem}
      .card{max-width:30rem;width:100%;text-align:center;padding:2rem 1.5rem}
      .logo{width:56px;height:56px;border-radius:12px;object-fit:contain;margin:0 auto}
      .icon-wrap{margin:1.5rem auto 0;width:56px;height:56px;border-radius:9999px;border:1px solid #e2e8f0;background:#f8fafc;display:grid;place-items:center}
      .icon{width:28px;height:28px;color:#ea580c}
      h1{font-size:1.5rem;font-weight:700;margin:1.25rem 0 .5rem;letter-spacing:-.02em}
      p.lead{color:#475569;margin:0 0 1.75rem}
      .actions{display:flex;gap:.625rem;justify-content:center;flex-wrap:wrap}
      a{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;padding:.625rem 1.25rem;border-radius:.5rem;font:inherit;font-size:.9rem;font-weight:500;text-decoration:none;border:1px solid transparent;cursor:pointer}
      .primary{background:${primary};color:#fff}
      .primary:hover{background:${primaryHover}}
      .secondary{background:#fff;color:#0f172a;border-color:#cbd5e1}
      .secondary:hover{background:#f1f5f9}
      .help{margin-top:1.75rem;font-size:.8rem;color:#94a3b8}
      .help a{color:#475569;font-weight:500;text-decoration:underline;text-underline-offset:2px}
      .help a:hover{color:#0f172a}
    </style>
  </head>
  <body>
    <div class="card">
      <img class="logo" src="${icon}" alt="${name}" width="56" height="56" />
      <div class="icon-wrap">
        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
          <path d="M12 9v4"/><path d="M12 17h.01"/>
        </svg>
      </div>
      <h1>Tillfälligt tekniskt fel</h1>
      <p class="lead">Det gick inte att ladda sidan just nu. Felet är oftast tillfälligt – försök igen om en stund. Problemet kvarstår? Hör av dig till vår support så hjälper vi dig direkt.</p>
      <div class="actions">
        <a class="primary" href="javascript:location.reload()">Försök igen</a>
        <a class="secondary" href="/">Till startsidan</a>
      </div>
      <p class="help">Behöver du hjälp? Kontakta oss på <a href="mailto:${mail}">${mail}</a></p>
    </div>
  </body>
</html>`;
}
