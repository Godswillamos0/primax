import redis

from app.core.config import settings


class SessionStore:
    def __init__(self) -> None:
        self._client: redis.Redis | None = None
        self._available: bool | None = None

    def _redis(self) -> redis.Redis | None:
        if self._available is False:
            return None
        if self._client is None:
            self._client = redis.Redis.from_url(
                settings.REDIS_URL,
                decode_responses=True,
                socket_connect_timeout=2,
                socket_timeout=2,
            )
        try:
            self._client.ping()
            self._available = True
        except redis.RedisError:
            self._available = False
            return None
        return self._client

    def store_access(self, jti: str, user_id: str, ttl_seconds: int) -> None:
        client = self._redis()
        if client:
            client.setex(f"access:{jti}", ttl_seconds, user_id)

    def store_refresh(self, jti: str, user_id: str, ttl_seconds: int) -> None:
        client = self._redis()
        if client:
            client.setex(f"refresh:{jti}", ttl_seconds, user_id)

    def access_active(self, jti: str) -> bool:
        client = self._redis()
        if client is None:
            return False
        return client.exists(f"access:{jti}") == 1

    def refresh_user(self, jti: str) -> str | None:
        client = self._redis()
        if client is None:
            return None
        return client.get(f"refresh:{jti}")

    def revoke_access(self, jti: str) -> None:
        client = self._redis()
        if client:
            client.delete(f"access:{jti}")

    def revoke_refresh(self, jti: str) -> None:
        client = self._redis()
        if client:
            client.delete(f"refresh:{jti}")


session_store = SessionStore()
