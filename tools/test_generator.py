import unittest, tempfile, subprocess, sys
from validate import *
class Tests(unittest.TestCase):
    def test_solver(self):
        n=geometry(2,2)[2]
        solve=solver([0]*4,n,time.monotonic()+2)
        self.assertEqual(solve([1,2,3,0])[0],[[1,2,3,4]])
        self.assertEqual(len(solve([0]*4)[0]),2)
        self.assertFalse(solve([1,1,0,0])[0])
        with self.assertRaises(TimeoutError):solver([0]*4,n,0)([1,2,3,4])
    def test_cli(self):
        with tempfile.TemporaryDirectory() as d:
            def run(target,seed,attempts=2000):
                return subprocess.run([sys.executable,'tools/generate.py','--count-per-level','2','--output',d+'/'+target,'--seed',str(seed),'--max-attempts',str(attempts)],capture_output=True).returncode
            def output(target):return (Path(d)/target/'library.json').read_bytes()
            for a,s in zip('abc',[7,7,9]):self.assertEqual(run(a,s),0)
            self.assertEqual(output('a'),output('b'))
            self.assertNotEqual(output('a'),output('c'))
            self.assertNotEqual(run('x',7,0),0)
            path=Path(d)/'a/library.json'
            path.write_text('broken')
            self.assertNotEqual(run('a',7),0)
            self.assertEqual(path.read_text(),'broken')
    def test_bad(self):
        for key,val in [('regions',[1]*25),('id','<script>'),('solution',[0]*25),('schemaVersion',0),('givens',[]),('difficulty','expert')]:
            data=json.loads(Path('public/puzzles/library.json').read_text())
            data['puzzles'][0][key]=val
            data['libraryVersion']=hashlib.sha256(json.dumps(data['puzzles'],sort_keys=True).encode()).hexdigest()[:12]
            with self.assertRaises(ValueError):validate(data)
