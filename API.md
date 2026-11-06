# Todo List API

## 1. General Information

- **Base URL:** `http://localhost:8000`
- **Data format:** JSON
- **Content-Type:** `application/json`
- **Authentication:** None

## 2. Task Model

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | integer | Yes | Unique task identifier |
| `title` | string | Yes | Task title |
| `description` | string or null | No | Task description |
| `deadline` | datetime or null | No | Task deadline |
| `is_completed` | boolean | Yes | Completion status |
| `tag` | string | Yes | Task category |
| `position` | integer | Yes | Position in the task list |
| `created_at` | datetime | Yes | Task creation timestamp |

### Available Tags

A task must belong to exactly one category:

- `study`
- `work`
- `personal`

## 3. Endpoints

### 3.1. Create Task

`POST /todos`

Creates a new task.

**Request body:**

```json
{
  "title": "Learn Python",
  "description": "Study FastAPI",
  "deadline": "2026-11-10T18:00:00",
  "tag": "study"
}
```

**Required fields:**
- `title`
- `tag`

**Optional fields:**
- `description`
- `deadline`

**Response: `201 Created`**

Returns the created task with all fields, including its generated `id`, initial completion status, position and creation timestamp.

### 3.2. Get All Tasks

`GET /todos`

Returns all tasks.

**Optional query parameter:**

- `tag` — filters tasks by one category:
  - `study`
  - `work`
  - `personal`

**Examples:**

- `GET /todos` — returns all tasks.
- `GET /todos?tag=study` — returns only tasks tagged as `study`.
- `GET /todos?tag=work` — returns only tasks tagged as `work`.

If no tag is provided, all tasks are returned.

**Response: `200 OK`**

Returns an array of tasks.

### 3.3. Get Task

`GET /todos/{id}`

Returns a task by its unique ID.

**Example:**

`GET /todos/1`

**Response: `200 OK`**

Returns the requested task.

### 3.4. Update Task

`PATCH /todos/{id}`

Updates selected task fields.

**Request body example:**

```json
{
  "title": "Learn FastAPI",
  "description": "Study dependencies",
  "tag": "work"
}
```

Only provided fields are updated. Other fields remain unchanged.

**Response: `200 OK`**

Returns the updated task.

### 3.5. Delete Task

`DELETE /todos/{id}`

Deletes a task by its unique ID.

**Response: `204 No Content`**

No response body is returned.

### 3.6. Change Completion Status

`PATCH /todos/{id}`

Changes the task completion status.

**Request body:**

```json
{
  "is_completed": true
}
```

To mark a task as incomplete, send `false`.

**Response: `200 OK`**

Returns the updated task.

### 3.7. Reorder Tasks

`PUT /todos/order`

Updates the order of tasks after drag and drop.

**Request body:**

```json
{
  "task_ids": [3, 1, 2]
}
```

The array defines the new task order. The backend saves the corresponding positions.

**Response: `200 OK`**

Returns a confirmation of the updated order.

## 4. Error Responses

| Status Code | Meaning |
|---|---|
| `404 Not Found` | Requested task does not exist |
| `422 Unprocessable Entity` | Invalid request data |
| `500 Internal Server Error` | Internal server error |

## 5. Additional Rules

- Tasks can be created without a description or deadline.
- Each task must have exactly one category.
- Only three categories are available: `study`, `work`, `personal`.
- Tasks can be filtered only by category.
- Only one category can be selected at a time.
- If no category is selected, all tasks are displayed.
- Task completion can be reversed by setting `is_completed` to `false`.
- A task is overdue if its deadline has passed and it has not been completed.
- Overdue status is calculated automatically and is not stored as a separate field.
- Task order is controlled manually through drag and drop.
- Authentication and user registration are not required.

