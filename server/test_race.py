"""A race uses directional crossings, never client-reported lap counts or times."""
import asyncio
import math
import time
from server.app import COURSE, RACE, race_gate, viaduct
from server.test_server import MultiplayerTests


class RaceTests(MultiplayerTests):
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
