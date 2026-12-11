"""Hover replacement multiplayer service. Protocol v4, no Microsoft services.

Movement remains client-simulated. Rooms, teams, flags and item ownership are
server-managed; this is intended for casual play, not authoritative anti-cheat.
"""
import asyncio
from contextlib import suppress
import hashlib
import json
import math
import os
from pathlib import Path
import secrets
import string
import time

from aiohttp import web, WSMsgType

MAPS = json.loads(Path(__file__).with_name('maps.json').read_text())
course_path = Path(__file__).with_name('race-course.json')
if not course_path.exists():
    course_path = Path(__file__).resolve().parents[1] / 'modifications/race-course.json'
COURSE = json.loads(course_path.read_text())
RACE = COURSE['id']
viaduct = json.loads(course_path.with_name('race-viaduct.json').read_text())
COURSES = {course['id']: course for course in (COURSE, viaduct, json.loads(course_path.with_name('race-tidal.json').read_text()))}
COURSES.update({course['id']: course for course in json.loads(course_path.with_name('race-originals.json').read_text())})
for course in COURSES.values():
    MAPS[str(course['id'])] = dict(Spawns=course.get('Spawns', COURSE['Spawns']), Flags=[], Pods=[])


BATTLE_MAPS = {51: 51, 52: 44, 53: 46, 54: 47, 55: 48, 59: 59, 61: 61}
for arena, source in BATTLE_MAPS.items():
    MAPS[str(arena)] = MAPS[str(source)]


def discipline(maze):
    if maze in CUSTOM_MODES: return CUSTOM_MODES[maze]
    if maze in BATTLE_MAPS: return 'battle'
    return 'race' if maze in COURSES else 'flags'


CUSTOM_MODES = {56: 'flags', 57: 'race', 58: 'battle'}


def available(room):
    return (*MAPS, str(room['shared']['id'])) if room.get('shared') else MAPS.keys()


def arena(room):
    if room['maze'] in CUSTOM_MODES:
        return room['shared']['arena']
    return MAPS[str(room['maze'])]


def course_for(room):
    if room['maze'] == 57:
        return room['shared']['course']
    return COURSES[room['maze']]


def record_level(room, ordered):
    """Snapshot identities and points before rotation or changes to the roster."""
    level = dict(maze=room['maze'], retro=room['retro'], pilots=[
        dict(id=p.id, name=p.name, profile=p.profile, team=p.team, points=points)
        for p, points in ordered])
    if room['maze'] in CUSTOM_MODES:
        level['name'] = room['shared']['name']
    room.setdefault('levels', []).append(level)
    room['report']['level'] = level


