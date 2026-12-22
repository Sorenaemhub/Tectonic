"""Cross-check every solution without using the generator's propagation code."""
import json
import unittest
from pathlib import Path


def alternatives(puzzle):
    width = puzzle['cols']
    regions = puzzle['regions']
    board = puzzle['givens'][:]
    cells = range(len(board))
    peers = []
    domain = []
    for i, area in enumerate(regions):
        row, col = divmod(i, width)
        peers.append([j for j in cells if i != j and (
            regions[j] == area or
            (abs(row - j // width) <= 1 and abs(col - j % width) <= 1)
        )])
        domain.append(set(range(1, regions.count(area) + 1)))

    def search():
        empty = [i for i in cells if board[i] == 0]
        if not empty:
            yield board[:]
            return
        best = 6
        for i in empty:
            allowed = domain[i].difference(board[j] for j in peers[i])
            if not allowed:
                return
            if len(allowed) < best:
                best = len(allowed)
                cell, values = i, allowed
                if best == 1:
                    break
        for value in values:
            board[cell] = value
            yield from search()
        board[cell] = 0

    return search()


class IndependentTest(unittest.TestCase):
    def test_library(self):
        for p in json.loads(Path('public/puzzles/library.json').read_text())['puzzles']:
            answers = alternatives(p)
            self.assertEqual(next(answers, None), p['solution'], p['id'])
            self.assertIsNone(next(answers, None), p['id'])
