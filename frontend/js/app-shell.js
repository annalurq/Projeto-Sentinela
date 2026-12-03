(() => {
  const file = location.pathname.split("/").pop().toLowerCase() || "index.html";
  const publicPages = ["index.html", "tv.html", "admin2.html"];
  if (publicPages.includes(file)) return;

  let user = null;
  try { user = JSON.parse(localStorage.getItem("hospital_user") || "null"); } catch (_) { user = null; }

  // Todas as telas internas exigem uma sessao valida. A TV e o login sao publicos.
  if (!user || !user.usuario) {
    location.replace("index.html");
    return;
  }

  const pages = [
    ["atendimento.html", "Atendimento"], ["triagem.html", "Triagem"],
    ["medico.html", "M\u00e9dico"], ["medicacoes.html", "Medica\u00e7\u00f5es"],
    ["almoxarifado.html", "Almoxarifado"], ["admin.html", "Admin"], ["tv.html", "Painel TV"]
  ];

  document.body.classList.add("has-appbar");

  const header = document.createElement("header");
  header.className = "app-topbar";

  const brand = document.createElement("a");
  brand.className = "app-brand";
  brand.href = "index.html";
  brand.innerHTML = "Sentinela<small>Sistema hospitalar</small>";
  header.appendChild(brand);

  const nav = document.createElement("nav");
  nav.className = "app-nav";
  nav.setAttribute("aria-label", "Navega\u00e7\u00e3o principal");
  for (const [href, label] of pages) {
    const a = document.createElement("a");
    a.href = href;
    a.textContent = label;
    if (href === file) a.setAttribute("aria-current", "page");
    if (href === "tv.html") { a.target = "_blank"; a.rel = "noopener"; }
    nav.appendChild(a);
  }
  header.appendChild(nav);

  const box = document.createElement("div");
  box.className = "app-user";
  const label = document.createElement("span");
  label.textContent = user.usuario + " \u00b7 " + (user.tipo || "acesso");
  box.appendChild(label);
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = "Sair";
  btn.addEventListener("click", () => {
    localStorage.removeItem("hospital_user");
    sessionStorage.removeItem("tokenAdmin");
    location.href = "index.html";
  });
  box.appendChild(btn);
  header.appendChild(box);

  document.body.insertBefore(header, document.body.firstChild);
})();
