# Damas Online

Jogo de damas brasileiras (8×8) para navegador, projetado inicialmente para partidas multiplayer entre dois dispositivos conectados à mesma rede local (LAN).

O projeto adota arquitetura **cliente-servidor**, com **React** no frontend e **Java + Spring Boot** no backend, onde o servidor atua como a única fonte oficial da verdade (autoridade sobre o estado e validação de todas as jogadas).

---

## 🎯 Objetivos

- Oferecer uma partida fluida e em tempo real entre dois jogadores na mesma rede local.
- Manter o **motor de regras** desacoplado de frameworks, APIs REST, WebSocket e banco de dados.
- Servir como projeto prático full-stack cobrindo React, Java, Spring Boot, WebSocket/STOMP, regras de negócio, testes automatizados e persistência relacional.

---

## 🛠️ Stack Tecnológica

### Frontend
- **React** (com **JavaScript**, sem TypeScript nesta versão)
- **Vite**
- **Material UI (MUI)**
- **CSS Modules** (sem Tailwind CSS)
- **React Router**
- **STOMP.js** + **SockJS Client** (comunicação em tempo real)
- **Fetch API** (comunicação REST)

### Backend
- **Java**
- **Spring Boot**
- **Spring Web** (API REST)
- **Spring WebSocket + STOMP**
- **Spring Data JPA / Hibernate** (etapa futura)
- **Bean Validation**
- **Maven**
- **JUnit 5** e **Mockito**

### Banco de Dados (etapa futura)
- **PostgreSQL**
- **Flyway** (recomendado para versionamento de migrações)

---

## ♟️ Regras do Jogo (Variante Brasileira — 8×8)

- **Tabuleiro:** 8 linhas × 8 colunas (coordenadas iniciando em `0` no backend e no frontend). Apenas as casas escuras são jogáveis.
- **Disposição inicial:** 12 peças para cada jogador. As peças **claras** iniciam a partida (linhas 5 a 7, movendo-se para cima) e as **escuras** ficam nas linhas 0 a 2 (movendo-se para baixo).
- **Peça comum (`MAN`):** move-se 1 casa na diagonal para frente; captura para frente e para trás.
- **Dama (`KING`):** move-se quantas casas livres desejar na diagonal (frente e trás) e captura à distância, podendo parar em qualquer casa livre após a peça capturada.
- **Captura obrigatória e lei da maioria:** sempre que houver captura disponível, ela é obrigatória. Havendo mais de uma sequência possível, o jogador deve escolher a que captura o **maior número de peças**.
- **Promoção:** uma peça comum é promovida a dama apenas se **terminar** a jogada na última linha adversária (passar por ela durante uma captura múltipla não promove a peça).
- **Capturas múltiplas:** peças capturadas são removidas do tabuleiro somente ao final da sequência e não podem ser capturadas duas vezes na mesma jogada.
- **Fim de jogo:** vence quem capturar todas as peças do oponente ou deixá-lo sem movimentos válidos.

---

## 📁 Estrutura Atual do Projeto

```text
damas-lan/
├── backend/       # Aplicação Spring Boot (Java + Maven)
├── frontend/      # Aplicação React (JavaScript + Vite)
├── .gitignore
└── README.md
```

---

## 🚀 Como Executar Localmente (Windows 11 / PowerShell)

### Pré-requisitos
- **JDK** (Java 21 LTS ou compatível)
- **Node.js** (versão LTS) e **npm**
- **Git**

### 1. Backend (Spring Boot)

Abra um terminal PowerShell em `damas-online\backend\` e execute:

```powershell
.\mvnw.cmd spring-boot:run
```

O servidor iniciará em `http://localhost:8080`.

Para executar os testes:

```powershell
.\mvnw.cmd test
```

### 2. Frontend (React + Vite)

Abra outro terminal PowerShell em `damas-online\frontend\` e execute:

```powershell
npm install
npm run dev
```

A aplicação estará disponível em `http://localhost:5173`.

> **Nota para rede local (LAN):** na etapa de testes entre dispositivos diferentes, o Vite será iniciado aceitando conexões externas (`--host 0.0.0.0`) e as configurações de CORS/WebSocket apontarão para o IP local da máquina servidora.

---

## 🗺️ Roadmap de Desenvolvimento

- [x] **Etapa 1 — Preparação do projeto:** estrutura inicial, templates Spring Boot e React/Vite executando localmente.
- [ ] **Etapa 2 — Motor do jogo em Java:** modelos base, tabuleiro, regras brasileiras, validação de jogadas e testes unitários (JUnit 5).
- [ ] **Etapa 3 — Interface React:** página inicial, tabuleiro 8×8, peças, seleção e responsividade com dados simulados.
- [ ] **Etapa 4 — Integração inicial:** DTOs, endpoints REST e consumo no frontend mantendo o backend como autoridade.
- [ ] **Etapa 5 — Salas e multiplayer:** código de sala, WebSocket/STOMP, atualização em tempo real e reconexão.
- [ ] **Etapa 6 — Persistência:** integração com PostgreSQL para histórico de partidas e jogadas.
- [ ] **Etapa 7 — Testes na rede local e acabamento:** validação em múltiplos dispositivos, ajustes visuais e revisão de segurança.

---

## 📜 Licença

Projeto desenvolvido para fins de estudo e portfólio.
