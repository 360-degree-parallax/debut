"""Run with python3 04-scenario/test_cg_ratio.py."""
import unittest

from cg_index import expected_ratio, needs_resize


class RatioTest(unittest.TestCase):
    def test_slots(self):
        for channel, path, w, h in [
            ('VN', 'art/bond/B01.webp', 1560, 780),
            ('VN', 'art/story/w1-10-vn.webp', 1560, 780),
            ('VN', 'art/story/w1-10.webp', 384, 384),
            ('VN', 'art/story/monthly-pass.webp', 384, 384),
            ('VN', 'art/story/monthly-close-pass.webp', 1560, 780),
            ('VN', 'art/story/dorm-am.webp', 540, 960),
            ('VN', 'art/story/dorm/H04-1.webp', 384, 384),
            ('VN', 'art/story/prop-tape.webp', 320, 320),
            ('VN', 'art/story/week2/field-1.webp', 384, 384),
            ('LINK 원화', 'art/link-cast/h-room.webp', 560, 280),
            ('LINK 원화', 'art/link-cast/p01.webp', 621, 621),
            ('LINK', 'photo.webp', 448, 448),
            ('PULSE', 'photo.webp', 448, 448),
        ]:
            with self.subTest(path=path, channel=channel):
                target = expected_ratio(channel, path)
                self.assertFalse(needs_resize(target, w, h))
                self.assertTrue(needs_resize(target, w + 1, h))
                self.assertFalse(needs_resize(target, 0, 0))


if __name__ == '__main__':
    unittest.main()
