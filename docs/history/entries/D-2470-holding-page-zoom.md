## D-2470: page zoom is held in three layers, and lifted once zoomed

No single setting works everywhere: iPhone Safari ignores `user-scalable=no` for pinches. So the
viewport tag, `touch-action: pan-x pan-y` on the root, and cancelled `gesturestart`,
`gesturechange` and two-finger `touchmove` events on touch devices all apply. While
`visualViewport.scale` is above 1 the last two step aside, or a zoomed player could never pinch
back. Checked with real touch events in Chromium's phone emulation; not on WebKit or a real iPhone.
