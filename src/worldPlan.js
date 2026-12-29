export const WORLD_BOUNDS = Object.freeze({ minX: -4000, maxX: 4000, minZ: -4000, maxZ: 4000, width: 8000, depth: 8000 });

const district = (id, label, center, radius, terrain, role, landmark = null) => ({ id, label, center, radius, terrain, role, landmark });

// Coordinates are metres in the shared world frame. Hyderabad is the default
// region and the Musi corridor is the connective spine; named districts are
// placed around that geography rather than scattered as unrelated labels.
export const CITY_PLANS = Object.freeze({
  hyderabad: {
    label: 'HYDERABAD · DECCAN BASIN',
    districts: [
      district('golconda-ridge', 'Golconda Ridge', [-2820, 1010], 820, 'granite-ridge', 'high-ground and ruined fort approaches', 'Golconda Fort silhouette'),
      district('hitec-city', 'HITEC City', [-1780, -510], 710, 'urban', 'glass towers, service alleys, and close combat', 'Cyber Towers-inspired skyline'),
      district('gandipet', 'Gandipet Lake', [-3050, -2350], 670, 'lake-margin', 'shoreline routes, reservoir roads, and low cover', 'Gandipet reservoir'),
      district('old-city', 'Old City', [90, -420], 680, 'old-city', 'dense bazaar lanes, rooftops, and interiors', 'Charminar quarter'),
      district('hussain-sagar', 'Hussain Sagar', [-650, 1050], 620, 'lake-margin', 'lake crossings and exposed promenades', 'Buddha statue island'),
      district('begumpet', 'Begumpet', [-330, 1790], 530, 'urban', 'airport-edge warehouses and apartment blocks', 'Begumpet runway'),
      district('secunderabad-cantonment', 'Secunderabad Cantonment', [1050, 2030], 760, 'industrial', 'broad drill grounds, barracks, and vehicle lanes', 'cantonment parade ground'),
      district('musi-corridor', 'Musi River Corridor', [250, 250], 560, 'river-basin', 'riverbanks, industrial crossings, and bridge fights', 'Musi bridges'),
      district('shamirpet', 'Shamirpet', [2730, 2860], 620, 'lake-margin', 'open scrub, rocky inlets, and a reservoir', 'Shamirpet lake'),
      district('keesara-hills', 'Keesara Hills', [3050, 3220], 860, 'granite-ridge', 'high ridges and long-range sightlines', 'Keesaragutta ridge'),
      district('shamshabad', 'Shamshabad Airfield', [950, -3180], 810, 'industrial', 'wide apron, service hangars, and vehicle access', 'airport control tower'),
      district('shankarpally-farms', 'Shankarpally Fields', [-3110, -780], 620, 'cultivated-plain', 'field lanes, wells, and scattered farm compounds', 'stone irrigation wells')
    ],
    routes: [
      { id: 'outer-ring', label: 'Outer Ring Road', points: [[-3650, 2400], [-2900, 3200], [-1500, 3500], [800, 3550], [2800, 3100], [3500, 1700], [3550, -800], [2600, -2900], [900, -3500], [-1500, -3500], [-3500, -2400], [-3650, 2400]], kind: 'highway' },
      { id: 'musi-highway', label: 'Musi Valley Road', points: [[-3700, -850], [-2500, -520], [-1400, -230], [-300, 130], [900, 350], [2100, 620], [3500, 970]], kind: 'arterial' },
      { id: 'western-link', label: 'Golconda–HITEC Link', points: [[-3350, 1050], [-2700, 680], [-2100, 220], [-1850, -400], [-1200, -1250], [-520, -2150], [-100, -3200]], kind: 'arterial' },
      { id: 'north-east-link', label: 'Cantonment–Keesara Road', points: [[700, 2100], [1250, 2500], [1980, 2920], [2750, 3220], [3650, 3650]], kind: 'arterial' },
      { id: 'airport-link', label: 'Airfield Service Road', points: [[900, -3350], [920, -2650], [800, -1900], [550, -1100], [260, -400]], kind: 'arterial' }
    ],
    bridges: [
      { id: 'west-musi-bridge', label: 'Puranapul Crossing', center: [-2050, -205], yaw: 0.20, length: 90, width: 18 },
      { id: 'old-city-bridge', label: 'Musi Old City Bridge', center: [-350, 159], yaw: 0.17, length: 105, width: 20 },
      { id: 'east-musi-bridge', label: 'Uppal River Crossing', center: [1580, 490], yaw: 0.20, length: 100, width: 19 }
    ],
    vehicles: [
      { type: 'rover', at: 'musi-corridor', x: -420, z: 520, yaw: 0.15 },
      { type: 'utility', at: 'old-city', x: -120, z: 760, yaw: -0.2 },
      { type: 'utility', at: 'old-city', x: 240, z: -770, yaw: 0.1 },
      { type: 'rover', at: 'hitec-city', x: -1660, z: -180, yaw: -0.4 },
      { type: 'utility', at: 'golconda-ridge', x: -2740, z: 940, yaw: -0.3 },
      { type: 'rover', at: 'secunderabad-cantonment', x: 1120, z: 1970, yaw: 0.8 },
      { type: 'rover', at: 'shamshabad', x: 1280, z: -3400, yaw: 1.57 },
      { type: 'utility', at: 'gandipet', x: -2500, z: -2780, yaw: 2.2 },
      { type: 'rover', at: 'shamirpet', x: 2160, z: 3100, yaw: 0.3 },
      { type: 'utility', at: 'musi-corridor', x: 530, z: 460, yaw: -0.1 }
    ]
  },
  mumbai: {
    label: 'MUMBAI · COASTAL BASIN',
    districts: [
      district('south-mumbai', 'South Mumbai', [-2350, -250], 690, 'old-city', 'dense waterfront blocks and narrow lanes', 'Gateway waterfront'),
      district('dharavi', 'Dharavi Works', [-830, 80], 640, 'industrial', 'tight workshops and linked courtyards', 'rail viaduct'),
      district('bandra', 'Bandra West', [-70, 1200], 660, 'urban', 'coastal apartments, promenade, and side streets', 'Bandra fort wall'),
      district('powai', 'Powai', [1100, 1950], 650, 'lake-margin', 'lake edge, towers, and ridged approaches', 'Powai lake'),
      district('thane-creek', 'Thane Creek', [2500, 100], 760, 'river-basin', 'tidal flats and bridge approaches', 'creek bridge'),
      district('sanjay-gandhi', 'Sanjay Gandhi Ridge', [300, 3200], 980, 'granite-ridge', 'wooded high ground and long ridge routes', 'national-park ridge'),
      district('navi-mumbai', 'Navi Mumbai Yard', [2800, -1800], 820, 'industrial', 'container yards and broad service roads', 'freight terminal'),
      district('juhu', 'Juhu Shore', [-1450, 2700], 650, 'lake-margin', 'open beach, hotels, and dune cover', 'Juhu shoreline')
    ],
    routes: [{ id: 'harbour-link', label: 'Harbour Link', points: [[-3400, -100], [-2200, -240], [-900, 80], [300, 900], [1500, 650], [2800, 100]], kind: 'arterial' }, { id: 'east-express', label: 'Eastern Expressway', points: [[-900, -3300], [-650, -1800], [-420, -400], [100, 1200], [700, 3100]], kind: 'highway' }],
    bridges: [{ id: 'thane-crossing', label: 'Thane Creek Bridge', center: [2310, 650], yaw: 0.2, length: 150, width: 23 }],
    vehicles: [{ type: 'rover', at: 'navi-mumbai', x: 2680, z: -1700, yaw: 0.5 }, { type: 'utility', at: 'south-mumbai', x: -2450, z: -300, yaw: 0.2 }]
  },
  bengaluru: {
    label: 'BENGALURU · GRANITE PLATEAU',
    districts: [
      district('mg-road', 'MG Road', [-200, 300], 690, 'urban', 'commercial blocks and multi-level cover', 'metro interchange'),
      district('old-bengaluru', 'Pete Bazaar', [-1050, -620], 640, 'old-city', 'market lanes and courtyard homes', 'market tower'),
      district('whitefield', 'Whitefield Tech Park', [2250, -500], 780, 'industrial', 'campus roads and server-hall interiors', 'tech park'),
      district('lalbagh', 'Lalbagh Gardens', [-1050, -2200], 720, 'scrub-thicket', 'walled garden paths and dense greenery', 'glasshouse'),
      district('hebbal', 'Hebbal Lake', [650, 2650], 700, 'lake-margin', 'lake causeway and highway ramps', 'lake viaduct'),
      district('nandi-spur', 'Nandi Spur', [-2850, 2800], 900, 'granite-ridge', 'granite ridge and observatory', 'hilltop observatory'),
      district('electronic-city', 'Electronic City', [2000, -2850], 840, 'urban', 'wide ring roads and industrial courtyards', 'flyover junction'),
      district('yelahanka', 'Yelahanka Airfield', [-500, 3650], 700, 'industrial', 'runway edge and hangars', 'airfield')
    ],
    routes: [{ id: 'ring-road', label: 'Outer Ring Road', points: [[-3100, 800], [-2700, -900], [-1700, -2350], [100, -3200], [2200, -2650], [3400, -1000], [3000, 1300], [1600, 3000], [-700, 3400], [-2500, 2400], [-3100, 800]], kind: 'highway' }],
    bridges: [{ id: 'hebbal-causeway', label: 'Hebbal Lake Causeway', center: [650, 2650], yaw: 1.5, length: 130, width: 24 }],
    vehicles: [{ type: 'rover', at: 'whitefield', x: 2180, z: -430, yaw: 1.3 }, { type: 'utility', at: 'old-bengaluru', x: -980, z: -740, yaw: 0.3 }]
  },
  delhi: {
    label: 'DELHI · YAMUNA PLAIN',
    districts: [
      district('old-delhi', 'Old Delhi', [-600, 100], 690, 'old-city', 'dense lanes and walled interiors', 'Red Fort quarter'),
      district('india-gate', 'Central Vista', [-200, -950], 720, 'urban', 'formal avenues and civic buildings', 'India Gate axis'),
      district('yamuna-banks', 'Yamuna Banks', [1120, 1100], 800, 'river-basin', 'river flats, embankment, and bridge combat', 'Yamuna crossings'),
      district('ridge', 'Delhi Ridge', [-2300, 2300], 940, 'granite-ridge', 'scrub forest and rocky high ground', 'ridge watchtower'),
      district('dwarka', 'Dwarka Sector', [-2800, -2100], 800, 'urban', 'wide residential blocks and parking courts', 'sector plaza'),
      district('aerocity', 'Aerocity', [1600, -2700], 760, 'industrial', 'terminal services and hangars', 'airfield apron'),
      district('noida-yard', 'Noida Industrial Yard', [2950, 600], 760, 'industrial', 'warehouse blocks and truck lanes', 'freight yard'),
      district('mehrauli', 'Mehrauli Ridge', [-1200, 3300], 720, 'granite-ridge', 'heritage stone and wooded approaches', 'Qutb approach')
    ],
    routes: [{ id: 'yamuna-express', label: 'Yamuna Expressway', points: [[1100, -3600], [1150, -2200], [1120, -600], [1150, 900], [1300, 2600], [1500, 3900]], kind: 'highway' }],
    bridges: [{ id: 'yamuna-crossing', label: 'Yamuna Bridge', center: [1135, 1050], yaw: 0, length: 160, width: 24 }],
    vehicles: [{ type: 'rover', at: 'noida-yard', x: 2860, z: 580, yaw: 0.2 }, { type: 'utility', at: 'old-delhi', x: -520, z: 170, yaw: 0.5 }]
  }
});

export function getCityPlan(cityKey = 'hyderabad') {
  return CITY_PLANS[cityKey] || CITY_PLANS.hyderabad;
}

export function findDistrictAt(x, z, cityKey = 'hyderabad') {
  const plan = getCityPlan(cityKey);
  const matches = plan.districts.map((area) => ({ area, distance: Math.hypot(x - area.center[0], z - area.center[1]) }))
    .filter(({ area, distance }) => distance <= area.radius)
    .sort((a, b) => a.distance - b.distance);
  return matches[0]?.area || null;
}
