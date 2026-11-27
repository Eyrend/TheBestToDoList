from datetime import datetime, timezone

def now():
    return datetime.now(timezone.utc)

class ToDo:

    def __init__(self, id, title,
                 tag, position, description=None,
                 deadline=None, is_completed=False, created_at=None
                 ):
        self.id = id
        self.title = title
        self.description = description
        self.deadline = deadline
        self.is_completed = is_completed
        self.tag = tag
        self.position = position
        if created_at is None:
            created_at=now()

        self.created_at = created_at    

todo = ToDo(
    id=1,
    title="Learn Python",
    tag="study",
    position=0
)

print(todo.title)
print(todo.created_at)
print(todo.is_completed)