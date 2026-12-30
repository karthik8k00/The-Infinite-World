# Design notes

Short notes on how the game is put together, written down so I don't forget why things look the way they do.

## One file, no assets

Everything ships as a single HTML page so it can be opened from a phone, a USB stick or a chat attachment. That rules out image, audio and model files, so all of it is generated:

- **Terrain** is a 257 by 257 height map made from layered noise, split into 8 by 8 chunks so off-screen pieces are skipped.
- **Trees and grass** are instanced meshes, culled by chunk.
- **Rain, snow and sand** are drawn in a shader instead of as thousands of objects.
- **Music** is rendered once per region with an `OfflineAudioContext` into short buffers, then played as overlapping crossfaded loops. Doing it live made the sound stutter on slower machines.
- **Voices** use the browser's speech synthesis, and can be turned off in the pause menu.

## Performance

Early versions lagged because of hundreds of separate meshes and work done every frame. What helped most:

1. Merging and instancing everything that repeats.
2. Antialiasing off, shadows refreshed every third frame.
3. Compiling shaders during the loading screen so nothing hitches the first time rain or night appears.
4. An adaptive quality level that steps down when the frame rate dips.

## The character

The character is built from simple parts (torso, head, arms, legs with elbows and knees) and animated by code. Each frame the game works out a target pose from what the player is doing, then blends the real pose towards it, so changes between walking, jumping and landing look smooth instead of snapping.

## The intro camera

The intro flight follows a smooth curve. After a bug where the camera dipped below the mountains, the path is built with a clearance check against the terrain, and raised wherever it would get too close to the ground.

## Things I would do next

- More NPC dialogue and side quests
- A proper save system
- Settings for key rebinding
