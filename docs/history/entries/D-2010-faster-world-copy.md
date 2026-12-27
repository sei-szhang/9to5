## D-2010: Copying a world reads and writes its files at once

- A world copied, saved or moved into the connected `content/user/` folder has its files written
  together instead of one after another, and the folder is read the same way.
- After a write, only the world written is read again, so the time no longer grows with the number
  of worlds in the folder.
- In a browser without a connected folder the copy was already fast (under 0.1 s for a test world).
  The number of built-in test worlds does not enter into a copy.
