import importlib.util
from pathlib import Path
import sqlite3
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("slap_server", Path(__file__).resolve().parents[1] / "server.py")
server = importlib.util.module_from_spec(spec)
spec.loader.exec_module(server)

class MetricsTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.old = server.DB
        server.DB = Path(self.temp.name) / "test.sqlite3"
        with server.connect() as db:
            db.execute("CREATE TABLE slaps (leader TEXT, country TEXT, count INTEGER, PRIMARY KEY(leader,country))")
            db.executemany("INSERT INTO slaps VALUES(?,?,?)", [("USA","US",3),("USA","IN",2),("IND","IN",4)])

    def tearDown(self):
        server.DB = self.old
        self.temp.cleanup()

    def test_country_split(self):
        self.assertEqual(server.metrics("USA"), {"same":3, "other":2})
        self.assertEqual(server.metrics("IND"), {"same":4, "other":0})
        self.assertEqual(server.metrics("CHN"), {"same":0, "other":0})

if __name__ == "__main__":
    unittest.main()
