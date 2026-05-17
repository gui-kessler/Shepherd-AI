# Plano de Desenvolvimento do MVP — Detecção de Insiders

## Contexto

Este projeto faz parte de uma imersão do Startup Weekend.

**Problema validado:** dificuldade em identificar insiders nas empresas.

**Solução proposta:** sistema on-premise que coleta logs existentes de ferramentas corporativas e SIEMs, cria perfis comportamentais de usuários, identifica desvios de comportamento e gera alertas com score para investigação.

Um ponto importante da solução é a preservação de privacidade: o alerta não exibe diretamente o nome da pessoa envolvida. O analista visualiza apenas o comportamento usual, o desvio identificado e o score. A identidade só pode ser revelada por pessoas autorizadas, mediante justificativa e registro de auditoria.

---

## Objetivo do MVP

Validar se a solução resolve a dor:

> Empresas têm dificuldade em identificar comportamentos suspeitos de usuários internos usando os logs que já possuem.

O MVP deve demonstrar:

1. Integração com fontes de logs.
2. Criação de perfil comportamental por usuário.
3. Detecção de desvios.
4. Geração de alertas com score.
5. Preservação de privacidade do colaborador.
6. Revelação da identidade apenas para perfis autorizados.

---

## Escopo do MVP

### O que entra no MVP

Para a versão inicial, o MVP pode usar dados simulados ou arquivos CSV/JSON exportados representando logs de:

- SSO;
- SIEM;
- AWS;
- Jira;
- VPN;
- Git;
- logs de acesso internos.

O sistema deve gerar alertas como:

```text
Alerta #INC-2026-001
Score: 92/100
Severidade: Crítica

Comportamento usual:
- Usuário costuma acessar entre 08:00 e 18:30
- Acessa normalmente sistemas financeiros e Jira interno
- Volume médio de download: 20 arquivos por dia
- Localidade recorrente: São Paulo
- Dispositivo recorrente: notebook corporativo

Desvio detectado:
- Login às 02:13
- Download de 187 arquivos
- Acesso a bucket sensível
- Consulta a projeto fora do padrão
- Origem de IP incomum

Identidade:
- Oculta para analista comum
- Disponível apenas para investigador autorizado
```

### O que não entra no MVP

Não é recomendado implementar na primeira versão:

- machine learning real;
- integração real com todos os SIEMs;
- deploy enterprise completo;
- autenticação complexa;
- modelo estatístico avançado;
- pipeline massivo de logs;
- SIEM bidirecional;
- automação de resposta.

Para validação, o objetivo é simular o fluxo e validar a percepção de valor, não construir o produto completo.

---

## Arquitetura proposta

```text
┌─────────────────────────┐
│ Fontes de Logs           │
│ SIEM, AWS, SSO, Jira     │
│ VPN, Git, EDR, etc.      │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│ Coletor On-Premise       │
│ Agentes / Conectores     │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│ Normalização de Eventos  │
│ user, action, resource   │
│ timestamp, source, ip    │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│ Motor Comportamental     │
│ Perfil usual por usuário │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│ Motor de Desvios         │
│ Regras + Score de risco  │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│ Gestão de Alertas        │
│ Alertas anonimizados     │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│ Dashboard Investigativo  │
│ Analista / Investigador  │
└─────────────────────────┘
```

---

## Módulos do MVP

## 1. Coletor de logs

No MVP, esse módulo pode ser simples.

### Versão rápida

Upload de CSV ou JSON.

### Versão demonstrável

Uma tela com conectores simulados:

```text
[✓] SIEM conectado
[✓] SSO conectado
[✓] AWS CloudTrail conectado
[✓] Jira conectado
[ ] GitLab pendente
[ ] VPN pendente
```

### Campos mínimos do evento

```json
{
  "timestamp": "2026-05-17T02:13:00",
  "user_id": "usr_9f3a",
  "source": "AWS",
  "action": "DownloadObject",
  "resource": "s3://financeiro/confidencial",
  "ip": "189.x.x.x",
  "location": "São Paulo",
  "device": "notebook-corp-01",
  "status": "success"
}
```

No MVP, o `user_id` já pode ser pseudonimizado.

---

## 2. Normalização dos eventos

Como cada ferramenta gera logs diferentes, o MVP deve mostrar que tudo vira um modelo comum.

Exemplo:

```text
AWS CloudTrail → Evento normalizado
Jira Audit Log → Evento normalizado
SSO Login → Evento normalizado
VPN Access → Evento normalizado
```

