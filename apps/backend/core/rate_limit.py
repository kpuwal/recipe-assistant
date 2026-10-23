import threading
import time

from collections import defaultdict, deque
from math import ceil
from typing import Callable

from fastapi import HTTPException, Request

ActorKey = Callable[[Request], str | None]


class SlidingWindowLimiter:
    def __init__(self, max_requests: int, window_seconds: int):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._events = defaultdict(deque)
        self._lock = threading.Lock()

    def hit(self, key: str) -> float:
        now = time.monotonic()
        cutoff = now - self.window_seconds

        with self._lock:
            events = self._events[key]

            while events and events[0] <= cutoff:
                events.popleft()

            if len(events) >= self.max_requests:
                return max(0.0, events[0] + self.window_seconds - now)

            events.append(now)
            return 0.0


def _authenticated_actor(request: Request) -> str | None:
    email = getattr(request.state, "user_email", None)
    if email:
        return f"user:{email}"

    if getattr(request.state, "auth_method", None) == "api_key":
        return "api_key"

    return None


def rate_limit(
    scope: str,
    max_requests: int,
    window_seconds: int,
    key_func: ActorKey | None = None,
):
    limiter = SlidingWindowLimiter(max_requests, window_seconds)
    actor_key = key_func or _authenticated_actor

    async def dependency(request: Request) -> None:
        key = actor_key(request)
        if not key:
            return

        retry_after = limiter.hit(f"{scope}:{key}")
        if retry_after > 0:
            raise HTTPException(
                status_code=429,
                detail="Too many requests. Try again later.",
                headers={"Retry-After": str(max(1, ceil(retry_after)))},
            )

    return dependency
