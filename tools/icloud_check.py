"""Diagnose an iCloud shared album link the way the TV app reads it.

Prints only structure: HTTP status codes, field names, counts and error codes.
Never prints the link, the album ID, access tokens or photo download addresses.
"""
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

link = os.environ.get("ALBUM", "").strip()
if not link:
    sys.exit("No TVHOME_TEST_ALBUM secret set.")

m = re.search(r"/shared/album/([A-Za-z0-9_-]{8,200})", link) or re.match(r"^([A-Za-z0-9_-]{8,200})$", link)
if not m:
    sys.exit("Link format not recognised (expected photos.icloud.com/shared/album/...).")
album_id = m.group(1)
print(f"::add-mask::{album_id}")
print(f"Album ID: {len(album_id)} characters, starts with '{album_id[:2]}'")

CK = "https://ckdatabasews.icloud.com/database/1/com.apple.photos.cloud/production/"


def post(url, body, origin="https://www.icloud.com", ctype="text/plain"):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method="POST")
    req.add_header("Content-Type", ctype)
    if origin:
        req.add_header("Origin", origin)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")


def shape(obj, depth=0, max_depth=3):
    """Field names and value types only."""
    if depth >= max_depth:
        return type(obj).__name__
    if isinstance(obj, dict):
        return {k: shape(v, depth + 1, max_depth) for k, v in obj.items()}
    if isinstance(obj, list):
        return [f"list of {len(obj)}"] + ([shape(obj[0], depth + 1, max_depth)] if obj else [])
    if isinstance(obj, bool):
        return obj
    if isinstance(obj, (int, float)):
        return "number"
    if isinstance(obj, str):
        return f"string({len(obj)})"
    return type(obj).__name__


key = urllib.parse.quote(album_id)
body = {"shortGUIDs": [{"value": album_id, "shouldFetchRootRecord": True}]}
variants = [
    ("resolve, Origin www.icloud.com", CK + f"public/records/resolve?remapEnums=true&getCurrentSyncToken=true&sharing_url_key={key}", "https://www.icloud.com"),
    ("resolve, Origin photos.icloud.com", CK + f"public/records/resolve?remapEnums=true&getCurrentSyncToken=true&sharing_url_key={key}", "https://photos.icloud.com"),
    ("resolve, no sharing_url_key", CK + "public/records/resolve?remapEnums=true&getCurrentSyncToken=true", "https://www.icloud.com"),
]
good = None
for name, url, origin in variants:
    status, text = post(url, body, origin)
    print(f"\n== {name}: HTTP {status}")
    try:
        data = json.loads(text)
    except ValueError:
        print("  (not JSON)", text[:120].replace(album_id, "<id>"))
        continue
    results = data.get("results") or []
    r0 = results[0] if results else {}
    print("  top-level fields:", list(data.keys()))
    print("  result fields:", list(r0.keys()))
    for k in ("serverErrorCode", "reason", "requireAppleLogin", "shareType", "participantPermission", "publicPermission"):
        if k in r0:
            v = r0[k]
            print(f"  {k}: {v if isinstance(v, (bool, int)) or k in ('serverErrorCode', 'shareType', 'participantPermission', 'publicPermission') else '<text>'}")
    if "reason" in r0:
        print("  reason text:", str(r0["reason"])[:160].replace(album_id, "<id>"))
    acc = r0.get("anonymousPublicAccess") or {}
    print("  anonymousPublicAccess:", {k: ("present" if v else "empty") for k, v in acc.items()} if acc else "missing")
    part = acc.get("databasePartition", "")
    print("  partition looks like Apple's:", bool(re.match(r"https://p[0-9]{1,4}-ckdatabasews\.icloud\.com(:443)?/?$", part)))
    print("  zoneID fields:", list((r0.get("zoneID") or {}).keys()))
    if "rootRecord" in r0:
        rr = r0["rootRecord"] or {}
        print("  rootRecord type:", rr.get("recordType"), "| fields:", list((rr.get("fields") or {}).keys())[:25])
    if acc.get("token") and r0.get("zoneID") and good is None:
        good = (r0, acc)

if not good:
    print("\nNo variant returned an access token and zone. See the results above.")
    sys.exit(0)

r0, acc = good
print(f"::add-mask::{acc['token']}")
zone = {k: r0["zoneID"][k] for k in ("zoneName", "ownerRecordName", "zoneType") if r0["zoneID"].get(k)}
qurl = (acc["databasePartition"].rstrip("/").replace(":443", "") + "/database/1/com.apple.photos.cloud/production/shared/records/query"
        f"?remapEnums=true&getCurrentSyncToken=true&sharing_url_key={key}&publicAccessAuthToken={urllib.parse.quote(acc['token'])}")
qbody = {"query": {"recordType": "CPLAssetAndMasterByAssetDateWithoutHiddenOrDeleted",
                   "filterBy": [{"fieldName": "direction", "comparator": "EQUALS", "fieldValue": {"value": "ASCENDING", "type": "STRING"}}]},
         "zoneID": zone, "resultsLimit": 100}
status, text = post(qurl, qbody)
print(f"\n== list photos: HTTP {status}")
try:
    data = json.loads(text)
except ValueError:
    print("  (not JSON)")
    sys.exit(0)
recs = data.get("records") or []
types = {}
for r in recs:
    types[r.get("recordType")] = types.get(r.get("recordType"), 0) + 1
print("  record types:", types, "| more pages:", bool(data.get("continuationMarker")))
for r in recs:
    if r.get("serverErrorCode"):
        print("  record error:", r.get("serverErrorCode"))
        break
for t in ("CPLMaster", "CPLAsset"):
    sample = next((r for r in recs if r.get("recordType") == t), None)
    if sample:
        f = sample.get("fields") or {}
        res = sorted(k for k in f if k.startswith("res") and k.endswith("Res"))
        print(f"  {t} resource fields:", res)
        print(f"  {t} other fields:", sorted(k for k in f if not k.startswith("res"))[:30])
        for k in res:
            v = (f[k] or {}).get("value") or {}
            ft = ((f.get(k[:-3] + "FileType") or {}).get("value"))
            host = urllib.parse.urlparse(v.get("downloadURL", "")).hostname if v.get("downloadURL") else None
            print(f"    {k}: fileType={ft} downloadURL host={host}")
