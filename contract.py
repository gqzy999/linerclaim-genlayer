# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }
from genlayer import *
import json



def require(condition, error):
    if not condition:
        raise gl.vm.UserError(error)


def encode(value):
    return json.dumps(value, separators=(",", ":"), sort_keys=True)


def actor():
    return str(gl.message.sender_address).lower()


def normalized(title):
    return " ".join(title.casefold().split())


def reference(payload, album, size):
    rows = payload["results"]
    if payload["resultCount"] != len(rows):
        return ""
    header = rows[0]
    if (header["wrapperType"] != "collection" or header["collectionType"] != "Album"
            or header["country"] != "USA" or header["collectionId"] != album
            or header["trackCount"] < size):
        return ""
    tracks = []
    for i in range(1, size+1):
        hits = [r for r in rows[1:] if r.get("discNumber") == 1 and r.get("trackNumber") == i]
        if len(hits) != 1:
            return ""
        row = hits[0]
        if (row["kind"] != "song" or row["country"] != "USA" or row["collectionId"] != album
                or not isinstance(row["trackName"], str) or not normalized(row["trackName"])
                or type(row["trackId"]) is not int or row["trackId"] <= 0):
            return ""
        tracks.append(dict(id=row["trackId"], name=row["trackName"]))
    if len({t["id"] for t in tracks}) != size:
        return ""
    return encode(dict(title=header["collectionName"], artist=header["artistName"], tracks=tracks))


def judge(case, truth):
    mistakes = [i+1 for i, name in enumerate(case["titles"])
                if normalized(name) != normalized(truth["tracks"][i]["name"])]
    rebate = len(mistakes)*case["rate"]
    case.update(reference=truth, defects=mistakes, credit=rebate,
                payable=case["gross"]-rebate, state="CREDIT" if mistakes else "UPHELD")


class Linerclaim(gl.Contract):
    cases: TreeMap[str, str]
    index: TreeMap[str, str]

    def __init__(self):
        self.cases = TreeMap[str, str]()
        self.index = TreeMap[str, str]()

    def _case(self, key):
        require(key in self.cases, "UNKNOWN")
        return json.loads(self.cases[key])

    @gl.public.write
    def deliver(self, number: u32, client: Address, album: str, lines: str, rate: u32) -> None:
        supplier = actor()
        key = supplier + "/" + str(number)
        buyer = str(client).lower()
        require(key not in self.cases, "EXISTS")
        require(buyer != supplier and buyer != "0x"+"0"*40, "OTHER_CLIENT")
        require(1 <= len(album) <= 12 and album.isascii() and album.isdigit() and album[0] != "0", "BAD_ID")
        titles = lines.split("\n")
        require(2 <= len(titles) <= 8 and all(1 <= len(t.strip()) <= 140 and t.isprintable()
                                             for t in titles), "BAD_TRACKS")
        require(1 <= rate <= 100000, "BAD_RATE")
        self.cases[key] = encode(dict(key=key, owner=supplier, client=buyer, album=album, titles=titles,
                                      rate=rate, gross=len(titles)*rate, state="DELIVERED"))
        self.index[str(len(self.index))] = key

    @gl.public.write
    def challenge(self, key: str, position: u32) -> None:
        case = self._case(key)
        require(actor() == case["client"], "CLIENT_ONLY")
        require(case["state"] == "DELIVERED", "NOT_DELIVERED")
        require(1 <= position <= len(case["titles"]), "BAD_POSITION")
        case.update(state="DISPUTED", position=position)
        self.cases[key] = encode(case)

    @gl.public.write
    def resolve(self, key: str) -> None:
        case = self._case(key)
        require(case["state"] == "DISPUTED", "NOT_DISPUTED")
        url = "https://itunes.apple.com/lookup?id=" + case["album"] + "&entity=song&country=us"
        album, size = int(case["album"]), len(case["titles"])

        def lookup():
            try:
                response = gl.nondet.web.get(url)
                if response.status != 200:
                    return ""
                return reference(json.loads(response.body), album, size)
            except Exception:
                return ""

        def validate(leader):
            return isinstance(leader, gl.vm.Return) and leader.calldata == lookup()

        data = gl.vm.run_nondet_unsafe(lookup, validate)
        require(bool(data), "INCOMPLETE_REFERENCE")
        judge(case, json.loads(data))
        case.update(resolver=actor(), source=url)
        self.cases[key] = encode(case)

    @gl.public.view
    def inspect_record(self, key: str) -> str:
        return self.cases.get(key, "")

    @gl.public.view
    def recent(self, skip: u32) -> str:
        end = max(0,len(self.index)-skip)
        return encode([self._case(self.index[str(i)]) for i in range(end-1,max(-1,end-9),-1)])