def shared_map(raw, ident):
    if type(raw) is not str or len(raw.encode()) > 16*1024*1024 or ident not in CUSTOM_MODES:
        raise ValueError('Invalid map package')
    obj = json.loads(raw)
    if not isinstance(obj, dict) or obj.get('format') != 'hover-map' or obj.get('version') != 1:
        raise ValueError('Unknown map format')
    if not isinstance(obj.get('name'), str) or not 1 <= len(obj['name']) <= 60:
        raise ValueError('Invalid map name')
    maze = obj['maze']
    data = {}
    for key, low, high in [('Spawns',7,32),('Flags',12,48),('Pods',0,128)]:
        rows = maze[key]
        if not isinstance(rows,list) or not low <= len(rows) <= high:
            raise ValueError('Invalid map locations')
        data[key] = [vector(row,50000) for row in rows]
        if key != 'Pods':
            for point, row in zip(data[key],rows):
                if row['Team'] not in ('RED','BLUE'): raise ValueError('Invalid team')
                point['Team'] = row['Team']
    if any(sum(p['Team']==team for p in data[key])<count for key,team,count in
           [('Spawns','RED',1),('Spawns','BLUE',6),('Flags','RED',6),('Flags','BLUE',6)]):
        raise ValueError('Missing team locations')
    course = None
    if ident == 57:
        route = obj.get('route',[])
        if not isinstance(route,list) or not 3 <= len(route) <= 128: raise ValueError('Missing race route')
        points = [vector(p,50000) for p in route]
        course = dict(corners=[[p['X'],p['Z']] for p in points],heights=[p['Y'] for p in points],
                      widths=[number(p.get('width',768),4096) for p in route])
        for i,p in enumerate(points):
            q = points[(i+1)%len(points)]
            if math.hypot(q['X']-p['X'],q['Z']-p['Z'])<256 or course['widths'][i]<128:
                raise ValueError('Invalid race gate')
        x,z,dx,dz,y,_ = race_gate(course,0)
        length = math.dist(course['corners'][0],course['corners'][1])
        data['Spawns'] = []
        data['Pods'] = []
        for i in range(8):
            lane, back = (160 if i%2 else -160), min(length*.42,240+i//2*310)
            data['Spawns'].append(dict(X=x-dx*back+dz*lane,Y=y+96,Z=z-dz*back-dx*lane,Team='BLUE' if i else 'RED'))
    return dict(raw=raw, id=ident, name=obj['name'], hash=hashlib.sha256(raw.encode()).hexdigest(), arena=data, course=course)


def race_gate(course, index):
    points = course['corners']
    i, j = index % len(points), (index + 1) % len(points)
    x, z = points[i]
    u, v = points[j]
    length = math.hypot(u-x, v-z)
    heights, widths = course.get('heights'), course.get('widths')
    return ((x+u)/2, (z+v)/2, (u-x)/length, (v-z)/length,
            256 if course.get('stairLeg')==i else (heights[i]+heights[j])/2 if heights else 0,
            (widths[i]+widths[j])/2 if widths else course['halfWidth'])


def crosses_gate(previous, current, index, course=COURSE):
    cx, cz, dx, dz, height, width = race_gate(course, index)
    def along(p):
        return (p['X']-cx)*dx + (p['Z']-cz)*dz
    a, b = along(previous), along(current)
    if not a < 0 <= b or distance(previous, current) > 1600:
        return False
    t = -a/(b-a)
    lateral = (previous['X'] + t*(current['X']-previous['X'])-cx)*dz - (previous['Z'] + t*(current['Z']-previous['Z'])-cz)*dx
    return abs(lateral) <= width and height-40 <= previous['Y'] + t*(current['Y']-previous['Y']) <= height+640


VERSION = '0.18.8'
try:
    from .crafts import validate as validate_craft, POLICY as CRAFT_POLICY
except ImportError:
    from crafts import validate as validate_craft, POLICY as CRAFT_POLICY


def number(value, limit=100000):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or abs(value) > limit:
        raise ValueError('Invalid number')
    return value


def vector(value, limit=100000):
    if not isinstance(value, dict):
        raise ValueError('Invalid vector')
    return {k: number(value[k], limit) for k in ('X', 'Y', 'Z')}


def distance(a, b):
    return math.sqrt(sum((a[k] - b[k]) ** 2 for k in ('X', 'Y', 'Z')))


def select_flags(locations, count):
    """Share elevated locations fairly; preserve unique positions and team counts."""
    unique = {(p['X'], p['Y'], p['Z']): p for p in locations}
    high = [p for p in unique.values() if p['Y'] > 32]
    low = [p for p in unique.values() if p['Y'] <= 32]
    rng = secrets.SystemRandom()
    rng.shuffle(high)
    rng.shuffle(low)
    result, counts = [], {'RED': 0, 'BLUE': 0}
    team = rng.choice(('RED', 'BLUE'))
    elevated, rest = high[:2 * (count - 1)], high[2 * (count - 1):]
    for point in elevated:
        result.append(dict(point, Team=team))
        counts[team] += 1
        team = 'BLUE' if team == 'RED' else 'RED'
    remaining = low + rest
    rng.shuffle(remaining)
    for point in remaining:
        if counts[team] >= count:
            team = 'BLUE' if team == 'RED' else 'RED'
        if counts[team] >= count:
            break
        result.append(dict(point, Team=team))
        counts[team] += 1
        team = 'BLUE' if team == 'RED' else 'RED'
    return result

class Client:
    def __init__(self, ws):
        self.bot = False
        self.supports_retail_handling = False
        self.ws = ws
        self.id = secrets.token_hex(8)
        self.room = None
        self.ready = False
        self.lobby_ready = False
        self.resume_token = secrets.token_urlsafe(32)
        self.disconnected_at = None
        self.chat_at = 0
        self.state = None
        self.tokens = 100.0
        self.last = time.monotonic()

    async def send(self, data):
        if not self.ws.closed:
            try:
                payload = data.get('result')
                timeout = 90 if isinstance(payload,str) and len(payload)>16384 else 2
                await asyncio.wait_for(self.ws.send_json(data), timeout)
            except (TimeoutError, ConnectionError, RuntimeError):
                await self.ws.close()


class Bot(Client):
    """A lobby participant simulated by its host using the normal browser physics."""
    def __init__(self, room, team, index):
        super().__init__(None)
        self.bot = True
        self.id = 'bot_' + self.id
        self.room, self.team = room, team
        self.name = f'Bot {team[0]}{index}'
        self.profile = 0
        self.lobby_ready = True

    async def send(self, data):
        if self.room and data.get('event') in ('awardPod', 'onHit', 'hitByBullet', 'bulletDestroyed'):
            owner = next((p for p in self.room['players'] if p.id == self.room['host'] and not p.bot), None)
            if owner:
                await owner.send({'event': 'botEvent', 'args': [self.id, data['event'], data['args']]})


class Service:
    def __init__(self):
        self.rooms = {}
        self.clients = set()
        self.sessions = {}
        self.tasks = set()
        self.countdown_seconds = 3
        self.reconnect_seconds = 30
        self.max_rooms = int(os.getenv('MAX_ROOMS', '32'))
        self.max_clients = int(os.getenv('MAX_CLIENTS', '256'))

    async def broadcast(self, room, event, *args, exclude=None):
        await asyncio.gather(*(c.send({'event': event, 'args': args}) for c in list(room['players']) if c is not exclude))

    def info(self, room):
        return {'code': room['code'], 'maze': room['maze'], 'capacity': room['capacity'],
                'host': room['host'], 'phase': room['phase'], 'round': room['round'],
                'name': room['name'], 'public': room['public'], 'rotation': room.get('rotation', []), 'votes': room.get('votes', {}),
                'customMapVersion': 1, 'sharedMap': ({k:room['shared'][k] for k in ('hash','id','name')} if room.get('shared') else None),
                'crafts': [{k: m[k] for k in ('hash', 'id', 'name')} for m in room['crafts'].values()],
                'flagCount': room['flagCount'], 'arcadeVersion':7, 'retailHandling':room.get('retailHandling',False), 'raceDamage':room.get('raceDamage',False), 'modeVoting':room.get('modeVoting',False), 'modeVotes':room.get('modeVotes',{}), 'modeDecided':room.get('modeDecided',False), 'report':room.get('report'), 'raceItems':room.get('raceItems',False), 'raceLaps':room['raceLaps'], 'retro': room['retro'], 'lastResult': room['lastResult'],
                'aiDifficulty': room.get('aiDifficulty', 'normal'),
                'players': [{'bot': c.bot, 'id': c.id, 'name': c.name, 'team': c.team, 'ready': c.ready, 'lobbyReady': c.lobby_ready, 'connected': c.disconnected_at is None, 'profile': c.profile} for c in room['players']]}

    async def leave(self, client):
        self.sessions.pop(client.resume_token, None)
        room, client.room = client.room, None
        client.ready = False
        client.state = None
        if room is None:
            return
        room['players'].remove(client)
        room.get('votes', {}).pop(client.id, None)
        room.get('modeVotes', {}).pop(client.id, None)
        if not any(not p.bot for p in room['players']):
            self.rooms.pop(room['code'], None)
            return
        if room['host'] == client.id:
            room['host'] = next(p.id for p in room['players'] if not p.bot)
        if room['phase'] in ('countdown', 'loading', 'playing'):
            # Explicitly end interrupted rounds rather than leave a frozen lobby
            # or grant a win merely because a network connection disappeared.
            room['phase'] = 'waiting'
            room['lastResult'] = 'aborted'
            for player in room['players']: player.lobby_ready = player.bot
            await self.broadcast(room, 'roundAborted', self.info(room))
        await self.broadcast(room, 'lobby', self.info(room))

    def playing(self, client):
        if not client.room or client.room['phase'] != 'playing' or not client.ready:
            raise ValueError('Round is not running')
        return client.room

    async def finish_race(self, room):
        progress = room['raceProgress']
        if room['phase'] != 'playing' or any(p['time'] is None and not p.get('dnf') for p in progress.values()):
            return
        room['phase'] = 'waiting'
        room['lastResult'] = 'race'
        def order(p):
            row = progress[p.id]
            return (bool(row.get('dnf')), row['time'] if row['time'] is not None else -row.get('dnf', 0))
        ordered = sorted(room['players'], key=order)
        def points(p, i):
            return 0 if progress[p.id].get('dnf') else len(ordered)-i
        standings = [(p.name, progress[p.id]['time']) for p in ordered]
        if progress[ordered[0].id]['time'] is not None:
            room['scores'][ordered[0].id]['wins'] += 1
        rows = [dict(rank=i+1,name=p.name,time=progress[p.id]['time']) for i,p in enumerate(ordered)]
        for row in rows:
            if row['time'] is None: row['dnf'] = True
        room['report'] = dict(mode='race', rows=rows)
        record_level(room, [(p,points(p,i)) for i,p in enumerate(ordered)])
        rotation = room['rotation']
        if rotation:
            series = room.setdefault('series', {'leg':0, 'scores':{}})
            series['leg'] += 1
            for i,pilot in enumerate(ordered):
                entry = series['scores'].setdefault(pilot.id, dict(name=pilot.name, points=0))
                entry['points'] += points(pilot, i)
            results = sorted(series['scores'].values(), key=lambda row:-row['points'])
            room['report']['series'] = dict(leg=series['leg'], total=len(rotation),
                rows=[dict(row,rank=1+sum(other['points']>row['points'] for other in results)) for row in results])
            room['maze'] = rotation[series['leg'] % len(rotation)]
            if series['leg'] == len(rotation): room.pop('series')
        for player in room['players']:
            player.lobby_ready = player.bot
        await self.broadcast(room, 'roundEnded', self.info(room), standings)

    async def call(self, c, method, args):
        if method in ('shareMap','getMap'):
            room = c.room
            if not room: raise ValueError('Join a lobby first')
            if method == 'getMap':
                if args[0] != (room.get('shared') or {}).get('hash'): raise ValueError('Unknown map')
                return room['shared']['raw']
            if room['phase'] != 'waiting' or room['host'] != c.id: raise ValueError('Only the waiting host may share maps')
            raw, ident, retro, count, items = args[:5]
            damage = args[5] if len(args)==6 else False
            if len(args) not in (5,6) or type(damage) is not bool or damage and (ident!=57 or not items): raise ValueError('Invalid damage option')
            if type(ident) is not int or type(retro) is not bool or type(items) is not bool or type(count) is not int or not 3 <= count <= 6:
                raise ValueError('Invalid map settings')
            shared = shared_map(raw,ident)
            room.update(shared=shared,maze=ident,retro=retro,raceItems=items,raceDamage=damage,rotation=[],votes={})
            room['raceLaps' if ident==57 else 'flagCount']=count
            room.pop('series',None)
            for player in room['players']: player.lobby_ready=player.bot
            await self.broadcast(room,'lobby',self.info(room))
            return True
        if method == 'ping':
            return True
        if method == 'resume':
            old = self.sessions.get(args[0])
            if c.room or not old or old.disconnected_at is None or time.monotonic() - old.disconnected_at > self.reconnect_seconds or not old.room:
                raise ValueError('Session expired')
            room = old.room
            if room.get('retailHandling') and not c.supports_retail_handling:
                raise ValueError('Update Hover to play with Windows 1995 handling')
            for key in ('id', 'name', 'profile', 'team', 'ready', 'lobby_ready', 'state', 'resume_token', 'room'):
                setattr(c, key, getattr(old, key))
            room['players'][room['players'].index(old)] = c
            old.room = None
            if room['phase'] == 'loading': c.ready = False
            self.sessions[c.resume_token] = c
            await self.broadcast(room, 'lobby', self.info(room))
            return {'id': c.id, 'room': self.info(room), 'token': c.resume_token, 'flags': room['flags'], 'pods': room['pods']}
        if method in ('setReady', 'voteMode', 'voteMap', 'rotation', 'kick', 'quickMessage'):
            room = c.room
            if not room: raise ValueError('Join a lobby first')
            if method == 'quickMessage':
                if args[0] not in ('hello', 'ready', 'help', 'defend', 'attack', 'thanks', 'gg'): raise ValueError('Unknown message')
                if time.monotonic() - c.chat_at < 2: raise ValueError('Please wait before sending another message')
                c.chat_at = time.monotonic()
                await self.broadcast(room, 'quickMessage', c.name, args[0])
                return True
            if method == 'kick':
                if room['host'] != c.id: raise ValueError('Only the host may remove players')
                target = next((p for p in room['players'] if p.id == args[0] and p is not c), None)
                if not target: raise ValueError('Unknown player')
                await target.send({'event': 'kicked', 'args': []})
                await self.leave(target)
                if target.ws: await target.ws.close()
                return True
            if room['phase'] != 'waiting': raise ValueError('Wait until the round ends')
            if method == 'setReady':
                if type(args[0]) is not bool: raise ValueError('Invalid ready state')
                c.lobby_ready = args[0]
            elif method == 'voteMode':
                choices = {'race':49, 'battle':51, 'flags':44}
                if (not room.get('modeVoting') or not room.get('report') or room.get('series')
                        or room.get('modeDecided') or len(args)!=1 or args[0] not in choices):
                    raise ValueError('Mode voting is closed')
                votes = room['modeVotes']
                votes[c.id] = args[0]
                humans = [p for p in room['players'] if not p.bot and p.disconnected_at is None]
                if sum(votes.get(p.id)==args[0] for p in humans)*2 > len(humans):
                    room['modeDecided'] = True
                    if discipline(room['maze']) != args[0]:
                        room.update(maze=choices[args[0]], rotation=[], votes={})
                        for p in room['players']: p.lobby_ready = p.bot
            elif method == 'voteMap':
                if str(args[0]) not in available(room) or discipline(args[0]) != discipline(room['maze']): raise ValueError('Select a map for the current game mode')
                room['votes'][c.id] = args[0]
            else:
                if room['host'] != c.id: raise ValueError('Only the host may set the rotation')
                rotation = args[0]
                if not isinstance(rotation, list) or len(rotation) > len(MAPS) or any(type(m) is not int or str(m) not in available(room) for m in rotation) or len(set(rotation)) != len(rotation): raise ValueError('Invalid rotation')
                if any(discipline(m) != discipline(room['maze']) for m in rotation):
                    raise ValueError('Choose a rotation for the current mode')
                room.pop('series', None)
                if rotation and discipline(room['maze']) == 'race':
                    room['maze'] = rotation[0]
                    room['votes'].clear()
                room['rotation'] = rotation
            await self.broadcast(room, 'lobby', self.info(room))
            return True
        if method == 'listRooms':
            return [{'code': r['code'], 'name': r['name'], 'players': len(r['players']), 'capacity': r['capacity'], 'maze': r['maze'], 'retro': r['retro'], 'flagCount': r['flagCount']} for r in self.rooms.values() if r['public'] and r['players'] and r['phase'] == 'waiting' and len(r['players']) < r['capacity']]
        if method == 'createGame':
            maze, flags, team_size = args[:3]
            settings = args[3] if len(args) > 3 else {}
            if not isinstance(settings, dict) or not set(settings) <= {'name', 'public', 'modeVoting'}:
                raise ValueError('Invalid lobby settings')
            name = settings.get('name', 'Hover Lobby')
            public = settings.get('public', False)
            if type(settings.get('modeVoting',False)) is not bool or not isinstance(name, str) or not 1 <= len(name.strip()) <= 40 or not name.isprintable() or type(public) is not bool:
                raise ValueError('Invalid lobby name or visibility')
            if str(maze) not in MAPS or type(team_size) is not int or not 1 <= team_size <= 4 or type(flags) is not int or not 3 <= flags <= 6:
                raise ValueError('Invalid room settings')
            if c.room:
                raise ValueError('Leave the current room first')
            if any(r['owner'] == c.id and not r['players'] for r in self.rooms.values()):
                raise ValueError('Join your existing room first')
            if len(self.rooms) >= self.max_rooms:
                raise ValueError('Server is full')
            code = ''.join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(6))
            while code in self.rooms:
                code = ''.join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(6))
            room = {'code': code, 'maze': maze, 'capacity': team_size * 2, 'host': c.id,
                    'players': [], 'phase': 'waiting', 'created': time.monotonic(), 'flags': [], 'pods': [], 'bullets': {},
                    'name': name.strip(), 'public': public, 'modeVoting':settings.get('modeVoting',False), 'modeVotes':{}, 'crafts': {},
                    'round': 0, 'flagCount': flags, 'raceLaps':3, 'retro': False, 'lastResult': None,
                    'aiDifficulty': 'normal', 'rotation': [], 'votes': {}, 'scores': {}, 'teamWins': {'RED': 0, 'BLUE': 0}}
            # An unjoined reservation is bound to this socket and expires too.
            room['owner'] = c.id
            self.rooms[code] = room
            return code
        if method == 'join':
            code, profile, name = args
            if c.room or not isinstance(code, str) or not isinstance(name, str) or type(profile) is not int or profile not in (0, 1, 2):
                raise ValueError('Invalid player')
            name = ''.join(ch for ch in name.strip() if ch.isprintable())[:24]
            if not name:
                raise ValueError('Enter a player name')
            room = self.rooms.get(code.upper())
            if not room or room['phase'] != 'waiting':
                raise ValueError('Room not found or already started')
            if room.get('retailHandling') and not c.supports_retail_handling:
                raise ValueError('Update Hover to play with Windows 1995 handling')
            if len(self.sessions) >= self.max_clients:
                raise ValueError('Server is full')
            if len(room['players']) >= room['capacity']:
                raise ValueError('Room is full')
            c.name, c.profile = name, profile
            c.team = 'RED' if sum(p.team == 'RED' for p in room['players']) <= sum(p.team == 'BLUE' for p in room['players']) else 'BLUE'
            c.room = room
            room['players'].append(c)
            room['scores'][c.id] = {'id': c.id, 'name': c.name, 'flags': 0, 'wins': 0}
            if len(room['players']) == 1:
                room['host'] = c.id
            await self.broadcast(room, 'lobby', self.info(room))
            self.sessions[c.resume_token] = c
            return {'id': c.id, 'room': self.info(room), 'token': c.resume_token}
        if method in ('shareCraft', 'getCraft', 'selectCraft', 'renameLobby'):
            room = c.room
            if not room:
                raise ValueError('Join a lobby first')
            if method == 'getCraft':
                if args[0] not in room['crafts']: raise ValueError('Unknown craft')
                return room['crafts'][args[0]]['json']
            if room['phase'] != 'waiting': raise ValueError('Wait until the round ends')
            if method == 'selectCraft':
                ident = args[0]
                if type(ident) is not int or ident not in [0,1,2]+[m['id'] for m in room['crafts'].values()]: raise ValueError('Unknown craft')
                c.profile = ident
                c.lobby_ready = False
            else:
                if room['host'] != c.id: raise ValueError('Only the host may share crafts or rename the lobby')
                if method == 'renameLobby':
                    name, public = args
                    if not isinstance(name,str) or not 1<=len(name.strip())<=40 or not name.isprintable() or type(public) is not bool: raise ValueError('Invalid lobby settings')
                    room.update(name=name.strip(), public=public)
                else:
                    model = validate_craft(args[0])
                    if model['hash'] in room['crafts']: return model['hash']
                    if len(room['crafts']) >= CRAFT_POLICY['maxShared'] or sum(m['bytes'] for m in room['crafts'].values())+model['bytes']>CRAFT_POLICY['maxRoomBytes']: raise ValueError('Lobby craft storage limit reached')
                    if any(m['id']==model['id'] for m in room['crafts'].values()): raise ValueError('Craft identifier collision')
                    room['crafts'][model['hash']] = model
            await self.broadcast(room, 'lobby', self.info(room))
            return True
        if method == 'leave':
            await self.leave(c)
            return True
        if method in ('chooseTeam', 'configureRoom', 'configureBots', 'configureHandling', 'closeLobby'):
            room = c.room
            if not room or room['phase'] != 'waiting':
                raise ValueError('Wait until the round has ended')
            if method == 'chooseTeam':
                team = args[0]
                if team not in ('RED', 'BLUE'):
                    raise ValueError('Invalid team')
                if sum(p.team == team and p is not c for p in room['players']) >= 4:
                    raise ValueError('A team can contain at most four players')
                c.team = team
                c.lobby_ready = False
            else:
                if room['host'] != c.id:
                    raise ValueError('Only the host can change the lobby')
                if method == 'configureRoom':
                    maze, count, retro = args[:3]
                    items = args[4] if len(args)>=5 else room.get('raceItems', False)
                    laps = args[3] if len(args)>=4 else room['raceLaps']
                    damage = args[5] if len(args)==6 else room.get('raceDamage',False) and items
                    if type(damage) is not bool or (damage and not items) or len(args) not in (3,4,5,6) or type(items) is not bool or type(laps) is not int or not 3 <= laps <= 6:
                        raise ValueError('Invalid race length')
                    if str(maze) not in available(room) or type(count) is not int or not 3 <= count <= 6 or type(retro) is not bool:
                        raise ValueError('Invalid round settings')
                    if discipline(maze) != discipline(room['maze']):
                        room['votes'].clear()
                    if maze != room['maze'] and (discipline(maze) != discipline(room['maze']) or discipline(maze) == 'race'):
                        room['rotation'] = []
                        room.pop('series', None)
                    room.update(maze=maze, flagCount=count, retro=retro, raceLaps=laps, raceItems=items, raceDamage=damage)
                    for player in room['players']: player.lobby_ready = player.bot
                elif method == 'configureHandling':
                    if len(args) != 1 or type(args[0]) is not bool:
                        raise ValueError('Invalid handling profile')
                    if args[0] and any(not p.bot and not p.supports_retail_handling for p in room['players']):
                        raise ValueError('All players need the updated Hover client for Windows 1995 handling')
                    room['retailHandling'] = args[0]
                    for player in room['players']:
                        player.lobby_ready = player.bot
                elif method == 'configureBots':
                    red, blue, difficulty = args
                    if type(red) is not int or type(blue) is not int or not 0 <= red <= 4 or not 0 <= blue <= 4 or difficulty not in ('easy', 'normal', 'hard'):
                        raise ValueError('Invalid bot settings')
                    humans = [p for p in room['players'] if not p.bot]
                    if len(humans) + red + blue > room['capacity'] or any(sum(p.team == team for p in humans) + count > 4 for team, count in [('RED', red), ('BLUE', blue)]):
                        raise ValueError('Bots need free lobby/team slots (maximum four per team)')
                    for team, count in [('RED', red), ('BLUE', blue)]:
                        bots = [p for p in room['players'] if p.bot and p.team == team]
                        for bot in bots[count:]:
                            room['players'].remove(bot)
                            bot.room = None
                        for i in range(len(bots), count):
                            bot = Bot(room, team, i + 1)
                            room['players'].append(bot)
                            room['scores'][bot.id] = {'id': bot.id, 'name': bot.name, 'flags': 0, 'wins': 0}
                    room['aiDifficulty'] = difficulty
                    for player in room['players']: player.lobby_ready = player.bot
                else:
                    result = {'rounds': room['round'], 'levels':room.get('levels', []), 'teamWins': room['teamWins'], 'players': list(room['scores'].values())}
                    room['phase'] = 'closed'
                    members = list(room['players'])
                    for member in members:
                        member.room = None
                        self.sessions.pop(member.resume_token, None)
                    self.rooms.pop(room['code'], None)
                    await self.broadcast(room, 'lobbyClosed', result)
                    room['players'].clear()
                    return True
            await self.broadcast(room, 'lobby', self.info(room))
            return True
        if method == 'beginRoom':
            room = c.room
            if not room or room['host'] != c.id or room['phase'] != 'waiting':
                raise ValueError('Only the host can start a waiting room')
            if not all(p.lobby_ready and p.disconnected_at is None for p in room['players']):
                raise ValueError('All players must be ready and connected')
            selected = room['maze']
            if room['votes'] and not (discipline(selected) == 'race' and room['rotation']):
                counts = {m: sum(v == m for v in room['votes'].values()) for m in map(int, available(room))}
                best = max(counts.values())
                if counts.get(room['maze'], 0) != best:
                    selected = next(m for m in counts if counts[m] == best)
            if discipline(selected) == 'battle' and len(room['players']) < 2:
                raise ValueError('Battle needs two or more pilots')
            if discipline(selected) == 'flags' and len({p.team for p in room['players']}) != 2:
                raise ValueError('Both teams need at least one player')
            room['maze'] = selected
            room['votes'] = {}
            room.pop('report', None)
            room.update(modeVotes={},modeDecided=False)
            room['phase'] = 'countdown'
            await self.broadcast(room, 'lobby', self.info(room))
            async def countdown():
                lobby_delay = 0 if discipline(room['maze']) == 'race' else self.countdown_seconds
                for seconds in range(lobby_delay, 0, -1):
                    if room['phase'] != 'countdown': return
                    await self.broadcast(room, 'countdown', seconds)
                    await asyncio.sleep(1)
                if room['phase'] == 'countdown': await self.launch(room)
            task = asyncio.create_task(countdown())
            self.tasks.add(task)
            task.add_done_callback(self.tasks.discard)
            return True
        if method == 'spawnMe':
            room = c.room
            if not room or room['phase'] != 'loading' or c.ready:
                raise ValueError('Unexpected spawn request')
            spawn = self.spawn_state(room, c)
            await c.send({'event': 'spawnAt', 'args': [spawn]})
            for flag in room['flags']:
                await c.send({'event': 'placeFlagAt', 'args': [flag]})
            for pod in room['pods']:
                await c.send({'event': 'spawnPod', 'args': [pod]})
            c.ready = True
            if all(p.ready for p in room['players']):
                room['phase'] = 'playing'
                if discipline(room['maze']) == 'race':
                    delay = self.countdown_seconds if len(room['players']) > 1 else 0
                    room['raceStart'] = time.monotonic() + delay if len(room['players']) > 1 else None
                    await self.broadcast(room, 'raceLights', delay, len(room['players']) > 1)
                await self.broadcast(room, 'startGame', None)
            return True
        # Network updates already in flight when the last flag was captured
        # must not turn a completed round into a disconnection error.
        if c.room and c.room['phase'] == 'waiting':
            return [] if method == 'setCraftState' else False
        room = self.playing(c)
        if method in ('arcadeInput', 'arcadeFrame', 'battleWinner'):
            if discipline(room['maze']) != 'battle' and not (discipline(room['maze']) == 'race' and room.get('raceItems')):
                return False
            if method == 'arcadeInput':
                if args not in (['fire'], ['wall'], ['jump']):
                    return False
                host = next(p for p in room['players'] if p.id == room['host'])
                await host.send({'event':'arcadeInput', 'args':[c.id, args[0]]})
                return True
            if c.id != room['host']:
                raise ValueError('Only the host simulates arena items')
            if method == 'arcadeFrame':
                frame = args[0]
                ids = {p.id for p in room['players']}
                if set(frame['pilots']) != ids or len(frame['kinds']) > 128 or len(frame['shots']) > 128 or len(frame['walls']) > 64:
                    raise ValueError('Invalid arena snapshot')
                kinds = {None, 'pulse', 'plasma', 'spring', 'shield', 'wall', 'slow', 'boost'}
                if any(k not in kinds for k in frame['kinds']):
                    raise ValueError('Unknown pickup')
                for pilot in frame['pilots'].values():
                    if pilot['kind'] not in kinds or pilot['utility'] not in kinds or not 0 <= number(pilot['health']) <= 100:
                        raise ValueError('Invalid pilot inventory')
                    for key in ('spring','wall'):
                        if key in pilot and (type(pilot[key]) is not int or not 0 <= pilot[key] <= 9):
                            raise ValueError('Invalid pilot item count')
                    for key in ('ammo','shield','jumps','speed','speedTime','pickups','hits','blocks'):
                        number(pilot[key])
                    if 'wreck' in pilot:
                        if not isinstance(pilot['wreck'],list) or len(pilot['wreck'])!=3:
                            raise ValueError('Invalid wreck position')
                        for coordinate in pilot['wreck']: number(coordinate,10000000)
                        number(pilot['outAt'])
                    for key in ('damage','landed','kills','rank'):
                        if pilot.get(key) is not None: number(pilot[key])
                    if pilot.get('by') is not None and pilot['by'] not in ids:
                        raise ValueError('Unknown attacker')
                for shot in frame['shots']:
                    if shot['kind'] not in ('pulse','plasma') or shot['owner'] not in ids:
                        raise ValueError('Invalid shot')
                for obj in frame['shots'] + frame['walls']:
                    for key in ('id','x','y','z','angle'):
                        number(obj[key], 10000000)
                if discipline(room['maze'])=='race' and room.get('raceDamage'):
                    for ident, pilot in frame['pilots'].items():
                        progress = room['raceProgress'][ident]
                        if pilot['health']==0 and progress['time'] is None and not progress.get('dnf'):
                            progress['dnf'] = time.monotonic()
                room['arcadeFrame'] = frame
                await self.broadcast(room, 'arcadeFrame', frame, exclude=c)
                if discipline(room['maze'])=='race' and room.get('raceDamage'): await self.finish_race(room)
                return True
            frame = room.get('arcadeFrame')
            if discipline(room['maze']) != 'battle' or not frame:
                return False
            alive = [p for p in room['players'] if frame['pilots'][p.id]['health'] > 0]
            if len(alive) != 1 or args != [alive[0].id]:
                return False
            winner = alive[0]
            room['phase'] = 'waiting'
            room['lastResult'] = 'battle'
            names = {p.id:p.name for p in room['players']}
            rows = []
            for p in room['players']:
                stats = frame['pilots'][p.id]
                rows.append(dict(name=p.name, rank=1 if p is winner else stats.get('rank') or 2,
                                 damage=stats.get('damage', 0), hits=stats.get('landed', 0),
                                 kills=stats.get('kills', 0), by=names.get(stats.get('by'))))
            room['report'] = dict(mode='battle', rows=sorted(rows, key=lambda row:row['rank']))
            ordered = sorted(room['players'], key=lambda p: frame['pilots'][p.id].get('rank') or 1)
            record_level(room, [(p, len(ordered) - (frame['pilots'][p.id].get('rank') or 1) + 1) for p in ordered])
            room['scores'][winner.id]['wins'] += 1
            for p in room['players']:
                p.lobby_ready = p.bot
            await self.broadcast(room, 'battleEnded', self.info(room), winner.name)
            return True
        if discipline(room['maze']) in ('race','battle') and method in ('fireBullet', 'createTempWall', 'sendMyBulletHitCraft'):
            return False
        if method in ('setBotStates', 'botAction'):
            if c.id != room['host'] or c.bot:
                raise ValueError('Only the host may simulate bots')
            def get_bot(ident):
                bot = next((p for p in room['players'] if p.id == ident and p.bot), None)
                if not bot: raise ValueError('Unknown bot')
                return bot
            if method == 'setBotStates':
                batch = args[0]
                if not isinstance(batch, list) or len(batch) > 7 or len({entry['id'] for entry in batch}) != len(batch):
                    raise ValueError('Invalid bot state batch')
                for entry in batch:
                    await self.call(get_bot(entry['id']), 'setCraftState', [entry['state']])
                return True
            ident, action, payload, state = args
            if action not in ('capturedFlag', 'uncapturedFlag', 'hitPod') or not isinstance(payload, list) or len(payload) != 1:
                raise ValueError('Invalid bot action')
            bot = get_bot(ident)
            await self.call(bot, 'setCraftState', [state])
            return await self.call(bot, action, payload)
        if method == 'resetCheckpoint' and discipline(room['maze']) == 'race':
            progress = room['raceProgress'][c.id]
            count = progress['gate']
            if progress.get('dnf') or progress['time'] is not None or time.monotonic() < (room['raceStart'] or 0):
                return None
            x, z, dx, dz, height, _ = race_gate(course_for(room), max(0, count-1))
            offset = 120 if count else -640
            pos = dict(X=x+dx*offset, Y=height+96, Z=z+dz*offset)
            progress['reset'] = pos
            c.state.update(Position=pos, Velocity=dict(X=0,Y=0,Z=0), AngleY=math.atan2(-dx,-dz))
            return dict(position=pos, angle=c.state['AngleY'])
        if method == 'setCraftState':
            state = args[0]
            result = {'Position': vector(state['Position']), 'Velocity': vector(state['Velocity'], 10000)}
            for key in ('AngleY', 'EngineState', 'TurnState', 'ProtectionTime', 'MaxSpeedModifier', 'MaxSpeedModifierTime', 'CloakTime', 'DisabledTime', 'Health'):
                result[key] = number(state[key])
            result['CapturedFlags'] = c.state.get('CapturedFlags', 0)
            previous = c.state['Position']
            if discipline(room['maze']) == 'race':
                progress = room['raceProgress'][c.id]
                if time.monotonic() < (room['raceStart'] or 0) or ('reset' in progress and distance(progress['reset'], result['Position']) > 500):
                    return [p.state | {'ConnectionId':p.id,'Name':p.name,'Team':p.team,'Profile':p.profile} for p in room['players'] if p is not c and p.state]
                if progress.get('dnf') or progress['time'] is not None:
                    result = dict(c.state)
                progress.pop('reset', None)
                course = course_for(room)
                gate = progress['gate']
                if not progress.get('dnf') and progress['time'] is None and crosses_gate(previous, result['Position'], gate, course):
                    now = time.monotonic()
                    if gate == 0:
                        progress['start'] = room['raceStart'] or now
                    progress['gate'] += 1
                    progress['splits'].append(round(now-progress['start'],3))
                    if gate == room['raceLaps'] * len(course['corners']):
                        progress['time'] = round(now - progress['start'], 3)
                    await self.broadcast(room, 'raceGate', c.id, progress['gate'], progress['time'])
                    await self.finish_race(room)
            c.state = result
            if discipline(room['maze']) == 'race':
                now = time.monotonic()
                if room['phase'] == 'playing' and now >= room.get('nextRaceField', 0):
                    room['nextRaceField'] = now + .25
                    field = []
                    for racer in room['players']:
                        if not racer.state:
                            continue
                        entry = room['raceProgress'][racer.id]
                        pos = racer.state['Position']
                        field.append(dict(id=racer.id, count=entry['gate'], finished=entry['time'] is not None,
                                          x=pos['X'], z=pos['Z'], splits=entry['splits'], time=entry['time']))
                    await self.broadcast(room, 'raceField', field, now-room['raceStart'] if room['raceStart'] else None)
            return [p.state | {'ConnectionId': p.id, 'Name': p.name, 'Team': p.team, 'Profile': p.profile} for p in room['players'] if p is not c and p.state]
        if method in ('capturedFlag', 'uncapturedFlag'):
            pos = vector(args[0]); capture = method == 'capturedFlag'
            flag = next((f for f in room['flags'] if distance(f, pos) < 10), None)
            if not flag or flag['Team'] == c.team or flag['captured'] == capture:
                return False
            if capture and distance(c.state['Position'], flag) > 384:
                return False
            flag['captured'] = capture
            if capture:
                flag['captor'] = c.id
                c.state['CapturedFlags'] += 1
            else:
                captor = next((p for p in room['players'] if p.id == flag['captor']), None)
                if captor and captor.state:
                    captor.state['CapturedFlags'] = max(0, captor.state['CapturedFlags'] - 1)
                flag['captor'] = None
            won = all(f['captured'] for f in room['flags'] if f['Team'] != c.team)
            if won:
                room['phase'] = 'waiting'
                room['lastResult'] = c.team
                room['report'] = dict(mode='flags',rows=[dict(name=p.name,team=p.team,flags=p.state['CapturedFlags']) for p in room['players']])
                record_level(room, [(p,p.state['CapturedFlags']) for p in room['players']])
                room['teamWins'][c.team] += 1
                for flag_state in room['flags']:
                    if flag_state['captured'] and flag_state['captor'] in room['scores']:
                        room['scores'][flag_state['captor']]['flags'] += 1
                for participant in room['players']:
                    if participant.team == c.team:
                        room['scores'][participant.id]['wins'] += 1
            await self.broadcast(room, 'onFlagCaptured' if capture else 'onFlagUncaptured', vector(flag))
            if won:
                for player in room['players']: player.lobby_ready = player.bot
                rotation = room.get('rotation', [])
                if rotation: room['maze'] = rotation[(rotation.index(room['maze']) + 1) % len(rotation)] if room['maze'] in rotation else rotation[0]
                await self.broadcast(room, 'roundEnded', self.info(room))
            return True
        if method == 'hitPod':
            pos = vector(args[0])
            pod = next((p for p in room['pods'] if p['active'] and distance(p, pos) < 10), None)
            if not pod or distance(c.state['Position'], pod) > 320:
                return False
            pod['active'] = False
            round_pods = room['pods']
            async def respawn():
                await asyncio.sleep(3)
                if self.rooms.get(room['code']) is room and room['pods'] is round_pods and room['phase'] == 'playing':
                    pod.update(active=True, PodType=secrets.randbelow(8) + 1)
                    await self.broadcast(room, 'spawnPod', pod)
            task = asyncio.create_task(respawn())
            self.tasks.add(task)
            task.add_done_callback(self.tasks.discard)
            await c.send({'event': 'awardPod', 'args': [vector(pod)]})
            await self.broadcast(room, 'removePod', vector(pod), exclude=c)
            return True
        if method == 'createTempWall':
            wall = {'Position': vector(args[0]['Position']), 'Angle': number(args[0]['Angle'])}
            if distance(c.state['Position'], wall['Position']) > 1000:
                return False
            await self.broadcast(room, 'onTempWallCreated', wall, exclude=c)
            return True
        if method == 'sendCollision':
            hit = args[0]
            target = next((p for p in room['players'] if p.id == hit['Target'] and p is not c), None)
            if target and distance(c.state['Position'], target.state['Position']) < 600:
                await target.send({'event': 'onHit', 'args': [{'Target': c.id, 'Position': vector(hit['Position']), 'Velocity': vector(hit['Velocity'], 10000)}]})
            return True
        if method == 'fireBullet':
            spawn = args[0]
            if spawn['Bullet'] not in ('StandardBullet', 'ShockwaveBullet', 'ShockwaveChargingBullet'):
                raise ValueError('Invalid bullet')
            bullet_id = int(number(spawn['Id'], 10000000))
            now = time.monotonic()
            room['bullets'] = {k: v for k, v in room['bullets'].items() if now - v[1] < 20}
            if len(room['bullets']) >= 256 or bullet_id in room['bullets']:
                return False
            bullet = {'Id': bullet_id, 'Bullet': spawn['Bullet'], 'Team': c.team.lower(), 'Position': vector(spawn['Position']), 'Velocity': vector(spawn['Velocity'], 10000)}
            room['bullets'][bullet_id] = (c.id, now)
            await self.broadcast(room, 'onBulletFired', bullet, exclude=c)
            return True
        if method == 'sendMyBulletHitCraft':
            bullet_id, target_id = args
            if room['bullets'].get(bullet_id, (None,))[0] != c.id:
                return False
            target = next((p for p in room['players'] if p.id == target_id and p is not c), None)
            if target:
                await target.send({'event': 'hitByBullet', 'args': [bullet_id]})
            return True
        if method == 'sendBulletDestroyed':
            bullet_id = args[0]
            if bullet_id in room['bullets']:
                room['bullets'].pop(bullet_id)
                await self.broadcast(room, 'bulletDestroyed', bullet_id, exclude=c)
            return True
        raise ValueError('Unknown method')

    def spawn_state(self, room, c):
        spawns = [s for s in arena(room)['Spawns'] if s['Team'] == c.team]
        index = [p for p in room['players'] if p.team == c.team].index(c)
        # Maps have fewer red spawns than some team sizes; use another
        # existing traversable spawn instead of inventing coordinates.
        spawn = (spawns[index] if index < len(spawns) else arena(room)['Spawns'][-1]) | {'Team': c.team}
        if discipline(room['maze']) in ('race','battle'):
            spawn = arena(room)['Spawns'][room['players'].index(c)%len(arena(room)['Spawns'])] | {'Team':c.team}
        c.state = {'Position': vector(spawn), 'Velocity': {'X': 0, 'Y': 0, 'Z': 0}, 'AngleY': 0,
                   'EngineState': 0, 'TurnState': 0, 'ProtectionTime': 0, 'MaxSpeedModifier': 1,
                   'MaxSpeedModifierTime': 0, 'CloakTime': 0, 'DisabledTime': 0, 'Health': 100, 'CapturedFlags': 0}
        return spawn

    async def launch(self, room):
        room['phase'] = 'loading'
        room['round'] += 1
        room['created'] = time.monotonic()
        room['lastResult'] = None
        room['bullets'] = {}
        pool = [0, 1, 2, *(craft['id'] for craft in room['crafts'].values())]
        available_profiles = []
        for player in room['players']:
            player.ready = False
            player.state = None
            if player.bot:
                if not room.get('series') or player.profile not in pool:
                    if not available_profiles:
                        available_profiles = pool.copy()
                    player.profile = secrets.choice(available_profiles)
                    available_profiles.remove(player.profile)
                self.spawn_state(room, player)
                player.ready = True
        data = arena(room)
        room['raceProgress'] = {p.id: {'gate': 0, 'start': None, 'time': None, 'splits': []} for p in room['players']} if discipline(room['maze']) == 'race' else {}
        room['arcadeFrame'] = None
        room['flags'] = [] if discipline(room['maze']) in ('race','battle') else [dict(f, captured=False, captor=None) for f in select_flags(data['Flags'], room['flagCount'])]
        room['pods'] = [] if discipline(room['maze']) == 'battle' else [dict(p, PodType=secrets.randbelow(8) + 1, active=True) for p in data['Pods']]
        await self.broadcast(room, 'launch', self.info(room))

    async def websocket(self, request):
        origin = request.headers.get('Origin', '')
        allowed = {s.strip() for s in os.getenv('ALLOWED_ORIGINS', 'https://dreimer1986.github.io,https://hover.dreimer.de').split(',') if s.strip()}
        allowed.update({f'http://{request.host}', f'https://{request.host}'})
        if origin and origin not in allowed:
            raise web.HTTPForbidden(text='Origin not allowed')
        if len(self.clients) >= self.max_clients:
            raise web.HTTPServiceUnavailable(text='Server is full')
        ws = web.WebSocketResponse(heartbeat=20, max_msg_size=18*1024*1024, compress=False)
        await ws.prepare(request)
        c = Client(ws)
        c.supports_retail_handling = request.query.get('handling') == '1995-v2'
        self.clients.add(c)
        try:
            async for msg in ws:
                if msg.type != WSMsgType.TEXT:
                    break
                now = time.monotonic(); c.tokens = min(100, c.tokens + (now - c.last) * 40); c.last = now
                c.tokens -= 1
                if c.tokens < 0:
                    await ws.close(code=1008, message=b'Rate limit'); break
                ident = None
                try:
                    data = json.loads(msg.data)
                    ident = data['id']
                    if type(ident) is not int or not isinstance(data['method'], str) or not isinstance(data.get('args'), list):
                        raise ValueError('Invalid message')
                    if len(msg.data.encode()) > 16384 and data['method'] not in ('shareCraft','shareMap'):
                        raise ValueError('Message too large')
                    if data['method'] not in ('ping', 'resume', 'setReady', 'voteMode', 'voteMap', 'rotation', 'kick', 'quickMessage', 'listRooms', 'shareCraft', 'getCraft', 'selectCraft', 'renameLobby', 'createGame', 'join', 'leave', 'chooseTeam', 'configureRoom', 'configureBots', 'configureHandling', 'closeLobby', 'beginRoom') and c.room and data.get('round') != c.room['round']:
                        raise ValueError('Stale round')
                    if data['method']=='shareCraft' and len(msg.data)>2000000: raise ValueError('Craft too large')
                    result = await self.call(c, data['method'], data['args'])
                    await c.send({'id': ident, 'result': result})
                except (ValueError, KeyError, TypeError, IndexError, OverflowError, RecursionError) as error:
                    await c.send({'id': ident, 'error': str(error)[:120]})
        finally:
            if c.room:
                c.disconnected_at = time.monotonic()
                if c.room['phase'] == 'countdown':
                    c.room['phase'] = 'waiting'
                    for player in c.room['players']: player.lobby_ready = player.bot
                await self.broadcast(c.room, 'lobby', self.info(c.room))
            self.clients.discard(c)
            for code, room in list(self.rooms.items()):
                if not room['players'] and room['owner'] == c.id:
                    self.rooms.pop(code, None)
        return ws

    async def lifecycle(self, app):
        async def reap():
            while True:
                await asyncio.sleep(1)
                now = time.monotonic()
                for client in list(self.sessions.values()):
                    if client.disconnected_at is not None and now - client.disconnected_at > self.reconnect_seconds:
                        await self.leave(client)
                for code, room in list(self.rooms.items()):
                    if (not room['players'] or room['phase'] == 'loading') and now - room['created'] > 600:
                        for client in list(room['players']):
                            if client.ws: await client.ws.close(code=1000, message=b'Room expired')
                        self.rooms.pop(code, None)
        task = asyncio.create_task(reap())
        yield
        task.cancel()
        for pending in self.tasks: pending.cancel()
        await asyncio.gather(*self.tasks, return_exceptions=True)
        with suppress(asyncio.CancelledError):
            await task
        await asyncio.gather(*(c.ws.close(code=1001, message=b'Server shutdown') for c in list(self.clients)))


def create_app(site_dir=None):
    service = Service()
    app = web.Application(client_max_size=16384)
    app['service'] = service
    app.cleanup_ctx.append(service.lifecycle)
    app.router.add_get('/ws', service.websocket)
    async def health(request):
        return web.json_response({'status': 'ok', 'version': VERSION, 'protocol': 4, 'rooms': len(service.rooms), 'players': len(service.clients)})
    app.router.add_get('/healthz', health)
    root = Path(site_dir or os.getenv('SITE_DIR', Path(__file__).resolve().parents[1] / '_site')).resolve()
    async def static(request):
        path = (root / request.match_info['path']).resolve()
        if not path.is_relative_to(root):
            raise web.HTTPNotFound()
        if path.is_dir():
            path /= 'index.html'
        if not path.is_file() or path.name.startswith('.'):
            raise web.HTTPNotFound()
        response = web.FileResponse(path)
        response.headers['X-Content-Type-Options'] = 'nosniff'
        if path.suffix == '.html':
            response.headers['Cache-Control'] = 'no-cache'
        return response
    app.router.add_get('/{path:.*}', static)
    return app


if __name__ == '__main__':
    web.run_app(create_app(), host='0.0.0.0', port=int(os.getenv('PORT', '8080')), access_log=None)
