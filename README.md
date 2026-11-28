# TheBestToDoList

A simple task management web application with a FastAPI backend and a web frontend.

## Features

- Create, edit and delete tasks
- Mark tasks as completed or incomplete
- Set task deadlines
- Organize tasks using categories
- Filter tasks by category
- Reorder tasks
- Automatically identify overdue tasks

## Tech Stack

### Backend
- Python 3.12+
- FastAPI
- SQLAlchemy 2.x (async)
- PostgreSQL
- Alembic
- Pydantic v2
- Poetry

### Frontend
- HTML
- CSS
- JavaScript

## Project Structure

```text
TheBestToDoList/
├── backend/
│   ├── database/
│   ├── migrations/
│   ├── models/
│   ├── repository/
│   ├── services/
│   ├── config.py
│   ├── main.py
│   └── pyproject.toml
├── app.js
├── index.html
├── styles.css
└── README.md
```

## Local Development

### Requirements

- Python 3.12+
- Poetry
- PostgreSQL

### 1. Clone the repository

```bash
git clone https://github.com/Eyrend/TheBestToDoList.git
cd TheBestToDoList
```

### 2. Configure the backend

```bash
cd backend
poetry install --no-root
cp .env.example .env
```

Edit `.env` and specify your PostgreSQL connection:

```env
DATABASE_URL=postgresql+asyncpg://username:password@localhost:5432/todolist_db
DEBUG=false
FRONTEND_URL=http://localhost:5500
```

Create the PostgreSQL database before running migrations.

### 3. Apply database migrations

```bash
poetry run alembic upgrade head
```

### 4. Start the backend

```bash
poetry run uvicorn main:app --reload
```

The API will be available at:

- API: http://localhost:8000
- Swagger documentation: http://localhost:8000/docs

### 5. Start the frontend

Open another terminal in the project root:

```bash
python3 -m http.server 5500
```

Open http://localhost:5500 in your browser.

## Configuration

The backend uses environment variables for configuration.

Never commit `.env` files or real database credentials. Use `.env.example` as a template.

## License

No license specified yet.
