"""Local SlapFirst server with shared, self-reported country metrics."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
import json
import sqlite3
import argparse
import re

ROOT = Path(__file__).resolve().parent
DB = ROOT / "votes.sqlite3"
LEADER_COUNTRIES = {"USA":"US", "CHN":"CN", "IND":"IN", "RUS":"RU", "FRA":"FR", "GBR":"GB", "DEU":"DE"}
LEADERS = set(LEADER_COUNTRIES)
COUNTRIES = set("AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split())

def connect():
    return sqlite3.connect(DB, timeout=10)

with connect() as db:
    db.execute("CREATE TABLE IF NOT EXISTS slaps (leader TEXT NOT NULL, country TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(leader,country))")

def metrics(leader):
    with connect() as db:
        rows = dict(db.execute("SELECT country,count FROM slaps WHERE leader=?", (leader,)))
    return {"same": rows.get(LEADER_COUNTRIES[leader], 0), "other": sum(rows.values()) - rows.get(LEADER_COUNTRIES[leader], 0)}

class Handler(SimpleHTTPRequestHandler):
    def reply(self, data, status=200):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url = urlsplit(self.path)
        if url.path == "/api/metrics":
            leader = parse_qs(url.query).get("leader", [""])[0]
            return self.reply(metrics(leader) if leader in LEADERS else {"error": "Invalid leader"}, 200 if leader in LEADERS else 400)
        if url.path == "/api/leaderboard":
            rows = [{"leader": leader, "total": sum(metrics(leader).values())} for leader in LEADERS]
            return self.reply(sorted(rows, key=lambda r: (-r["total"], r["leader"])))
        public = url.path in ("/", "/index.html", "/style.css", "/scene.js", "/mesh-data.js", "/three-arena.js", "/head-assets.js", "/milestones.js", "/site-config.js", "/data-store.js")
        vendor = url.path in (
            "/vendor/three/three.module.js", "/vendor/three/three.core.js",
            "/vendor/three/addons/loaders/GLTFLoader.js",
            "/vendor/three/addons/utils/BufferGeometryUtils.js",
            "/vendor/three/addons/utils/SkeletonUtils.js")
        head = bool(re.fullmatch(r"/heads/(USA|CHN|IND|RUS|FRA|GBR|DEU)\.glb", url.path))
        audio = bool(re.fullmatch(r"/audio/milestone-(10|20|30|50)\.wav", url.path))
        if not (public or vendor or head or audio):
            return self.send_error(404)
        return super().do_GET()

    def do_POST(self):
        if self.path != "/api/slap":
            return self.reply({"error": "Not found"}, 404)
        origin = self.headers.get("Origin")
        if origin and urlsplit(origin).netloc != self.headers.get("Host"):
            return self.reply({"error": "Invalid origin"}, 403)
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 < size <= 256 or self.headers.get_content_type() != "application/json":
                raise ValueError()
            data = json.loads(self.rfile.read(size))
            leader, country = data["leader"], data["country"]
            if leader not in LEADERS or country not in COUNTRIES:
                raise ValueError()
        except (ValueError, KeyError, TypeError):
            return self.reply({"error": "Invalid request"}, 400)
        with connect() as db:
            db.execute("INSERT INTO slaps VALUES(?,?,1) ON CONFLICT(leader,country) DO UPDATE SET count=count+1", (leader, country))
        return self.reply(metrics(leader))

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    server = ThreadingHTTPServer(("127.0.0.1", args.port), partial(Handler, directory=str(ROOT)))
    print(f"SlapFirst running at http://127.0.0.1:{server.server_port}", flush=True)
    server.serve_forever()
