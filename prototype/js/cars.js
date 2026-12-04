// Car data. Placeholders (TBD by the client): seats, bags, prices, WhatsApp number.
export const WHATSAPP_NUMBER = '37300000000'; // placeholder, Moldova +373

const PRICE = 'Transfers from <b>€XX</b><small>Driver for a day from €XX</small>';
const EN = { value: 'EN', label: 'Your driver speaks' };

export const CARS = [
  {
    id: 'lexus', name: 'Lexus NX', sub: 'Company car · SUV',
    file: '../3dmodels/2025_lexus_nx_350h_sports_luxury.glb', length: 4.66,
    paint: ['Carpaint'], paintColor: '#ecebe8',
    head: { materials: ['EmissiveFront'], strength: 1 }, tail: ['StopLight'],
    plate: 'CHF 001', plates: { front: { y: 0.54 }, rear: { y: 0.83 } },
    stats: [{ value: 4, unit: 'seats', label: 'Passengers' }, { value: 3, unit: 'bags', label: 'Large luggage' }, EN],
    price: PRICE,
    credit: { title: '2025 Lexus NX 350h Sports Luxury', author: 'Ddiaz Design', url: 'https://sketchfab.com/3d-models/2025-lexus-nx-350h-sports-luxury-6ec3585436b8434a89e0023d30b877d1', license: 'CC BY-NC-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/' },
  },
  {
    id: 'byd', name: 'BYD Seal U', sub: 'Company car · SUV',
    file: '../3dmodels/2024_byd_seal_u_dm-i.glb', length: 4.785,
    paint: ['CarPaint'], paintColor: '#ecebe8',
    head: { materials: ['HL_Map'], strength: 3 }, tail: ['Tail_Light_Emis'],
    plate: 'CHF 002', plates: { front: { y: 0.45, out: 0.03 }, rear: { y: 0.62 } },
    stats: [{ value: 4, unit: 'seats', label: 'Passengers' }, { value: 3, unit: 'bags', label: 'Large luggage' }, EN],
    price: PRICE,
    credit: { title: '2024 BYD Seal U DM-i', author: 'Ddiaz Design', url: 'https://sketchfab.com/3d-models/2024-byd-seal-u-dm-i-e3a2ef09dcc547ccafe1687328ec05f0', license: 'CC BY-NC-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/' },
  },
  {
    id: 'tesla', name: 'Tesla Model S', sub: 'Company car · Electric sedan',
    file: '../3dmodels/2023_tesla_model_s_plaid.glb', length: 5.021,
    paint: ['Car_Paint'], paintColor: '#ecebe8',
    head: { meshes: ['Object_21'], strength: 4 }, tail: [],
    hide: ['Object_341', 'Object_33', 'Object_257'], // baked shadow plane, US plates
    plate: 'CHF 003', plates: { front: { from: 'Object_33' }, rear: { from: 'Object_257' } },
    stats: [{ value: 4, unit: 'seats', label: 'Passengers' }, { value: 2, unit: 'bags', label: 'Large luggage' }, EN],
    price: PRICE,
    credit: { title: '2023 Tesla Model S Plaid', author: 'twr422', url: 'https://sketchfab.com/3d-models/2023-tesla-model-s-plaid-2f23bc6da9d84630997ae3927469b5ca', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' },
  },
  {
    id: 'mine', mine: true, clayOf: 'lexus', name: 'Your own car', sub: 'We drive, you relax',
    stats: [{ value: 'Any', unit: 'car', label: 'You bring it' }, EN, { value: '∞', unit: 'stops', label: 'On a full day' }],
    price: 'Driver only from <b>€XX</b><small>Transfers or a full day</small>',
  },
];
