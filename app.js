const alerts = [
  {
    id: "INC-001",
    actor: "A-4921",
    score: 92,
    severity: "Crítico",
    severityClass: "critical",
    deviation: "Download anormal",
    status: "Novo",
  },
  {
    id: "INC-002",
    actor: "A-1038",
    score: 81,
    severity: "Alto",
    severityClass: "high",
    deviation: "Login incomum",
    status: "Em análise",
  },
  {
    id: "INC-003",
    actor: "A-7710",
    score: 76,
    severity: "Alto",
    severityClass: "high",
    deviation: "Acesso fora escopo",
    status: "Novo",
  },
  {
    id: "INC-004",
    actor: "A-2844",
    score: 58,
    severity: "Médio",
    severityClass: "medium",
    deviation: "Dispositivo novo",
    status: "Triagem",
  },
];

const connectors = [
  ["SIEM", "Conectado", true],
  ["SSO", "Conectado", true],
  ["AWS CloudTrail", "Conectado", true],
  ["Jira", "Conectado", true],
  ["VPN", "Conectado", true],
  ["GitLab", "Pendente", false],
  ["Google Workspace", "Pendente", false],
  ["EDR", "Pendente", false],
  ["ERP", "Simulado", true],
];

let currentRole = "analyst";
let identityRevealed = false;

const views = document.querySelectorAll(".view");
const navButtons = document.querySelectorAll("[data-view]");
const roleButtons = document.querySelectorAll("[data-role]");
const alertRows = document.querySelector("#alertRows");
const connectorGrid = document.querySelector("#connectorGrid");
const revealForm = document.querySelector("#revealForm");
const revealReason = document.querySelector("#revealReason");
const identityTitle = document.querySelector("#identityTitle");
const identityMessage = document.querySelector("#identityMessage");
const identityResult = document.querySelector("#identityResult");
const interestForm = document.querySelector("#interestForm");
const interestMessage = document.querySelector("#interestMessage");

function showView(viewId) {
  views.forEach((view) => view.classList.toggle("is-visible", view.id === viewId));
  document.querySelectorAll(".nav-item").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === viewId);
  });
}

function renderAlerts() {
  alertRows.innerHTML = alerts
    .map(
      (alert) => `
        <tr data-open-alert="${alert.id}" tabindex="0">
          <td><strong>${alert.id}</strong></td>
          <td>${alert.actor}</td>
          <td>${alert.score}/100</td>
          <td><span class="badge ${alert.severityClass}">${alert.severity}</span></td>
          <td>${alert.deviation}</td>
          <td>${alert.status}</td>
        </tr>
      `,
    )
    .join("");
}

function renderConnectors(imported = false) {
  connectorGrid.innerHTML = connectors
    .map(([name, state, connected]) => {
      const nextState = imported && !connected ? "Pronto para piloto" : state;
      const nextConnected = connected || imported;
      return `
        <article class="connector-card">
          <div>
            <strong>${name}</strong>
            <span>${nextState}</span>
          </div>
          <span class="connector-state" aria-label="${nextConnected ? "Conectado" : "Pendente"}">
            ${nextConnected ? "✓" : "○"}
          </span>
        </article>
      `;
    })
    .join("");
}

function updateIdentityState() {
  const isInvestigator = currentRole === "investigator";
  revealForm.hidden = !isInvestigator || identityRevealed;
  identityResult.hidden = !identityRevealed;

  if (identityRevealed) {
    identityTitle.textContent = "Identidade revelada";
    identityMessage.textContent =
      "A revelação foi registrada com data, usuário autorizado e justificativa para auditoria.";
    return;
  }

  if (isInvestigator) {
    identityTitle.textContent = "Revelação autorizada";
    identityMessage.textContent =
      "Informe uma justificativa para revelar a identidade do ator A-4921. A ação será registrada em auditoria.";
    return;
  }

  identityTitle.textContent = "Identidade protegida";
  identityMessage.textContent =
    "Você não possui permissão para visualizar dados pessoais deste ator. A investigação inicial pode ser feita com comportamento, score e eventos correlacionados.";
}

function setRole(role) {
  currentRole = role;
  roleButtons.forEach((button) => {
    button.classList.toggle("is-selected", button.dataset.role === role);
  });
  updateIdentityState();
}

document.addEventListener("click", (event) => {
  const viewTarget = event.target.closest("[data-view]");
  if (viewTarget) {
    showView(viewTarget.dataset.view);
  }

  const alertTarget = event.target.closest("[data-open-alert]");
  if (alertTarget) {
    showView("alertDetail");
  }

  const roleTarget = event.target.closest("[data-role]");
  if (roleTarget) {
    setRole(roleTarget.dataset.role);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  const alertTarget = event.target.closest("[data-open-alert]");
  if (alertTarget) showView("alertDetail");
});

document.querySelector("#resetDemo").addEventListener("click", () => {
  identityRevealed = false;
  revealReason.value = "";
  setRole("analyst");
  showView("dashboard");
});

document.querySelector("#importLogs").addEventListener("click", () => {
  renderConnectors(true);
});

revealForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!revealReason.value.trim()) {
    revealReason.focus();
    return;
  }
  identityRevealed = true;
  updateIdentityState();
});

interestForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(interestForm);
  const company = data.get("company");
  interestMessage.textContent = `${company} registrado para conversa de piloto.`;
  interestForm.reset();
});

renderAlerts();
renderConnectors();
updateIdentityState();
