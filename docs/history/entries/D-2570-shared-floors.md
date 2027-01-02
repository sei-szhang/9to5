## D-2570: Floors are built once and shared between loads

Every load of a world built its floors again, which was most of a load and over half of a scripted-play
test. `FloorModelCache` now takes a floor from a shared store when the floor in game meters, the
building around it, the levels and the config are all equal (compared as text, so a changed door or
obstacle always builds again). Models are never changed after they are built. The store keeps the 12
used last, so the editor and phones do not pile them up. The unit tests run in little over half the
time. Found on the way: the load test stopped at the "Basic controls" window of a first run; it now
closes it.
