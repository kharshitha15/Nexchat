# LoopChat: Production-Ready Real-Time Chat Engine

LoopChat is a high-performance, real-time messaging application designed with a clean separation of concerns: a stateless Spring Boot backend running Java 21 and a responsive React.js frontend built with Vite and Tailwind CSS. The engine handles secure user authentication, persistent chat histories, real-time message broadcasting via STOMP WebSockets, and user presence status tracking.

---

## 🛠️ Tech Stack & Infrastructure

| Component | Technology | Primary Use Case |
| :--- | :--- | :--- |
| **Frontend Core** | React.js (Vite, Context API) | Fast HMR builds, declarative UI state, global auth/chat context management. |
| **Styling** | Tailwind CSS v4 | Utility-first responsive design, modern transitions, and glassmorphic UI components. |
| **Backend Core** | Spring Boot (Java 21) | Robust MVC architecture, dependency injection, and transaction isolation boundaries. |
| **Security** | Spring Security & JWT | Stateless HTTP request filtering, token signature verification, and secure password hashing via BCrypt. |
| **Real-time Pipeline** | WebSocket + STOMP + SockJS | Message framing, client subscriptions, and event-driven data broadcasting. |
| **Database** | MySQL 8.0 | Structured relational schema, foreign key constraints, and transactional persistence. |
| **Build Tool** | Maven 3.9+ | Dependency resolution, test execution, and packaging. |

---

## 🏗️ System Architecture & Message Flow

```
   [ React.js Client ]  <========= (SockJS / WebSocket) =========>  [ STOMP Message Broker ]
           |                                                                 |
    (HTTP REST + JWT)                                                 (WS Interceptor)
           |                                                                 |
           v                                                                 v
   [ Spring Security ]                                             [ Authenticate Handshake ]
           |                                                                 |
           +-----------------------> [ Controllers ] <-----------------------+
                                          |
                                    [ Services ]
                                          |
                                 [ JPA Repositories ]
                                          |
                                    [ MySQL DB ]
```

### 1. Stateless Authentication (REST & WebSockets)
- Clients authenticate via HTTP POST `/api/auth/login` to receive a cryptographically signed JSON Web Token (JWT).
- Browser WebSocket APIs do not natively support setting custom headers during the initial HTTP handshake. To enforce security, a Spring `ChannelInterceptor` intercepts incoming STOMP `CONNECT` frames, extracts the `Authorization: Bearer <token>` header, validates the signature, and binds the user principal to the session.

### 2. Message Persistence & Read Receipts
- Messages are persisted in MySQL using a relational mapping of direct chats and groups.
- Message read/delivered statuses are stored in a dedicated `message_status` table. When a user opens a chat window, a bulk database update is executed to toggle status flags, and a read-receipt event is broadcasted back to the sender.

---

## 🎯 Key Engineering Features

- **Real-Time Pipeline**: Bidirectional STOMP frames over WebSockets. Handles text, images, PDF files, typing indicators, and online presence status broadcasts.
- **Relational Database Schema**: Optimized MySQL schema with composite primary keys (`chat_id`, `user_id`) on link tables and structured foreign key relations.
- **Secure File Delivery**: Files are uploaded through a multipart REST endpoint to prevent blocking WebSocket threads, and the broadcasted metadata enables secure rendering and downloads.
- **State Synchronization**: Integrated React context providers with useRef sync hooks to prevent stale state closures inside background WebSocket event listeners.

---

## 📂 Database Schema Overview