Modelo normalizado:

```json
{
  "event_id": "evt_001",
  "actor_ref": "actor_7A92",
  "timestamp": "2026-05-17T02:13:00",
  "source": "SSO",
  "category": "authentication",
  "action": "login",
  "resource": "AWS Console",
  "risk_context": {
    "hour": "02:13",
    "location": "São Paulo",
    "device": "unknown",
    "ip_reputation": "neutral"
  }
}
```

---

## 3. Perfil comportamental

O perfil comportamental deve representar o comportamento usual do usuário ou do grupo.

No MVP, pode ser calculado com regras simples.

### Perfil individual

```json
{
  "actor_ref": "actor_7A92",
  "usual_hours": "08:00-18:30",
  "usual_sources": ["SSO", "Jira", "AWS"],
  "usual_locations": ["São Paulo"],
  "usual_devices": ["notebook-corp-01"],
  "avg_daily_downloads": 22,
  "usual_projects": ["Financeiro", "Relatórios internos"],
  "usual_repositories": []
}
```

### Perfil de pares

Além do perfil individual, a solução pode considerar comparação com usuários similares.

```text
Comparação com pares:
Cargo: Analista financeiro
Área: Financeiro
Padrão esperado: acesso a Jira financeiro, ERP e relatórios
Desvio: acesso a bucket restrito e volume de download 4.2x acima da média
```

Isso é importante porque nem todo comportamento raro é suspeito. Às vezes o usuário mudou de função ou recebeu uma nova tarefa.

---

## 4. Motor de desvios

Para o MVP, usar regras explicáveis.

Exemplo de regras:

```text
+20 pontos: login fora do horário usual
+20 pontos: novo dispositivo
+15 pontos: nova localidade
+25 pontos: acesso a recurso sensível incomum
+30 pontos: volume de download acima de 3x a média
+20 pontos: acesso a projeto fora do padrão
+15 pontos: falha de MFA antes do sucesso
```

Score final:

```text
Score = soma dos sinais de risco, limitado a 100
```

Classificação:

```text
0–39   Baixo
40–69  Médio
70–84  Alto
85–100 Crítico
```

Mensagem para o pitch:

> No MVP, usamos um score baseado em regras explicáveis. No produto completo, o motor pode evoluir para modelos estatísticos e aprendizado comportamental contínuo.

---

## 5. Gestão de identidade e privacidade

Esse é um diferencial forte da solução.

O alerta não deve exibir o nome da pessoa diretamente.

### Para analista comum

O analista vê:

```text
Ator: Colaborador anonimizado #A-4921
Área: Financeiro
Perfil: Analista
Score: 92/100
Comportamento usual
Desvio detectado
Fontes correlacionadas
Linha do tempo
```

Ele não vê:

```text
Nome
E-mail
CPF
Matrícula
Dados pessoais diretos
```

### Para investigador autorizado

Somente perfis autorizados podem revelar identidade.

A tela teria um botão:

```text
Solicitar revelação de identidade
```

Ou:

```text
Revelar identidade
```

Mas com controles:

```text
Motivo obrigatório
Aprovação de gestor/compliance
Registro de auditoria
Data/hora da revelação
Usuário que revelou
Justificativa
```

Exemplo:

```text
Identidade revelada por:
investigador.seguranca@empresa.com

Motivo:
Incidente crítico com possível exfiltração de dados financeiros.

Data:
17/05/2026 14:42
```

Mensagem para o pitch:

> Nós protegemos a investigação sem expor indevidamente colaboradores. Primeiro analisamos comportamento. A identidade só é revelada quando há autorização e justificativa.

---

## Perfis de acesso

Para o MVP, usar 3 papéis.

### 1. Analista de Segurança

Pode ver:

- alertas;
- score;
- comportamento usual;
- desvio;
- timeline;
- fontes correlacionadas.

Não pode ver:

- nome da pessoa;
- e-mail;
- matrícula;
- dados sensíveis diretos.

### 2. Investigador Autorizado

Pode ver tudo que o analista vê.

Também pode:

- solicitar ou revelar identidade;
- adicionar justificativa;
- registrar decisão;
- classificar alerta como legítimo, falso positivo ou incidente.

### 3. Administrador

Pode configurar:

- fontes de logs;
- integrações;
- políticas de score;
- perfis autorizados;
- retenção de dados;
- regras de anonimização.

---

## Telas do MVP

## Tela 1: Conectores

Objetivo: mostrar que a solução usa ferramentas existentes.

