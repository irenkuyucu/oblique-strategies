"""Per-visitor request limits, kept in memory."""

import ipaddress
import math
import threading
import time
from collections import deque


def client_key(address):
    """Group an address the way one visitor can use it: IPv4 as is, IPv6 by its /64."""
    try:
        ip = ipaddress.ip_address(address)
    except ValueError:
        return address
    if ip.version == 6:
        if ip.ipv4_mapped:
            return str(ip.ipv4_mapped)
        return str(ipaddress.ip_network(f"{ip}/64", strict=False))
    return str(ip)


class RateLimiter:
    """Allows each key at most `limit` hits in any `window` seconds."""

    def __init__(self, limit, window, clock=time.monotonic):
        if limit < 1:
            raise ValueError("limit must be at least 1")
        self.limit = limit
        self.window = window
        self._clock = clock
        self._hits = {}
        self._lock = threading.Lock()
        self._last_sweep = clock()

    def check(self, key):
        """Record a hit and return 0, or return the seconds to wait if the key is over its limit."""
        now = self._clock()
        with self._lock:
            self._sweep(now)
            hits = self._hits.setdefault(key, deque())
            while hits and hits[0] <= now - self.window:
                hits.popleft()
            if len(hits) >= self.limit:
                # Hits still kept are less than a window old, so this is always 1 or more.
                return math.ceil(hits[0] + self.window - now)
            hits.append(now)
            return 0

    def tracked_keys(self):
        with self._lock:
            return len(self._hits)

    def _sweep(self, now):
        # Forget visitors whose hits have all aged out, at most once a minute.
        if now - self._last_sweep < 60:
            return
        self._last_sweep = now
        stale = [key for key, hits in self._hits.items() if not hits or hits[-1] <= now - self.window]
        for key in stale:
            del self._hits[key]
