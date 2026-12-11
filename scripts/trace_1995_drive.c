/* Read-only CSV sampler for the supported retail HOVER.EXE on Windows or Wine.
   Build with winegcc -m64 trace_1995_drive.c -o trace.exe, then run ./trace.exe
   in the same WINEPREFIX while driving. Ctrl+C ends the recording. */
#include <windows.h>
#include <tlhelp32.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

static int read_game(HANDLE game, uintptr_t address, void *out, size_t length)
{
    SIZE_T count = 0;
    return ReadProcessMemory(game, (const void *)address, out, length, &count)
        && count == length;
}

int main(void)
{
    PROCESSENTRY32W entry = {0};
    entry.dwSize = sizeof(entry);
    HANDLE snapshot = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
    if (snapshot == INVALID_HANDLE_VALUE) return 1;
    DWORD pid = 0;
    for (BOOL ok = Process32FirstW(snapshot, &entry); ok; ok = Process32NextW(snapshot, &entry)) {
        if (!lstrcmpiW(entry.szExeFile, L"HOVER.EXE")) { pid = entry.th32ProcessID; break; }
    }
    CloseHandle(snapshot);
    HANDLE game = pid ? OpenProcess(PROCESS_VM_READ, FALSE, pid) : NULL;
    uint32_t world, profile;
    if (!game || !read_game(game, 0x460970, &world, sizeof(world)) || !world) {
        fputs("Start a game in the retail HOVER.EXE first.\n", stderr);
        return 1;
    }
    uintptr_t craft = (uintptr_t)world + 0x818c;
    if (!read_game(game, craft + 0x84, &profile, sizeof(profile))) return 1;
    fprintf(stderr, "Active profile address: %08x\n", (unsigned)profile);
    puts("milliseconds,x,z,vx,vz,yaw,turn_rate,height");
    DWORD start = GetTickCount();
    int32_t previous[7] = {0};
    for (;;) {
        /* One snapshot contains all fields so a tick cannot separate API reads. */
        int32_t state[0x1b4 / 4];
        if (!read_game(game, craft, state, sizeof(state))) break;
        int32_t row[] = {state[0x44/4], state[0x48/4], state[0x1ac/4], state[0x1b0/4],
                         state[0x19c/4], state[0x194/4], state[0xa4/4]};
        if (memcmp(row, previous, sizeof(row))) {
            printf("%lu", (unsigned long)(GetTickCount() - start));
            for (size_t i = 0; i < 7; ++i) printf(",%d", (int)row[i]);
            putchar('\n');
            fflush(stdout);
            memcpy(previous, row, sizeof(row));
        }
        Sleep(3);
    }
    CloseHandle(game);
    return 0;
}
