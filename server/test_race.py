"""A race uses directional crossings, never client-reported lap counts or times."""
import asyncio
import math
from pathlib import Path
import time
from server.app import COURSE, COURSES, RACE, crosses_gate, race_gate, viaduct
from server.test_server import MultiplayerTests


class RaceTests(MultiplayerTests):
    def test_original_cup_stair_gates(self):
        for course in (c for c in COURSES.values() if 'source' in c):
            gate = course['stairLeg']
            x,z,dx,dz,height,width = race_gate(course,gate)
            def cross(y,offset):
                points = [dict(X=x+d*dx+offset*dz,Y=y,Z=z+d*dz-offset*dx) for d in (-64,64)]
                return crosses_gate(*points,gate,course)
            self.assertTrue(cross(height+96,width-1))
            self.assertFalse(cross(height+96,width+1))
            self.assertFalse(cross(96,0))

    async def test_gates_and_lobby_return(self):
        ws = await self.connect()
        code = (await self.rpc(ws, 'createGame', RACE, 3, 2))['result']
        await self.rpc(ws, 'join', code, 0, 'Pilot')
        for invalid in [2,7,True]:
            self.assertIn('error',await self.rpc(ws,'configureRoom',RACE,3,False,invalid))
        self.assertNotIn('error',await self.rpc(ws,'configureRoom',RACE,3,False,6))
        await self.rpc(ws, 'beginRoom')
        await self.rpc(ws, 'spawnMe')
        room = self.server.app['service'].rooms[code]
        racer = room['players'][0]
        progress = room['raceProgress'][racer.id]
        points = COURSE['corners']

        async def cross(index, reverse=False, offset=0):
            x,z = points[index % len(points)]
            u,v = points[(index+1) % len(points)]
            length = math.hypot(u-x,v-z)
            dx,dz = (u-x)/length,(v-z)/length
            for d in ([64,-64] if reverse else [-64,64]):
                pos = dict(X=(x+u)/2+d*dx+offset*dz,Y=96,Z=(z+v)/2+d*dz-offset*dx)
                await self.rpc(ws,'setCraftState',racer.state | {'Position':pos})

        await cross(1)
        await cross(0, reverse=True)
        await cross(0, offset=2000)
        self.assertEqual(progress['gate'],0)
        for i in range(6*len(points)+1):
            await asyncio.sleep(.05)  # Two state updates per gate, within the WebSocket rate limit.
            await cross(i)
            self.assertEqual(progress['gate'],i+1)
        self.assertEqual(room['phase'],'waiting')
        self.assertGreater(progress['time'],0)

    async def test_shared_race_gates_and_lobby_scope(self):
        host, guest = await self.connect(), await self.connect()
        raw = (Path(__file__).resolve().parents[1] / 'modifications/maps/Depot-Loop.hovermap.json').read_text()
        code = (await self.rpc(host, 'createGame', 44, 3, 2))['result']
        await self.rpc(host, 'join', code, 0, 'Host')
        await self.rpc(guest, 'join', code, 0, 'Guest')
        args = (raw, 57, True, 3, True)
        self.assertIn('error', await self.rpc(guest, 'shareMap', *args))
        self.assertTrue((await self.rpc(host, 'shareMap', *args))['result'])
        room = self.server.app['service'].rooms[code]
        self.assertEqual((await self.rpc(guest, 'getMap', room['shared']['hash']))['result'], raw)
        await self.rpc(guest,'leave')
        self.assertIn('error',await self.rpc(guest,'getMap',room['shared']['hash']))
        await self.rpc(host,'beginRoom')
        await self.rpc(host,'spawnMe')
        pilot = room['players'][0]
        course = room['shared']['course']
        for gate in range(3*len(course['corners'])+1):
            x,z,dx,dz,y,_ = race_gate(course,gate)
            for d in (-64,64):
                pos = dict(X=x+dx*d,Y=y+96,Z=z+dz*d)
                await self.rpc(host,'setCraftState',pilot.state | {'Position':pos})
        self.assertEqual(room['phase'],'waiting')
        self.assertEqual(room['report']['rows'][0]['rank'],1)
        self.assertEqual(room['maze'],57)

    async def test_viaduct_grid_and_checkpoint_recovery(self):
        host, guest = await self.connect(), await self.connect()
        code = (await self.rpc(host, 'createGame', viaduct['id'], 3, 2))['result']
        for ws, name in [(host, 'One'), (guest, 'Two')]:
            await self.rpc(ws, 'join', code, 0, name)
        await self.rpc(host, 'beginRoom')
        await self.rpc(host, 'spawnMe')
        await self.rpc(guest, 'spawnMe')
        room = self.server.app['service'].rooms[code]
        racer = room['players'][0]
        progress = room['raceProgress'][racer.id]

        async def cross(index):
            x,z,dx,dz,height,_ = race_gate(viaduct, index)
            for d in (-64,64):
                pos = dict(X=x+dx*d,Y=height+96,Z=z+dz*d)
                await self.rpc(host, 'setCraftState', racer.state | {'Position':pos})

        room['raceStart'] = time.monotonic()+3
        await cross(0)
        self.assertEqual(progress['gate'], 0)
        self.assertIsNone((await self.rpc(host,'resetCheckpoint'))['result'])
        start = room['raceStart'] = time.monotonic()-5
        for i in range(7):
            await cross(i)
        self.assertEqual(progress['gate'],7)
        self.assertEqual(progress['start'], start)
        target = (await self.rpc(host,'resetCheckpoint'))['result']
        self.assertEqual(target['position']['Y'],608)
        await cross(7)
        self.assertEqual(progress['gate'],7)
        await self.rpc(host,'setCraftState',racer.state | {'Position':target['position']})
        await cross(7)
        self.assertEqual(progress['gate'],8)
        self.assertGreaterEqual(progress['splits'][-1],5)

    async def test_free_for_all_battle_authority_and_next_round(self):
        host, guest = await self.connect(), await self.connect()
        code = (await self.rpc(host, 'createGame', 44, 3, 2))['result']
        for ws, name in [(host, 'One'), (guest, 'Two')]:
            await self.rpc(ws, 'join', code, 0, name)
        await self.rpc(guest, 'chooseTeam', 'RED')
        await self.rpc(host, 'configureRoom', 51, 3, False)
        self.assertIn('error', await self.rpc(guest, 'voteMap', RACE))
        await self.rpc(host, 'beginRoom')
        await self.rpc(host, 'spawnMe')
        await self.rpc(guest, 'spawnMe')
        room = self.server.app['service'].rooms[code]
        one, two = room['players']
        self.assertEqual(one.team, two.team)
        pilot = dict(health=100, kind=None, utility=None, ammo=0, shield=0, jumps=0,
                     speed=1, speedTime=0, pickups=0, hits=0, blocks=0)
        frame = dict(kinds=[], shots=[], walls=[], pilots={one.id:pilot, two.id:dict(pilot)})
        self.assertIn('error', await self.rpc(guest, 'arcadeFrame', frame))
        self.assertTrue((await self.rpc(host, 'arcadeFrame', frame))['result'])
        self.assertFalse((await self.rpc(host, 'battleWinner', two.id))['result'])
        frame['pilots'][one.id]['health'] = 0
        await self.rpc(host, 'arcadeFrame', frame)
        self.assertTrue((await self.rpc(host, 'battleWinner', two.id))['result'])
        self.assertEqual(room['scores'][two.id]['wins'], 1)
        self.assertEqual(room['phase'], 'waiting')
        self.assertEqual(room['teamWins'], {'RED':0, 'BLUE':0})
        await self.rpc(host, 'configureRoom', RACE, 3, True, 4, True)
        self.assertTrue(room['raceItems'])
        self.assertEqual(room['raceLaps'], 4)

    async def test_damage_race_dnf_and_post_game_vote(self):
        host, guest = await self.connect(), await self.connect()
        code = (await self.rpc(host, 'createGame', RACE, 3, 2, {'modeVoting':True}))['result']
        for ws,name in [(host,'Host'),(guest,'Guest')]:
            await self.rpc(ws,'join',code,0,name)
        room = self.server.app['service'].rooms[code]
        self.assertIn('error',await self.rpc(guest,'configureRoom',RACE,3,False,3,True,True))
        self.assertIn('error',await self.rpc(guest,'voteMode','battle'))
        await self.rpc(host,'configureRoom',RACE,3,False,3,True,True)
        for ws in [host,guest]: await self.rpc(ws,'setReady',True)
        await self.rpc(host,'beginRoom')
        for ws in [host,guest]: await self.rpc(ws,'spawnMe')
        one,two=room['players']
        room['raceProgress'][one.id]['time']=24.7
        pilot=dict(health=100,kind=None,utility=None,ammo=0,shield=0,jumps=0,speed=1,speedTime=0,pickups=0,hits=0,blocks=0)
        frame=dict(kinds=[],shots=[],walls=[],pilots={one.id:pilot,two.id:dict(pilot,health=0)})
        self.assertTrue((await self.rpc(host,'arcadeFrame',frame))['result'])
        self.assertEqual(room['phase'],'waiting')
        self.assertEqual(room['report']['rows'],[dict(name='Host',rank=1,time=24.7),dict(name='Guest',rank=2,time=None,dnf=True)])
        await self.rpc(guest,'voteMode','battle')
        self.assertEqual(room['maze'],RACE)
        await self.rpc(host,'voteMode','battle')
        self.assertEqual(room['maze'],51)
        self.assertFalse(any(p.lobby_ready for p in room['players']))
        self.assertIn('error',await self.rpc(guest,'voteMode','race'))
