"""Local harness. No network or transaction claims."""
import json
import sys
import unittest
from types import SimpleNamespace as NS, ModuleType

sdk = ModuleType("genlayer")
sdk.u32 = int
sdk.Address = str
sdk.TreeMap = dict


class Return:
    def __init__(self, value):
        self.calldata = value


def consensus(propose, validate):
    value = propose()
    if not validate(Return(value)):
        raise ValueError("DISAGREE")
    return value


sdk.gl = gl = NS(Contract=object, public=NS(write=lambda f:f, view=lambda f:f),
                 message=NS(sender_address="owner"),
                 nondet=NS(web=NS()), vm=NS(UserError=ValueError, Return=Return,
                                             run_nondet_unsafe=consensus))
sys.modules["genlayer"] = sdk
import contract as c


class Claims(unittest.TestCase):
    def setUp(self):
        gl.message.sender_address = "owner"
        self.book = c.Linerclaim()
        self.book.deliver(1, "client", "123", " First  Take\nExit!", 75)
        self.key = "owner/1"
        header = dict(wrapperType="collection", collectionType="Album", country="USA",
                      collectionId=123, trackCount=2, collectionName="EP", artistName="Band")
        self.rows = [header] + [dict(discNumber=1, trackNumber=i, kind="song",
                        country="USA", collectionId=123, trackName=t, trackId=i)
                        for i, t in enumerate(["first take", "Exit!"], 1)]
        gl.nondet.web.get = lambda url: self.response()

    def response(self):
        return NS(status=200, body=json.dumps(dict(resultCount=3, results=self.rows)))

    def dispute(self):
        gl.message.sender_address = "client"
        self.book.challenge(self.key, 1)

    def test_boundaries(self):
        with self.assertRaisesRegex(ValueError, "CLIENT_ONLY"):
            self.book.challenge(self.key, 1)
        with self.assertRaisesRegex(ValueError, "EXISTS"):
            self.book.deliver(1, "client", "456", "A\nB", 1)
        self.dispute()
        with self.assertRaisesRegex(ValueError, "NOT_DELIVERED"):
            self.dispute()
        self.book.resolve(self.key)
        self.assertEqual(self.book._case(self.key)["state"], "UPHELD")
        with self.assertRaisesRegex(ValueError, "NOT_DISPUTED"):
            self.book.resolve(self.key)

    def test_unflagged_defect(self):
        self.dispute()
        self.rows[2]["trackName"] = "Exit"
        self.book.resolve(self.key)
        record = self.book._case(self.key)
        self.assertEqual(record["defects"], [2])
        self.assertEqual(record["payable"], 75)

    def test_fail_closed(self):
        self.dispute()
        old = self.book.inspect_record(self.key)
        for attr in [dict(trackId=1), dict(trackNumber=1), dict(country="GBR"),
                     dict(trackName=" "), dict(collectionId=456)]:
            original = self.rows[2]
            self.rows[2] = dict(original, **attr)
            with self.assertRaisesRegex(ValueError, "INCOMPLETE"):
                self.book.resolve(self.key)
            self.rows[2] = original
        for responses, error in [([NS(status=503)]*2, "INCOMPLETE"),
                                 ([self.response(), NS(status=503)], "DISAGREE")]:
            gl.nondet.web.get = lambda url: responses.pop()
            with self.assertRaisesRegex(ValueError, error):
                self.book.resolve(self.key)
            self.assertEqual(old, self.book.inspect_record(self.key))
