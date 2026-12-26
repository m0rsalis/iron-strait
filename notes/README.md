# Release notes

What players read when they click the version in the game, and what stands on the page of the release on GitHub.

Every pull request that changes something for players brings one new file here, with any name, such as `burning-woods.md`:

    # A short title
    - One change, in the words of a player.
    - Another one.

Nothing else is needed. The release that first contains the file is found when the game is built (`deploy/notes.mjs`), so nobody has to know its number beforehand. Only a file whose name is a version, such as `v1.9.md`, belongs to that version whenever it was added. Plain text only: one title, then points of one line each.
