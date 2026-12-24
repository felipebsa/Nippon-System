// compartilhado entre o site (login) e o painel (tema e sessão)
const API_URL = "https://nippon-detail-production.up.railway.app";

// Modais - login / cadastro
function abrirModalLogin() {
  document.getElementById("modal-login").showModal();
  limparErros();
}

function fecharModalLogin() {
  document.getElementById("modal-login").close();
}

function limparErros() {
  document.getElementById("login-error").classList.remove("show");
}

function mostrarErro(elId, mensagem) {
  const el = document.getElementById(elId);
  el.textContent = mensagem;
  el.classList.add("show");
}

// fecha modal clicando fora da caixa
document.querySelectorAll(".modal-overlay").forEach((overlay) => {
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.classList.remove("show");
  });
});

// Autenticação
// lógica de login extraída em função própria pra ficar fácil de reutilizar se precisar
async function realizarLogin(username, password, elIdErro) {
  const corpo = new URLSearchParams();
  corpo.append("username", username);
  corpo.append("password", password);

  const resp = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: corpo,
  });

  if (!resp.ok) {
    // 429 = tentativas demais: a API diz quanto falta para tentar de novo
    const erro = resp.status === 429 ? await resp.json().catch(() => ({})) : {};
    mostrarErro(elIdErro, erro.detail || "Usuário ou senha incorretos.");
    return false;
  }

  const data = await resp.json();
  localStorage.setItem("nippon_token", data.access_token);
  localStorage.setItem("nippon_username", username);
  return true;
}

async function fazerLogin() {
  const username = document.getElementById("login-username").value.trim();
  const password = document.getElementById("login-password").value;

  if (!username || !password) {
    mostrarErro("login-error", "Preencha usuário e senha.");
    return;
  }

  try {
    const sucesso = await realizarLogin(username, password, "login-error");
    if (!sucesso) return;

    fecharModalLogin();
    irParaCentral();
  } catch (err) {
    mostrarErro("login-error", "Não foi possível conectar ao servidor.");
  }
}

function fazerLogout() {
  localStorage.removeItem("nippon_token");
  localStorage.removeItem("nippon_username");
  window.location.reload();
}

function irParaCentral() {
  window.location.href = "central.html";
}

// Tema (claro/escuro) - persiste durante a aba aberta (sessionStorage),
// mas nunca "pra sempre": fechar a aba/navegador reseta pro escuro de novo
function alternarTema() {
  document.body.classList.toggle("light-mode");
  const claro = document.body.classList.contains("light-mode");
  sessionStorage.setItem("nippon_tema", claro ? "claro" : "escuro");
  atualizarIconeTema();
}

function aplicarTemaSalvo() {
  const tema = sessionStorage.getItem("nippon_tema");
  if (tema === "claro") {
    document.body.classList.add("light-mode");
  }
  atualizarIconeTema();
}

function atualizarIconeTema() {
  const icon = document.getElementById("theme-toggle-icon");
  if (!icon) return; // esse botão só existe no index.html
  const claro = document.body.classList.contains("light-mode");
  icon.className = claro ? "ti ti-moon" : "ti ti-sun";
}

aplicarTemaSalvo();
