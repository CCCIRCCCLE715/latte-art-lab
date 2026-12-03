# Independent surface-flow study

Open `/flow-study/` on the existing Vite server. This entry is isolated from the game engine and included in the build.

Reference studied: https://github.com/spaghettiandmeatball/little-lattes at d9c447e0ef483602eb9c6b45a79e9d1c6c286284, default volume mode and its surface-film behavior. That repository has no declared license; its source has not been vendored here.

This implementation extends our existing WebGL transport solver. A broad forward surface velocity carries the existing pool and its shoulders together. A separate, tapered streamfunction around the actual inlet provides local return motion; its forward component fades before reaching the leading edge. Both derivatives of the taper are included to avoid compressing the shoulders where the fields meet. The radial injection term expands the surface pool. Hand speed blends coherent circulation into forward discharge. Fresh milk exchanges with surface concentration through a Gaussian footprint; the existing bounded advection transports that concentration.

The two observation buttons supply a stationary pour for 2.3 seconds, then a slow forward pour over 2.2 seconds. They use the same solver as pointer gestures, without a target silhouette, pixel mask or finishing correction. A broad forward velocity approximates a fixed tilted cup even while the inlet stays still. Incoming milk powers both broad transport and inlet circulation at a stationary inlet. Accumulated milk strengthens circulation; quick hand motion weakens its coherence. Slow forward hand movement is an additional shaping action, not a switch that enables all return flow.

Scope: an independent 2D surface approximation, not a port of the reference's 3D bulk grid or free-surface coupling. High currently uses this project's existing local entrainment model. UI, shading, volume conservation and device performance are not claimed identical to the reference.
