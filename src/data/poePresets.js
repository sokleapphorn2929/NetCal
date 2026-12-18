export const SWITCH_PRESETS = [
  { id: 'sw-120', label: '120W', model: '8-Port Compact PoE+ (802.3at)', watts: 120, ports: 8 },
  { id: 'sw-240', label: '240W', model: '24-Port Access PoE+ (802.3at)', watts: 240, ports: 24 },
  { id: 'sw-370', label: '370W', model: '24-Port Enterprise PoE+ (802.3at)', watts: 370, ports: 24 },
  { id: 'sw-740', label: '740W', model: '48-Port High-Density PoE++ (802.3bt)', watts: 740, ports: 48 },
  { id: 'custom', label: 'Custom', model: 'Custom Switch Budget', watts: 500, ports: 24 },
]

export const DEVICE_CATALOG = [
  { id: 'ap-wifi6', name: 'Wi-Fi 6 Access Point', category: 'Access Point', standard: '802.3at (PoE+)', watts: 18.5, surgePercent: 15 },
  { id: 'ap-wifi6e', name: 'Wi-Fi 6E Tri-Band AP', category: 'Access Point', standard: '802.3at / bt', watts: 25.5, surgePercent: 20 },
  { id: 'cam-ptz', name: 'PTZ Dome IP Camera (Heater/IR)', category: 'IP Camera', standard: '802.3at (PoE+)', watts: 24.0, surgePercent: 20 },
  { id: 'cam-fixed', name: 'Fixed Bullet IP Camera', category: 'IP Camera', standard: '802.3af (PoE)', watts: 7.5, surgePercent: 10 },
  { id: 'phone-voip', name: 'VoIP Desk Phone (Color LCD)', category: 'IP Phone', standard: '802.3af (PoE)', watts: 6.5, surgePercent: 10 },
  { id: 'intercom', name: 'PoE Door Intercom / Reader', category: 'Access Control', standard: '802.3af (PoE)', watts: 12.0, surgePercent: 15 },
]

export const POE_SCENARIO_PRESETS = [
  {
    id: 'floor-access',
    label: 'Floor 2 Access Switch',
    switchPresetId: 'sw-240',
    customWatts: 240,
    devices: [
      { id: 'd-1', name: 'Wi-Fi 6 Access Point', category: 'Access Point', watts: 18.5, quantity: 6, surgePercent: 15 },
      { id: 'd-2', name: 'Fixed Bullet IP Camera', category: 'IP Camera', watts: 7.5, quantity: 8, surgePercent: 10 },
      { id: 'd-3', name: 'VoIP Desk Phone (Color LCD)', category: 'IP Phone', watts: 6.5, quantity: 6, surgePercent: 10 },
    ],
  },
  {
    id: 'security-overload',
    label: 'Overloaded Security Closet',
    switchPresetId: 'sw-120',
    customWatts: 120,
    devices: [
      { id: 'd-1', name: 'PTZ Dome IP Camera (Heater/IR)', category: 'IP Camera', watts: 24.0, quantity: 4, surgePercent: 20 },
      { id: 'd-2', name: 'Wi-Fi 6 Access Point', category: 'Access Point', watts: 18.5, quantity: 2, surgePercent: 15 },
    ],
  },
]