```text
Fontes de dados

[✓] SIEM
[✓] SSO
[✓] AWS CloudTrail
[✓] Jira
[✓] VPN
[ ] GitLab
[ ] Google Workspace
```

Botão:

```text
Importar logs de exemplo
```

---

## Tela 2: Dashboard

Cards principais:

```text
Alertas críticos: 3
Alertas altos: 7
Usuários com desvios: 12
Fontes conectadas: 5
```

Tabela:

```text
ID do alerta | Ator anonimizado | Score | Severidade | Desvio principal  | Status
INC-001      | A-4921            | 92    | Crítico     | Download anormal  | Novo
INC-002      | A-1038            | 81    | Alto        | Login incomum     | Em análise
INC-003      | A-7710            | 76    | Alto        | Acesso fora escopo | Novo
```

---

## Tela 3: Detalhe do alerta

Essa é a tela principal.

Ela deve conter:

```text
Alerta: INC-001
Ator: A-4921
Score: 92/100
Severidade: Crítica
Status: Novo
```

### Comportamento usual

```text
- Horário comum: 08:00 às 18:30
- Localidade comum: São Paulo
- Fontes usuais: SSO, Jira, ERP
- Volume médio: 22 arquivos/dia
- Recursos comuns: relatórios financeiros internos
```

### Desvio detectado

```text
- Login às 02:13
- Acesso ao bucket financeiro confidencial
- Download de 187 arquivos
- Consulta a tickets restritos no Jira
- Uso de dispositivo não recorrente
```

### Explicação do score

```text
+20 login fora do horário
+25 recurso sensível incomum
+30 volume 4.2x acima da média
+10 dispositivo não recorrente
+7 correlação entre múltiplas fontes
```

### Perguntas para investigação

```text
- Existe chamado aprovado para esse acesso?
- O usuário mudou de função recentemente?
- O volume baixado é compatível com sua atividade?
- Esse dispositivo pertence à empresa?
- Há indício de vazamento ou compartilhamento externo?
```

---

## Tela 4: Revelação de identidade

Essa tela pode ser bloqueada para o analista.

Mensagem para analista comum:

```text
Identidade protegida

Você não possui permissão para visualizar dados pessoais deste ator.
A investigação inicial pode ser realizada com base no comportamento, score e eventos correlacionados.
```

Para investigador autorizado:

```text
Revelar identidade do ator A-4921

A revelação será registrada em auditoria.
Informe a justificativa:
[________________________________]

[Cancelar] [Revelar identidade]
```

Depois de revelar:

```text
Nome: João Silva
E-mail: joao.silva@empresa.com
Área: Financeiro
Gestor: Ana Martins

Evento registrado na trilha de auditoria.
```

---

## Modelo de dados do MVP

## Event

```json
{
  "id": "evt_001",
  "timestamp": "2026-05-17T02:13:00",
  "actor_ref": "A-4921",
  "source": "SSO",
  "category": "authentication",
  "action": "login",
  "resource": "AWS Console",
  "metadata": {
    "ip": "189.x.x.x",
    "location": "São Paulo",
    "device": "unknown-device"
  }
}
```

## ActorIdentity

```json
{
  "actor_ref": "A-4921",
  "real_name": "João Silva",
  "email": "joao.silva@empresa.com",
  "department": "Financeiro",
  "role": "Analista Financeiro",
  "manager": "Ana Martins"
}
```

Essa tabela deve ter acesso restrito.

## BehaviorProfile

```json
{
  "actor_ref": "A-4921",
  "usual_hours": {
    "start": "08:00",
    "end": "18:30"
  },
  "usual_locations": ["São Paulo"],
  "usual_sources": ["SSO", "Jira", "ERP"],
  "avg_daily_downloads": 22,
  "usual_resources": [
    "relatorios-financeiros",
    "jira-financeiro"
  ]
}
```

## Alert

```json
{
  "id": "INC-001",
  "actor_ref": "A-4921",
  "score": 92,
  "severity": "critical",
  "status": "new",
  "main_deviation": "Download anormal fora do horário usual",
  "usual_behavior": [
    "Acessa sistemas entre 08:00 e 18:30",
    "Volume médio de 22 arquivos por dia"
  ],
  "deviations": [
    "Login às 02:13",
    "Download de 187 arquivos",
    "Acesso a bucket sensível"
  ],
  "score_explanation": [
    {
      "reason": "Login fora do horário usual",
      "points": 20
    },
    {
      "reason": "Volume 4.2x acima da média",
      "points": 30
    }
  ]
}
```