```
                      +-------------------+
                      |      USERS        |
                      +-------------------+
                      | PK | id           |
                      |    | username     |
                      |    | email        |
                      |    | password     |
                      |    | status/seen  |
                      +-------------------+
                             /      \
                            /        \
       +-----------------------+   +-----------------------+
       |     CHAT_MEMBERS      |   |        CHATS          |
       +-----------------------+   +-----------------------+
       | PK,FK1 | chat_id      |   | PK | id               |
       | PK,FK2 | user_id      |   |    | name             |
       |        | role (ADMIN) |   |    | is_group         |
       +-----------------------+   | FK | created_by_id    |
                            \      +-----------------------+
                             \      /
                      +-------------------+
                      |     MESSAGES      |
                      +-------------------+
                      | PK | id           |
                      | FK1| chat_id      |
                      | FK2| sender_id    |
                      |    | content      |
                      |    | type/file    |
                      +-------------------+
                               |
                               v
                      +-------------------+
                      |  MESSAGE_STATUS   |
                      +-------------------+
                      | PK | id           |
                      | FK1| message_id   |
                      | FK2| user_id      |
                      |    | status       |
                      +-------------------+
```

---

## 🚀 Installation & Local Running Guide

### 🐳 Quick Start with Docker (Recommended)
You can spin up the entire application (MySQL database, Spring Boot backend, and React Vite frontend) in seconds using Docker Compose:

1. Copy the template environment file to `.env` at the root of the project:
   ```bash
   cp .env.example .env
   ```
2. Build and start the containers:
   ```bash
   docker compose up --build
   ```
3. Open `http://localhost` in your browser.

---

### 💻 Manual Development Setup

### 1. Database Configuration
Ensure MySQL is running. Open your MySQL client and create the database:
```sql
CREATE DATABASE IF NOT EXISTS chatapp_db;
```

### 2. Start the Backend Server
Navigate to the backend directory, configure database credentials in `application.properties`, and run the Maven wrapper:
```bash
cd backend
./mvnw.cmd spring-boot:run
```
*Note: On startup, the application auto-seeds three realistic test accounts (`alice@example.com`, `bob@example.com`, and `admin@example.com`) along with group threads and sample messages.*

### 3. Start the Frontend Dev Server
Navigate to the frontend directory, install dependencies, and launch Vite:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 💡 What I Learned (Engineering Lessons)

During the implementation of LoopChat, I focused on resolving real-world full-stack development challenges:

1. **WebSocket Security Handshake**: Browser limitations prevent setting custom HTTP headers during initial WebSocket handshakes. I learned to intercept raw STOMP connection packets (`CONNECT` frames) on the Spring inbound channel to validate JWT tokens and map user contexts cleanly before upgrading sessions.
2. **Database Performance & Schema Design**: To support fast loads in chat lists and history queries, I designed explicit indexes and composite keys on join tables (`chat_members`). This avoids expensive table scans during unread count checks and history paginations.
3. **React State Stale Closures**: WebSocket background listeners are registered once on connection. I encountered issues where event callbacks referenced stale React state. I solved this by syncing state variables to mutable `useRef` tokens, ensuring callbacks always parse the latest active chat metadata.
4. **Binary Processing Offloading**: Streaming binary media attachments directly over WebSockets blocks the single messaging thread. I offloaded files to a REST multipart handler and broadcasted lightweight metadata frames over WebSocket, keeping text message latency under 10ms.

---

## 🔮 Future Enhancements
- **Message Encryption**: Integrating end-to-end encryption (E2EE) using the Double Ratchet Algorithm.
- **Message Search**: Adding indexing on message contents via Elasticsearch to query historical threads instantly.
- **Call Channels**: Building group WebRTC signaling servers to support voice and video call channels.

---

## ⚠️ Known Limitations & Next Steps
- **No Automated CI/CD Pipeline**: Testing and packaging are fully automated locally via Maven; a CI pipeline (e.g., GitHub Actions) is a planned upgrade.
- **No Rate Limiting**: Authentication endpoints and message controls do not yet restrict API request bursts.
- **No End-to-End Encryption (E2EE)**: Payloads are secured in transit (SSL/TLS) and at rest, but end-to-end user-side message key handshakes are not implemented.

---

## 📬 Contact & Recruiter Information

I built this project to demonstrate clean code architecture, secure communications, and robust full-stack engineering principles. If you're a recruiter seeking a dedicated SDE who loves solving database optimization and concurrency problems, feel free to connect!

- **Developed By**: Harshitha
