"""Verify the connector-triggered Actions checkout without external dependencies."""
import os
import subprocess
import unittest
from pathlib import Path


class PushSmokeTest(unittest.TestCase):
    def test_push_event(self):
        self.assertEqual(os.environ['GITHUB_EVENT_NAME'], 'push')
        self.assertEqual(os.environ['GITHUB_REF'], 'refs/heads/ci/agent1')

    def test_exact_checkout(self):
        head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip()
        self.assertEqual(head, os.environ['GITHUB_SHA'])
        self.assertTrue(Path('.github/workflows/agent1-push-smoke.yml').is_file())
        print(f'Agent 1 push CI verified checkout {head}', flush=True)


if __name__ == '__main__':
    unittest.main(verbosity=2)