## IdentityRevealAudit

```json
{
  "id": "audit_001",
  "alert_id": "INC-001",
  "actor_ref": "A-4921",
  "revealed_by": "investigador@empresa.com",
  "reason": "Possível exfiltração de dados financeiros",
  "revealed_at": "2026-05-17T14:42:00"
}
```

---

## Stack recomendada para o MVP

Como a prioridade é velocidade, usar:

```text
Frontend:
Next.js ou React

Backend:
Node.js/NestJS ou FastAPI

Banco:
PostgreSQL ou SQLite no MVP

Deploy on-premise:
Docker Compose

Autenticação no MVP:
Login fake por perfil
```

Para uma demo em 2 horas, pode ser ainda mais simples:

```text
React/Next.js
Dados mockados em JSON
Sem backend real
Botões simulando permissões
Dockerfile opcional
```

No discurso, apresentar a arquitetura on-premise.

---

## Arquitetura on-premise para apresentar

Cliente instala dentro da própria infraestrutura:

- App web;
- API;
- banco de dados local;
- worker de processamento;
- conectores de logs;
- motor de score;
- trilhas de auditoria.

Exemplo com Docker Compose:

```text
insider-platform/
  frontend
  api
  worker
  postgres
  redis
```

Fluxo:

```text
Logs entram pelos conectores
        ↓
Eventos são normalizados
        ↓
Perfis são atualizados
        ↓
Motor calcula desvios
        ↓
Alertas são gerados
        ↓
Analistas investigam sem ver identidade
        ↓
Investigador autorizado revela identidade se necessário
```

---

## Roadmap técnico

## Fase 1 — MVP de validação

Objetivo: demonstrar valor.

Entregas:

```text
Landing page
Dashboard mockado
Alertas com score
Tela de investigação
Anonimização do ator
Revelação simulada por permissão
Formulário de interesse
```

Prazo: 2 horas a 1 dia.

---

## Fase 2 — Protótipo funcional

Objetivo: processar dados reais anonimizados.

Entregas:

```text
Upload de CSV/JSON
Normalizador de eventos
Score baseado em regras
Banco local
Dashboard funcional
Controle simples de perfis
Auditoria de revelação de identidade
```

Prazo: 1 a 2 semanas.

---

## Fase 3 — Piloto on-premise

Objetivo: rodar em ambiente de cliente.

Entregas:

```text
Docker Compose
Conector para SIEM
Conector para SSO
Conector para AWS CloudTrail
Configuração de políticas
Retenção de dados
RBAC real
Logs de auditoria
Exportação de relatório
```

Prazo: 4 a 8 semanas.

---

## Fase 4 — Produto

Objetivo: robustez enterprise.

Entregas:

```text
Múltiplos conectores
Motor estatístico avançado
Baseline por usuário e por pares
Integração com SIEM/SOAR
Workflows de investigação
Aprovação para revelar identidade
Criptografia de dados sensíveis
Alta disponibilidade
Observabilidade
Hardening de segurança
```

Prazo: 3 a 6 meses.

---

## Priorização para o Startup Weekend

Para a validação em 2 horas, fazer exatamente isto:

```text
1. Landing page
2. Dashboard com dados mockados
3. Tela de alerta com score explicável
4. Tela mostrando identidade protegida
5. Botão de revelar identidade apenas para perfil autorizado
6. Formulário para captar empresas interessadas
```

Esse MVP comunica o produto inteiro sem depender de engenharia pesada.

---

## Diferenciais para destacar no pitch

### 1. Usa logs existentes

> A empresa não precisa trocar suas ferramentas atuais.

### 2. Foco em comportamento

> Não olhamos apenas eventos isolados, mas desvios em relação ao padrão do usuário.

### 3. Alerta investigável

> O alerta mostra o comportamento usual, o desvio e a explicação do score.

### 4. Privacidade na investigação

> O analista investiga o comportamento primeiro. A identidade só é revelada por pessoas autorizadas, com justificativa e auditoria.

Esse quarto ponto é muito forte, porque reduz resistência de RH, jurídico, compliance e LGPD.

---

## Frase final para o MVP

> Nosso MVP simula uma plataforma on-premise que integra logs existentes de SIEMs e ferramentas corporativas, cria perfis comportamentais anonimizados, detecta desvios com score explicável e permite investigação inicial sem exposição direta da identidade do colaborador. A identidade só pode ser revelada por usuários autorizados, mediante justificativa e registro de auditoria.

