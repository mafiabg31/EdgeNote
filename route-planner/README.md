# Stop Route Planner

A single-file web tool for planning walking routes that pass as many PokéStops and gyms as possible.

**Open it:** double-click `index.html`, or serve the folder (`npx serve route-planner`) and open it in a browser. There's no build step and no API keys. It needs an internet connection for the map tiles.

## Workflow
1. **Find your area:** search an address, or click *My location*.
2. **Load spots:**
   - Paste coordinates copied from your favourite stop/gym map into *Import* (`lat, lng name`, one per line; include "gym" to mark gyms). Google Maps links with `@lat,lng` also work.
   - Or click **+ Stop** / **+ Gym** and click the map.
   - Or click **Scan visible area**. This pulls OpenStreetMap places that commonly become stops and gyms (murals, statues, churches, fountains, plaques…) as grey *candidates*. Check them against your map and promote the real ones.
3. **Find hotspots:** ranks dense clusters of stops and gyms. Click *Start here* on one.
4. **Build the route:**
   - **Manual:** use ✏️ *Draw route*, then click the map or a spot. Drag numbered waypoints to move them; right-click to remove one.
   - **Auto:** set a start point, choose a target length and gym priority, then click **Generate**. It picks the spots that give the most coverage per metre and then shortens the order with 2-opt.
   - *Follow walkable paths* snaps the line to footpaths and streets using the public OSRM foot router.
5. **Check coverage:** the stats count every stop or gym within the interaction range (default 40 m) of the line.
6. **Export:** copy coordinates (`lat,lng`, `lng,lat` or JSON), or download GPX or GeoJSON. Save routes in the browser, and use *Backup* to move everything to another device.

## Data sources
- Map tiles, geocoding (Nominatim) and candidate scan (Overpass): © OpenStreetMap contributors
- Walking-path snapping: routing.openstreetmap.de (FOSSGIS OSRM)

All your data stays in this browser's localStorage.
