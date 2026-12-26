# Damas LAN

Jogo de damas brasileiras (8×8) para navegador, projetado para partidas multiplayer em tempo real na rede local (LAN) ou na web.

O projeto adota arquitetura **cliente-servidor**, com **React** no frontend e **Java + Spring Boot** no backend, onde o servidor atua como a única fonte oficial da verdade (validação de regras, turnos, empates e persistência).

---

## 🎯 Objetivos

- Oferecer partidas fluidas e em tempo real entre dois jogadores (além de modo observador).
- Manter o **motor de regras** desacoplado de frameworks, APIs REST, WebSocket e banco de dados.
- Servir como projeto full-stack cobrindo React, Java, Spring Boot, WebSocket/STOMP, regras de negócio, testes automatizados e persistência relacional.

---

## 🛠️ Stack Tecnológica

### Frontend
- **React** (JavaScript)
- **Vite**
- **Material UI (MUI)**
- **CSS Modules**
- **React Router**
- **STOMP.js** + **SockJS Client** (comunicação em tempo real)
- **Fetch API** (comunicação REST)

### Backend
- **Java** + **Spring Boot**
- **Spring Web** (API REST)
- **Spring WebSocket + STOMP** (com fila privada `/user/queue/errors`)
- **Spring Data JPA / Hibernate** (`ddl-auto=validate`)
- **Flyway** (versionamento de esquema SQL)
- **Bean Validation**
- **Maven**, **JUnit 5** e **Mockito**

### Banco de Dados
- **MySQL** (local) / **TiDB Cloud** (produção)

---

## ♟️ Regras do Jogo (Variante Brasileira — 8×8)

- **Tabuleiro:** 8×8 (coordenadas iniciando em `0`). Apenas as casas escuras são jogáveis.
- **Disposição inicial:** 12 peças por jogador. As **claras** iniciam nas linhas 5 a 7 e as **escuras** nas linhas 0 a 2.
- **Peça comum (`PAWN`):** move-se 1 casa na diagonal para frente; captura para frente e para trás.
- **Dama (`QUEEN`):** move-se quantas casas livres desejar na diagonal e captura à distância.
- **Captura obrigatória e lei da maioria:** havendo captura disponível, ela é obrigatória; em múltiplas opções, deve-se escolher a sequência com o **maior número de capturas**.
- **Promoção:** ocorre apenas se a pedra comum **terminar** a jogada na última linha adversária.
- **Capturas múltiplas:** peças capturadas são removidas apenas ao final da sequência e não podem ser capturadas duas vezes no mesmo lance.
- **Fim de jogo:** vence quem deixar o oponente sem jogadas válidas (ou por desistência).
- **Empates oficiais:**
  - **Comum acordo:** um jogador solicita empate e o adversário pode aceitar ou recusar.
  - **Tripla repetição:** mesma posição exata das peças com o mesmo jogador da vez ocorrendo 3 vezes.
  - **Regra dos 20 lances:** 20 lances de cada lado (40 meios-lances) apenas com damas e sem captura nem movimento de pedra comum.

---

## 📁 Estrutura do Projeto

```text
damas-lan/
├── backend/         # Aplicação Spring Boot (Java + Maven)
├── damas-frontend/  # Aplicação React (JavaScript + Vite)
├── docs/            # Protótipos e especificações
├── .gitignore
└── README.md
```

---

## 🚀 Como Executar Localmente (Windows 11 / PowerShell)

### Pré-requisitos
- **JDK** compatível com o projeto (`pom.xml`)
- **Node.js** (LTS) e **npm**
- **MySQL** em execução localmente

### 1. Backend (Spring Boot)

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

O servidor inicia em `http://localhost:8080`. As migrações do banco são aplicadas automaticamente via Flyway (`V1__create_schema.sql`).

Para rodar os testes:

```powershell
.\mvnw.cmd test
```

### 2. Frontend (React + Vite)

```powershell
cd damas-frontend
npm install
npm run dev
```

A aplicação ficará disponível em `http://localhost:5173`.

### 3. Jogando na rede local (LAN)

1. Descubra o IPv4 do computador (no PowerShell: `ipconfig`, ex.: `192.168.0.15`).
2. No backend, inclua esse IP em `CORS_ALLOWED_ORIGINS`:

```powershell
$env:CORS_ALLOWED_ORIGINS="http://localhost:5173,http://192.168.0.15:5173"
.\mvnw.cmd spring-boot:run
```

3. No celular/outro PC na mesma rede, acesse `http://192.168.0.15:5173`. Libere as portas `5173` e `8080` no Firewall do Windows se necessário.

---

## 🗺️ Roadmap

- [x] **Etapa 1 — Preparação do projeto**
- [x] **Etapa 2 — Motor de regras brasileiras em Java e testes unitários**
- [x] **Etapa 3 — Interface React responsiva com tabuleiro 8×8**
- [x] **Etapa 4 — API REST e autoridade no servidor**
- [x] **Etapa 5 — Salas, multiplayer em tempo real (WebSocket/STOMP) e reconexão**
- [x] **Etapa 6 — Persistência com MySQL/TiDB e migrações Flyway**
- [x] **Etapa 7 — Regras oficiais de empate e expiração de salas inativas**

---

## ⚠️ Limitações Conhecidas

- O estado ativo das partidas é mantido em memória (adequado para execução em instância única).
- Links de convite gerados em `localhost` funcionam apenas na mesma máquina; para LAN, acesse o site pelo IP local do servidor.

---

## 📜 Licença

Projeto desenvolvido para fins de estudo e portfólio.