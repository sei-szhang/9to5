## D-2630: Doors out are known by what they connect

- A door is a way out when its blueprint connection names `outside` (`leadsOutside` in the
  BuildingSpec). No new connection kind.
- Its lock is held by `AccessState.watchExits`, apart from the Access locks: it shuts again each
  morning and holds no room back from the softlock checks.
- A Challenge has no day to leave, so its ways out stay shut.
