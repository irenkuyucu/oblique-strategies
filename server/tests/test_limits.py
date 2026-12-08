import unittest

from server.limits import RateLimiter, client_key


class FakeClock:
    def __init__(self, now=1000.0):
        self.now = now

    def __call__(self):
        return self.now


class ClientKeyTest(unittest.TestCase):
    def test_ipv4_addresses_are_kept_as_they_are(self):
        self.assertEqual(client_key("203.0.113.7"), "203.0.113.7")

    def test_ipv6_addresses_are_grouped_by_their_64(self):
        self.assertEqual(client_key("2001:db8:1:2:aaaa::1"), "2001:db8:1:2::/64")
        self.assertEqual(client_key("2001:db8:1:2:bbbb::9"), "2001:db8:1:2::/64")
        self.assertNotEqual(client_key("2001:db8:1:3::1"), client_key("2001:db8:1:2::1"))

    def test_ipv4_mapped_ipv6_counts_as_ipv4(self):
        self.assertEqual(client_key("::ffff:203.0.113.7"), "203.0.113.7")

    def test_anything_else_is_used_as_is(self):
        self.assertEqual(client_key("not-an-address"), "not-an-address")


class RateLimiterTest(unittest.TestCase):
    def setUp(self):
        self.clock = FakeClock()
        self.limiter = RateLimiter(3, 3600, clock=self.clock)

    def test_hits_up_to_the_limit_pass(self):
        self.assertEqual([self.limiter.check("a") for _ in range(3)], [0, 0, 0])

    def test_past_the_limit_it_says_how_long_to_wait(self):
        for _ in range(3):
            self.limiter.check("a")
            self.clock.now += 100
        self.assertEqual(self.limiter.check("a"), 3600 - 300)

    def test_keys_are_counted_separately(self):
        for _ in range(3):
            self.limiter.check("a")
        self.assertEqual(self.limiter.check("b"), 0)

    def test_the_window_slides(self):
        self.limiter.check("a")
        self.clock.now += 1800
        self.limiter.check("a")
        self.limiter.check("a")
        self.assertGreater(self.limiter.check("a"), 0)
        self.clock.now += 1800
        self.assertEqual(self.limiter.check("a"), 0)
        self.assertGreater(self.limiter.check("a"), 0)

    def test_refused_hits_are_not_counted(self):
        for _ in range(10):
            self.limiter.check("a")
        self.clock.now += 3600
        self.assertEqual([self.limiter.check("a") for _ in range(3)], [0, 0, 0])

    def test_the_wait_rounds_up_to_whole_seconds(self):
        for _ in range(3):
            self.limiter.check("a")
        self.clock.now += 3599.9
        self.assertEqual(self.limiter.check("a"), 1)

    def test_idle_visitors_are_forgotten(self):
        self.limiter.check("a")
        self.clock.now += 3600
        self.limiter.check("b")
        self.assertEqual(self.limiter.tracked_keys(), 1)

    def test_a_limit_below_1_is_refused(self):
        with self.assertRaises(ValueError):
            RateLimiter(0, 60)


if __name__ == "__main__":
    unittest.main()
