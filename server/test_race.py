"""A race uses directional crossings, never client-reported lap counts or times."""
import math
from server.app import COURSE, RACE
from server.test_server import MultiplayerTests


class RaceTests(MultiplayerTests):
    async def test_gates_and_lobby_return(self):
        ws = await self.connect()
        code = (await self.rpc(ws, 'createGame', RACE, 3, 2))['result']
        await self.rpc(ws, 'join', code, 0, 'Pilot')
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
        for i in range(COURSE['laps']*len(points)+1):
            await cross(i)
            self.assertEqual(progress['gate'],i+1)
        self.assertEqual(room['phase'],'waiting')
        self.assertGreater(progress['time'],0)
